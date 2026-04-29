"""Partner routes — clients, commissions, reports."""
from __future__ import annotations

import io
import json
import random
from datetime import date, datetime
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


# ── Factures (partenaire) ──────────────────────────────────────────────────

def _invoice_partner_out(inv: models.Invoice) -> dict:
    return {
        "id": inv.id,
        "ref": inv.ref,
        "client_id": inv.user_id,
        "client_name": inv.user.name if inv.user else "",
        "client_company": inv.user.company if inv.user else "",
        "numero": inv.numero,
        "debiteur": inv.debiteur,
        "debiteur_email": inv.debiteur_email,
        "montant": inv.montant,
        "echeance_jours": inv.echeance_jours,
        "date_emission": inv.date_emission,
        "description": inv.description,
        "status": inv.status,
        "partner_notes": inv.partner_notes,
        "analyse_ia": json.loads(inv.analyse_ia) if inv.analyse_ia else None,
        "created": inv.created_at.date().isoformat() if inv.created_at else "",
    }


def _simulate_pipeline(inv: models.Invoice) -> dict:
    """Pipeline simulé : Agent Fraude → Gate → Agent Analyste → Gate → Verdict."""
    montant = inv.montant
    echeance = inv.echeance_jours

    # ── Agent Fraude ────────────────────────────────────────────────
    signaux = []
    if montant % 500_000 == 0:
        signaux.append({"signal_id": "MONTANT_ROND", "libelle": "Montant exactement rond (multiple de 500 000 FCFA)", "poids": "MOYEN"})
    if montant > 50_000_000:
        signaux.append({"signal_id": "MONTANT_ELEVE", "libelle": f"Montant très élevé ({montant:,.0f} FCFA > seuil 50 M)", "poids": "ELEVE"})
    if echeance < 15:
        signaux.append({"signal_id": "ECHEANCE_COURTE", "libelle": f"Échéance très courte ({echeance}j < 15j)", "poids": "MOYEN"})
    if 10_000_000 < montant <= 50_000_000:
        signaux.append({"signal_id": "TRANCHE_SURVEILLANCE", "libelle": "Montant dans la tranche à surveiller (10 M – 50 M FCFA)", "poids": "FAIBLE"})

    nb_eleve = sum(1 for s in signaux if s["poids"] == "ELEVE")
    nb_moyen = sum(1 for s in signaux if s["poids"] == "MOYEN")
    if nb_eleve >= 1 or nb_moyen >= 2:
        niveau_risque = "ELEVE"
        conf_fraude = round(random.uniform(0.75, 0.92), 2)
    elif nb_moyen >= 1 or signaux:
        niveau_risque = "MOYEN"
        conf_fraude = round(random.uniform(0.60, 0.78), 2)
    else:
        niveau_risque = "FAIBLE"
        conf_fraude = round(random.uniform(0.82, 0.95), 2)

    motifs_fraude = {
        "FAIBLE": f"Aucun signal de fraude significatif détecté sur la facture {inv.numero}. Le débiteur {inv.debiteur} présente un profil standard. L'échéance de {echeance}j est conforme aux pratiques UEMOA.",
        "MOYEN": f"Signaux modérés détectés sur la facture {inv.numero}. Vigilance recommandée avant validation. Le profil du débiteur {inv.debiteur} nécessite une vérification complémentaire.",
        "ELEVE": f"Signaux de fraude élevés sur la facture {inv.numero}. Transfert obligatoire à l'analyste humain. Les caractéristiques correspondent à des patterns suspects documentés dans la doctrine FaaS Capital.",
    }
    avis_fraude = {
        "niveau_risque": niveau_risque,
        "signaux_detectes": signaux,
        "confiance": conf_fraude,
        "chunks_cites": ["doctrine_fraude#montants-suspects", "doctrine_fraude#echeances-uemoa"],
        "motif": motifs_fraude[niveau_risque],
    }

    # ── Gate Validation Fraude ──────────────────────────────────────
    gate_fraude_errors = []
    if niveau_risque == "ELEVE" and not signaux:
        gate_fraude_errors.append("niveau_risque ELEVE sans signaux_detectes")
    if niveau_risque == "FAIBLE" and any(s["poids"] == "ELEVE" for s in signaux):
        gate_fraude_errors.append("niveau_risque FAIBLE mais signal(s) ELEVE présents")
    gate_fraude = {"ok": len(gate_fraude_errors) == 0, "errors": gate_fraude_errors, "invariants_verifies": 4}

    # ── Agent Analyste ──────────────────────────────────────────────
    PLAFOND = 100_000_000
    TAUX = 0.025
    encours_apres = int(montant)

    if niveau_risque == "ELEVE":
        pre_decision, commission = "TRANSFERE_ANALYSTE", None
        conf_analyste = 1.0
        motif_analyste = f"Risque de fraude élevé détecté par l'agent Fraude. Étude humaine approfondie requise avant toute décision sur la facture {inv.numero}. Les signaux détectés dépassent le seuil d'acceptation automatique de FaaS Capital."
    elif montant > PLAFOND:
        pre_decision, commission = "REJETE", None
        conf_analyste = round(random.uniform(0.88, 0.97), 2)
        motif_analyste = f"Le montant ({montant:,.0f} FCFA) dépasse le plafond convention ({PLAFOND:,.0f} FCFA). Le ratio encours/plafond est dépassé. Rejet automatique selon les règles d'éligibilité FaaS Capital."
    elif echeance > 120:
        pre_decision, commission = "REJETE", None
        conf_analyste = round(random.uniform(0.90, 0.98), 2)
        motif_analyste = f"L'échéance de {echeance}j dépasse la limite maximale autorisée de 120j selon les conditions d'éligibilité FaaS. Rejet pour non-conformité."
    elif niveau_risque == "MOYEN":
        pre_decision, commission = "TRANSFERE_ANALYSTE", None
        conf_analyste = round(random.uniform(0.65, 0.80), 2)
        motif_analyste = f"Risque modéré détecté nécessitant une analyse humaine complémentaire. La facture {inv.numero} présente des caractéristiques nécessitant une vérification manuelle avant décision finale."
    else:
        pre_decision = "PRE_ACCEPTE"
        commission = int(montant * TAUX)
        conf_analyste = round(random.uniform(0.78, 0.93), 2)
        motif_analyste = f"La facture {inv.numero} est éligible au financement FaaS Capital. Aucun signal significatif. Échéance de {echeance}j et montant de {montant:,.0f} FCFA conformes aux critères. Commission calculée à {TAUX*100:.1f}% = {commission:,.0f} FCFA."

    avis_analyste = {
        "pre_decision": pre_decision,
        "motif": motif_analyste,
        "encours_apres_ticket_fcfa": encours_apres,
        "commission_estimee_fcfa": commission,
        "confiance": conf_analyste,
        "chunks_cites": ["conditions_eligibilite#criteres-generaux", "bareme_commissions#taux-standard"],
    }

    # ── Gate Validation Analyste ────────────────────────────────────
    gate_analyste_errors = []
    if pre_decision == "PRE_ACCEPTE" and not commission:
        gate_analyste_errors.append("PRE_ACCEPTE requiert commission_estimee_fcfa > 0")
    if pre_decision != "PRE_ACCEPTE" and commission is not None:
        gate_analyste_errors.append("commission doit être null si pre_decision != PRE_ACCEPTE")
    gate_analyste = {"ok": len(gate_analyste_errors) == 0, "errors": gate_analyste_errors, "invariants_verifies": 5}

    return {
        "run_at": datetime.utcnow().isoformat(),
        "pipeline": [
            {"agent": "Agent Fraude",             "statut": "terminé"},
            {"agent": "Gate Validation Fraude",   "statut": "ok" if gate_fraude["ok"] else "erreur"},
            {"agent": "Agent Analyste",            "statut": "terminé" if niveau_risque != "ELEVE" else "court-circuité (fraude élevée)"},
            {"agent": "Gate Validation Analyste", "statut": "ok" if gate_analyste["ok"] else "erreur"},
        ],
        "avis_fraude": avis_fraude,
        "gate_fraude": gate_fraude,
        "avis_analyste": avis_analyste,
        "gate_analyste": gate_analyste,
        "verdict": {
            "decision": pre_decision,
            "motif": motif_analyste,
            "commission_estimee_fcfa": commission,
            "encours_apres_ticket_fcfa": encours_apres,
        },
    }


