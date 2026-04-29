"""Seed les données de démo initiales."""
from __future__ import annotations

from datetime import date, datetime
from sqlalchemy.orm import Session

from .database import engine, SessionLocal, Base
from . import models
from .auth import hash_password


def seed():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        if db.query(models.User).count() > 0:
            print("[seed] Donnees deja presentes - skip")
            return

        # ── Utilisateurs ────────────────────────────────────────────────
        admin = models.User(email="admin@demo.com", password_hash=hash_password("demo123"), name="Admin FaaS", role="admin", company="FaaS Capital", status="active")
        partner = models.User(email="partner@demo.com", password_hash=hash_password("demo123"), name="Jean Partenaire", role="partner", company="Partner Corp", status="active")
        client = models.User(email="client@demo.com", password_hash=hash_password("demo123"), name="Acme Corporation", role="client", company="Acme Corp", status="active")
        db.add_all([admin, partner, client])
        db.flush()

        # ── Tickets client ──────────────────────────────────────────────
        tickets = [
            models.Ticket(ref="TKT-001", user_id=client.id, title="Vérification de compte échouée", description="Impossible de vérifier les documents", priority="high", status="open", created_at=datetime(2024, 4, 25), updated_at=datetime(2024, 4, 29)),
            models.Ticket(ref="TKT-002", user_id=client.id, title="Retard de traitement de paiement", description="Le virement prend plus de temps que prévu", priority="medium", status="in_progress", created_at=datetime(2024, 4, 20), updated_at=datetime(2024, 4, 29)),
            models.Ticket(ref="TKT-003", user_id=client.id, title="Anomalie sur facture", description="Facture manquante de mars — RÉSOLUE", priority="low", status="resolved", created_at=datetime(2024, 4, 15), updated_at=datetime(2024, 4, 28)),
        ]
        db.add_all(tickets)

        # ── Analyses client ─────────────────────────────────────────────
        analyses = [
            models.Analysis(ref="ANL-001", user_id=client.id, type="Détection de Fraude", status="completed", result="Aucune fraude détectée", confidence=98.0, details="Activité analysée sur 15 paramètres", created_at=datetime(2024, 4, 29, 10, 30)),
            models.Analysis(ref="ANL-002", user_id=client.id, type="Santé Financière", status="completed", result="Bonne santé — Score 7.8/10", confidence=94.0, details="Basé sur l'historique des transactions", created_at=datetime(2024, 4, 28, 14, 0)),
            models.Analysis(ref="ANL-003", user_id=client.id, type="Évaluation des Risques", status="in_progress", result="Analyse en cours...", confidence=0.0, details="Évaluation des métriques de risque", created_at=datetime(2024, 4, 29, 9, 15)),
        ]
        db.add_all(analyses)

        # ── Clients du partenaire ───────────────────────────────────────
        p_clients = [
            models.PartnerClient(ref="CLT-001", partner_id=partner.id, name="Acme Corp", email="contact@acme.com", phone="+33 1 11 22 33 44", status="active", account_value=150000, health_score=8.5, last_activity=date(2024, 4, 29)),
            models.PartnerClient(ref="CLT-002", partner_id=partner.id, name="TechStart Ltd", email="hello@techstart.io", phone="+33 1 55 66 77 88", status="active", account_value=75000, health_score=9.2, last_activity=date(2024, 4, 28)),
            models.PartnerClient(ref="CLT-003", partner_id=partner.id, name="Global Ventures", email="info@globalventures.fr", phone="+33 1 99 88 77 66", status="inactive", account_value=0, health_score=5.0, last_activity=date(2024, 3, 15)),
        ]
        db.add_all(p_clients)

        # ── Commissions partenaire ──────────────────────────────────────
        commissions = [
            models.Commission(partner_id=partner.id, month="Avril 2024", amount=5200, rate=0.025, active_clients=2, status="paid"),
            models.Commission(partner_id=partner.id, month="Mars 2024", amount=4800, rate=0.025, active_clients=2, status="paid"),
            models.Commission(partner_id=partner.id, month="Février 2024", amount=3600, rate=0.025, active_clients=1, status="paid"),
            models.Commission(partner_id=partner.id, month="Janvier 2024", amount=4200, rate=0.025, active_clients=2, status="paid"),
        ]
        db.add_all(commissions)

        # ── Rapports partenaire ─────────────────────────────────────────
        reports = [
            models.Report(ref="RPT-001", partner_id=partner.id, name="Rapport d'Activité Mensuel - Avril", type="Activité", format="PDF", size="2.4 MB", created_at=datetime(2024, 4, 30)),
            models.Report(ref="RPT-002", partner_id=partner.id, name="Synthèse des Commissions Q1 2024", type="Commission", format="Excel", size="1.1 MB", created_at=datetime(2024, 4, 1)),
            models.Report(ref="RPT-003", partner_id=partner.id, name="Analyse de Performance Clients", type="Analytics", format="PDF", size="3.8 MB", created_at=datetime(2024, 4, 15)),
        ]
        db.add_all(reports)

        # ── Audit logs ──────────────────────────────────────────────────
        logs = [
            models.AuditLog(user_id=admin.id, user_name="Admin FaaS", action="Connexion", resource="Système", level="info", created_at=datetime(2024, 4, 29, 14, 35)),
            models.AuditLog(user_id=partner.id, user_name="Jean Partenaire", action="Client créé", resource="TechStart Ltd", level="info", created_at=datetime(2024, 4, 29, 13, 20)),
            models.AuditLog(user_id=client.id, user_name="Acme Corporation", action="Ticket ouvert", resource="TKT-001", level="info", created_at=datetime(2024, 4, 29, 12, 15)),
            models.AuditLog(user_id=admin.id, user_name="Admin FaaS", action="Paramètres modifiés", resource="Système", level="info", created_at=datetime(2024, 4, 28, 15, 30)),
        ]
        db.add_all(logs)

        db.commit()
        print("[seed] OK - Donnees de demo creees")
        print("  admin@demo.com / demo123")
        print("  partner@demo.com / demo123")
        print("  client@demo.com / demo123")

    finally:
        db.close()


if __name__ == "__main__":
    seed()
