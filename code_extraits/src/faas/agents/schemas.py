"""Schémas Pydantic v2 pour les agents IA (Bolt 09)."""
from __future__ import annotations

from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

# ── Snapshots d'entrée ──────────────────────────────────────────────────────


class FactureSnapshot(BaseModel):
    numero_facture: str
    montant_fcfa: int = Field(gt=0)
    echeance_jours: int = Field(gt=0, le=365)
    debiteur_nom: str
    debiteur_pays: str
    date_emission: date


class ClientSnapshot(BaseModel):
    client_id: UUID
    nom_entreprise: str
    rccm: str
    ca_annuel_fcfa: int | None
    secteur: str
    pays: str
    anciennete_rccm_mois: int = Field(ge=0)  # mois depuis création RCCM


class TicketSnapshot(BaseModel):
    ticket_id: UUID
    objet: str
    factures: list[FactureSnapshot] = Field(min_length=1)
    montant_total_fcfa: int = Field(gt=0)


class HistoriqueSnapshot(BaseModel):
    tickets_90j: int = Field(ge=0)  # nb tickets sur 90 jours
    montants_90j_fcfa: int = Field(ge=0)


class ContexteSnapshot(BaseModel):
    encours_actuel_fcfa: int = Field(ge=0)
    plafond_convention_fcfa: int = Field(gt=0)
    historique: HistoriqueSnapshot


# ── Inputs agents ──────────────────────────────────────────────────────────


class FraudeInput(BaseModel):
    client: ClientSnapshot
    ticket: TicketSnapshot
    historique: HistoriqueSnapshot


class AnalysteInput(BaseModel):
    client: ClientSnapshot
    ticket: TicketSnapshot
    contexte: ContexteSnapshot
    avis_fraude: AvisFraude


# ── Outputs agents ─────────────────────────────────────────────────────────


class SignalFraude(BaseModel):
    signal_id: str
    libelle: str
    poids: Literal["FAIBLE", "MOYEN", "ELEVE"]


class AvisFraude(BaseModel):
    niveau_risque: Literal["FAIBLE", "MOYEN", "ELEVE"]
    signaux_detectes: list[SignalFraude] = Field(default_factory=list)
    confiance: float = Field(ge=0.0, le=1.0)
    chunks_cites: list[str] = Field(min_length=1)
    motif: str = Field(min_length=30, max_length=500)

    @model_validator(mode="after")
    def coherence_risque_signaux(self) -> AvisFraude:
        if self.niveau_risque == "ELEVE" and not self.signaux_detectes:
            raise ValueError("niveau_risque ELEVE requiert au moins un signal")
        return self


class AvisAnalyse(BaseModel):
    pre_decision: Literal[
        "PRE_ACCEPTE", "REJETE", "TRANSFERE_ANALYSTE", "INFOS_COMPLEMENTAIRES"
    ]
    motif: str = Field(min_length=30, max_length=600)
    encours_apres_ticket_fcfa: int = Field(ge=0)
    commission_estimee_fcfa: int | None = Field(default=None, ge=0)
    confiance: float = Field(ge=0.0, le=1.0)
    chunks_cites: list[str] = Field(min_length=1)

    @model_validator(mode="after")
    def coherence_commission(self) -> AvisAnalyse:
        if self.pre_decision == "PRE_ACCEPTE" and not self.commission_estimee_fcfa:
            raise ValueError("PRE_ACCEPTE requiert commission_estimee_fcfa > 0")
        if (
            self.pre_decision != "PRE_ACCEPTE"
            and self.commission_estimee_fcfa is not None
        ):
            raise ValueError(
                "commission_estimee_fcfa doit être None si pre_decision != PRE_ACCEPTE"
            )
        return self


class PreDecision(BaseModel):
    """Output final du pipeline Fraude → Analyste."""

    verdict: Literal[
        "PRE_ACCEPTE", "REJETE", "TRANSFERE_ANALYSTE", "INFOS_COMPLEMENTAIRES"
    ]
    motif: str
    avis_fraude: AvisFraude
    avis_analyse: AvisAnalyse | None  # None si court-circuit fraude
    encours_apres_ticket_fcfa: int = Field(ge=0)
    commission_estimee_fcfa: int | None = None
    chunks_cites: list[str]


# Forward reference update for AnalysteInput
AnalysteInput.model_rebuild()
