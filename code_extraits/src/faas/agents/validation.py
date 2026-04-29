"""ValidationGates applicatifs — invariants Fraude + Analyste (Bolt 13)."""
from __future__ import annotations

from dataclasses import dataclass, field

from src.faas.agents.schemas import AvisAnalyse, AvisFraude, TicketSnapshot


@dataclass
class ValidationResult:
    ok: bool
    errors: list[str] = field(default_factory=list)


def validate_avis_fraude(avis: AvisFraude, ticket: TicketSnapshot) -> ValidationResult:
    """Gate Fraude: 4 invariants."""
    errors: list[str] = []

    # 1. Au moins un chunk cité
    if not avis.chunks_cites:
        errors.append("chunks_cites ne peut pas être vide")

    # 2. Cohérence niveau ELEVE → signaux
    if avis.niveau_risque == "ELEVE" and not avis.signaux_detectes:
        errors.append("niveau_risque ELEVE sans signaux_detectes")

    # 3. Cohérence FAIBLE → pas de signal ELEVE
    if avis.niveau_risque == "FAIBLE":
        eleve = [s for s in avis.signaux_detectes if s.poids == "ELEVE"]
        if eleve:
            errors.append(
                f"niveau_risque FAIBLE mais signal(s) ELEVE: {[s.signal_id for s in eleve]}"
            )

    # 4. Motif suffisant
    if len(avis.motif.strip()) < 30:
        errors.append("motif trop court (< 30 caractères)")

    return ValidationResult(ok=len(errors) == 0, errors=errors)


def validate_avis_analyse(
    avis: AvisAnalyse,
    ticket: TicketSnapshot,
    encours_avant: int,
) -> ValidationResult:
    """Gate Analyste: 5 invariants."""
    errors: list[str] = []

    # 1. Au moins un chunk cité
    if not avis.chunks_cites:
        errors.append("chunks_cites ne peut pas être vide")

    # 2. Cohérence commission
    if avis.pre_decision == "PRE_ACCEPTE" and not avis.commission_estimee_fcfa:
        errors.append("PRE_ACCEPTE requiert commission_estimee_fcfa > 0")
    if avis.pre_decision != "PRE_ACCEPTE" and avis.commission_estimee_fcfa is not None:
        errors.append("commission_estimee_fcfa doit être null si pre_decision != PRE_ACCEPTE")

    # 3. Cohérence REJETE → motif cite une règle
    if avis.pre_decision == "REJETE":
        mots_cles = {
            "ratio",
            "encours",
            "secteur",
            "ancienneté",
            "pays",
            "plafond",
            "montant",
            "échéance",
            "rccm",
            "ca",
            "interdit",
            "minimum",
        }
        motif_lower = avis.motif.lower()
        if not any(m in motif_lower for m in mots_cles):
            errors.append("motif REJETE ne cite pas de règle explicite")

    # 4. Encours cohérent
    expected = encours_avant + ticket.montant_total_fcfa
    if avis.encours_apres_ticket_fcfa != expected:
        errors.append(
            f"encours_apres ({avis.encours_apres_ticket_fcfa}) != "
            f"encours_avant + montant ({expected})"
        )

    # 5. Motif suffisant
    if len(avis.motif.strip()) < 30:
        errors.append("motif trop court (< 30 caractères)")

    return ValidationResult(ok=len(errors) == 0, errors=errors)
