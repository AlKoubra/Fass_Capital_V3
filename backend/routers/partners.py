"""Partner routes — clients, commissions, reports."""
from __future__ import annotations

import io
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..auth import require_role
from ..audit import log_action

router = APIRouter(prefix="/partners", tags=["partners"])


def _client_out(c: models.PartnerClient) -> dict:
    return {
        "id": c.id, "ref": c.ref, "name": c.name, "email": c.email, "phone": c.phone,
        "status": c.status, "accountValue": c.account_value, "health": c.health_score,
        "lastActivity": c.last_activity.isoformat() if c.last_activity else "",
        "tickets": 0,
    }


def _commission_out(c: models.Commission) -> dict:
    return {"id": c.id, "month": c.month, "amount": c.amount, "rate": f"{c.rate * 100:.1f}%", "clients": c.active_clients, "status": c.status}


def _report_out(r: models.Report) -> dict:
    return {
        "id": r.id, "ref": r.ref, "name": r.name, "type": r.type,
        "format": r.format, "size": r.size,
        "date": r.created_at.date().isoformat() if r.created_at else "",
    }


# ── Partner Clients ────────────────────────────────────────────────────────

class ClientCreate(BaseModel):
    name: str
    email: str = ""
    phone: str = ""
    account_value: float = 0.0
    health_score: float = 7.0


@router.get("/clients")
def get_clients(current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    clients = db.query(models.PartnerClient).filter(models.PartnerClient.partner_id == current_user.id).all()
    return [_client_out(c) for c in clients]


@router.get("/clients/{client_id}")
def get_client(client_id: int, current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    c = db.query(models.PartnerClient).filter(models.PartnerClient.id == client_id, models.PartnerClient.partner_id == current_user.id).first()
    if not c:
        raise HTTPException(404, "Client introuvable")
    return _client_out(c)


@router.post("/clients")
def create_client(data: ClientCreate, current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    count = db.query(models.PartnerClient).filter(models.PartnerClient.partner_id == current_user.id).count()
    ref = f"CLT-{count + 1:03d}-{current_user.id}"
    client = models.PartnerClient(ref=ref, partner_id=current_user.id, name=data.name, email=data.email, phone=data.phone, account_value=data.account_value, health_score=data.health_score)
    db.add(client)
    db.commit()
    db.refresh(client)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Client créé", resource=ref)
    return _client_out(client)


# ── Commissions ────────────────────────────────────────────────────────────

@router.get("/commissions")
def get_commissions(current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    items = db.query(models.Commission).filter(models.Commission.partner_id == current_user.id).order_by(models.Commission.id.desc()).all()
    total = sum(c.amount for c in items)
    return {"total": total, "commissions": [_commission_out(c) for c in items]}


# ── Reports ────────────────────────────────────────────────────────────────

class ReportCreate(BaseModel):
    name: str
    type: str = "Activité"
    format: str = "PDF"


@router.get("/reports")
def get_reports(current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    items = db.query(models.Report).filter(models.Report.partner_id == current_user.id).order_by(models.Report.created_at.desc()).all()
    return [_report_out(r) for r in items]


@router.post("/reports")
def create_report(data: ReportCreate, current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    count = db.query(models.Report).filter(models.Report.partner_id == current_user.id).count()
    ref = f"RPT-{count + 1:03d}-{current_user.id}"
    import random
    size = f"{random.uniform(0.8, 4.0):.1f} MB"
    report = models.Report(ref=ref, partner_id=current_user.id, name=data.name or f"{data.type} — {date.today()}", type=data.type, format=data.format, size=size)
    db.add(report)
    db.commit()
    db.refresh(report)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Rapport généré", resource=ref)
    return _report_out(report)


@router.get("/reports/{report_id}/download")
def download_report(report_id: int, current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    r = db.query(models.Report).filter(models.Report.id == report_id, models.Report.partner_id == current_user.id).first()
    if not r:
        raise HTTPException(404, "Rapport introuvable")
    content = f"Report: {r.name}\nType: {r.type}\nFormat: {r.format}\nDate: {r.created_at}\nGenerated by FaaS Capital\n"
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Rapport téléchargé", resource=r.ref)
    return StreamingResponse(io.BytesIO(content.encode()), media_type="text/plain", headers={"Content-Disposition": f"attachment; filename={r.ref}.txt"})