class InvoiceReview(BaseModel):
    status: str  # en_examen | approuvee | rejetee
    partner_notes: str = ""


@router.get("/invoices")
def get_all_invoices(current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    items = db.query(models.Invoice).order_by(models.Invoice.created_at.desc()).all()
    return [_invoice_partner_out(i) for i in items]


@router.get("/invoices/{invoice_id}")
def get_invoice_partner(invoice_id: int, current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "Facture introuvable")
    return _invoice_partner_out(inv)


@router.put("/invoices/{invoice_id}")
def review_invoice(invoice_id: int, data: InvoiceReview, current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "Facture introuvable")
    valid_statuses = {"en_examen", "approuvee", "rejetee"}
    if data.status not in valid_statuses:
        raise HTTPException(400, f"Statut invalide. Valeurs acceptées : {', '.join(valid_statuses)}")
    inv.status = data.status
    inv.partner_notes = data.partner_notes
    inv.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(inv)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action=f"Facture {data.status}", resource=inv.ref)
    return _invoice_partner_out(inv)


@router.post("/invoices/{invoice_id}/analyse")
def analyse_invoice(invoice_id: int, current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "Facture introuvable")
    result = _simulate_pipeline(inv)
    inv.analyse_ia = json.dumps(result, ensure_ascii=False)
    inv.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(inv)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Analyse IA lancée", resource=inv.ref)
    return _invoice_partner_out(inv)


@router.get("/reports/{report_id}/download")
def download_report(report_id: int, current_user: models.User = Depends(require_role("partner", "admin")), db: Session = Depends(get_db)):
    r = db.query(models.Report).filter(models.Report.id == report_id, models.Report.partner_id == current_user.id).first()
    if not r:
        raise HTTPException(404, "Rapport introuvable")
    content = f"Report: {r.name}\nType: {r.type}\nFormat: {r.format}\nDate: {r.created_at}\nGenerated by FaaS Capital\n"
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Rapport téléchargé", resource=r.ref)
    return StreamingResponse(io.BytesIO(content.encode()), media_type="text/plain", headers={"Content-Disposition": f"attachment; filename={r.ref}.txt"})
