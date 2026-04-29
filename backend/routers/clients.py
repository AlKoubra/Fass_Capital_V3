"""Client routes — tickets, analyses, profile."""
from __future__ import annotations

from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..auth import get_current_user, require_role
from ..audit import log_action

router = APIRouter(prefix="/clients", tags=["clients"])


# ── Helpers ────────────────────────────────────────────────────────────────

def _ticket_out(t: models.Ticket) -> dict:
    return {
        "id": t.id,
        "ref": t.ref,
        "title": t.title,
        "description": t.description,
        "priority": t.priority,
        "status": t.status,
        "created": t.created_at.date().isoformat() if t.created_at else "",
        "updated": t.updated_at.date().isoformat() if t.updated_at else "",
    }


def _analysis_out(a: models.Analysis) -> dict:
    return {
        "id": a.id,
        "ref": a.ref,
        "type": a.type,
        "status": a.status,
        "result": a.result,
        "confidence": a.confidence,
        "details": a.details,
        "created": a.created_at.isoformat() if a.created_at else "",
    }


# ── Tickets ────────────────────────────────────────────────────────────────

class TicketCreate(BaseModel):
    title: str
    description: str = ""
    priority: str = "medium"


class TicketUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    priority: str | None = None
    status: str | None = None


@router.get("/tickets")
def get_tickets(current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    tickets = db.query(models.Ticket).filter(models.Ticket.user_id == current_user.id).order_by(models.Ticket.created_at.desc()).all()
    return [_ticket_out(t) for t in tickets]


@router.get("/tickets/{ticket_id}")
def get_ticket(ticket_id: int, current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    t = db.query(models.Ticket).filter(models.Ticket.id == ticket_id, models.Ticket.user_id == current_user.id).first()
    if not t:
        raise HTTPException(404, "Ticket introuvable")
    return _ticket_out(t)


@router.post("/tickets")
def create_ticket(data: TicketCreate, current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    count = db.query(models.Ticket).filter(models.Ticket.user_id == current_user.id).count()
    ref = f"TKT-{count + 1:03d}-{current_user.id}"
    ticket = models.Ticket(ref=ref, user_id=current_user.id, title=data.title, description=data.description, priority=data.priority)
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Ticket créé", resource=ticket.ref)
    return _ticket_out(ticket)


@router.put("/tickets/{ticket_id}")
def update_ticket(ticket_id: int, data: TicketUpdate, current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    t = db.query(models.Ticket).filter(models.Ticket.id == ticket_id, models.Ticket.user_id == current_user.id).first()
    if not t:
        raise HTTPException(404, "Ticket introuvable")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(t, field, value)
    t.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(t)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Ticket mis à jour", resource=t.ref)
    return _ticket_out(t)


# ── Analyses ───────────────────────────────────────────────────────────────

class AnalysisCreate(BaseModel):
    type: str


@router.get("/analyses")
def get_analyses(current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    items = db.query(models.Analysis).filter(models.Analysis.user_id == current_user.id).order_by(models.Analysis.created_at.desc()).all()
    return [_analysis_out(a) for a in items]


@router.post("/analyses")
def request_analysis(data: AnalysisCreate, current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    count = db.query(models.Analysis).filter(models.Analysis.user_id == current_user.id).count()
    ref = f"ANL-{count + 1:03d}-{current_user.id}"
    analysis = models.Analysis(
        ref=ref, user_id=current_user.id, type=data.type,
        status="in_progress", details=f"Les agents IA traitent : {data.type}",
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Analyse demandée", resource=ref)
    return _analysis_out(analysis)


@router.put("/analyses/{analysis_id}")
def update_analysis(analysis_id: int, data: dict, current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    a = db.query(models.Analysis).filter(models.Analysis.id == analysis_id, models.Analysis.user_id == current_user.id).first()
    if not a:
        raise HTTPException(404, "Analyse introuvable")
    for k, v in data.items():
        if hasattr(a, k):
            setattr(a, k, v)
    db.commit()
    db.refresh(a)
    return _analysis_out(a)


# ── Factures ──────────────────────────────────────────────────────────────

class InvoiceCreate(BaseModel):
    numero: str
    debiteur: str
    debiteur_email: str = ""
    montant: float
    echeance_jours: int = 30
    date_emission: str = ""
    description: str = ""


def _invoice_out(inv: models.Invoice) -> dict:
    return {
        "id": inv.id,
        "ref": inv.ref,
        "numero": inv.numero,
        "debiteur": inv.debiteur,
        "debiteur_email": inv.debiteur_email,
        "montant": inv.montant,
        "echeance_jours": inv.echeance_jours,
        "date_emission": inv.date_emission,
        "description": inv.description,
        "status": inv.status,
        "partner_notes": inv.partner_notes,
        "created": inv.created_at.date().isoformat() if inv.created_at else "",
    }


@router.get("/invoices")
def get_invoices(current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    items = db.query(models.Invoice).filter(models.Invoice.user_id == current_user.id).order_by(models.Invoice.created_at.desc()).all()
    return [_invoice_out(i) for i in items]


@router.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: int, current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).filter(models.Invoice.id == invoice_id, models.Invoice.user_id == current_user.id).first()
    if not inv:
        raise HTTPException(404, "Facture introuvable")
    return _invoice_out(inv)


@router.post("/invoices")
def create_invoice(data: InvoiceCreate, current_user: models.User = Depends(require_role("client", "admin")), db: Session = Depends(get_db)):
    count = db.query(models.Invoice).filter(models.Invoice.user_id == current_user.id).count()
    ref = f"FAC-{count + 1:03d}-{current_user.id}"
    emission = data.date_emission or datetime.utcnow().date().isoformat()
    inv = models.Invoice(
        ref=ref, user_id=current_user.id, numero=data.numero,
        debiteur=data.debiteur, debiteur_email=data.debiteur_email,
        montant=data.montant, echeance_jours=data.echeance_jours,
        date_emission=emission, description=data.description,
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Facture soumise", resource=inv.ref)
    return _invoice_out(inv)


# ── Profile ────────────────────────────────────────────────────────────────

class ProfileUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    address: str | None = None
    company: str | None = None


@router.get("/profile")
def get_profile(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "company": current_user.company or "",
        "status": current_user.status,
        "role": current_user.role,
        "createdAt": current_user.created_at.date().isoformat() if current_user.created_at else "",
    }


@router.put("/profile")
def update_profile(data: ProfileUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == current_user.id).first()
    for field, value in data.model_dump(exclude_none=True).items():
        if hasattr(user, field):
            setattr(user, field, value)
    db.commit()
    db.refresh(user)
    log_action(db, user_id=user.id, user_name=user.name, action="Profil mis à jour", resource="Profil")
    return {"message": "Profil mis à jour", "name": user.name, "email": user.email, "company": user.company}
