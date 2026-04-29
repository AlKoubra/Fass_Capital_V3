"""Pipeline Fraude → Analyste avec ValidationGates (Bolt 13)."""
from __future__ import annotations

import logging

from src.faas.agents.analyste import run_analyste_agent
from src.faas.agents.fraude import run_fraude_agent
from src.faas.agents.schemas import (
    AnalysteInput,
    AvisAnalyse,
    AvisFraude,
    ContexteSnapshot,
    FraudeInput,
    PreDecision,
)
from src.faas.agents.validation import validate_avis_analyse, validate_avis_fraude

logger = logging.getLogger(__name__)
MAX_RETRIES = 2


def run_predecision_pipeline(
    fraude_input: FraudeInput,
    contexte: ContexteSnapshot,
) -> PreDecision:
    """Orchestre Fraude → Analyste et retourne la PreDecision finale.

    En cas d'erreur irrecuperable: fallback TRANSFERE_ANALYSTE.
    """
    try:
        # ── Phase 1: Agent Fraude ───────────────────────────────────────
        avis_fraude = _run_fraude_with_retry(fraude_input)

        # ── Phase 2: Agent Analyste (si pas court-circuit) ──────────────
        if avis_fraude.niveau_risque == "ELEVE":
            avis_analyse = _court_circuit_fraude(avis_fraude, fraude_input, contexte)
        else:
            analyste_input = AnalysteInput(
                client=fraude_input.client,
                ticket=fraude_input.ticket,
                contexte=contexte,
                avis_fraude=avis_fraude,
            )
            avis_analyse = _run_analyste_with_retry(analyste_input)

        return PreDecision(
            verdict=avis_analyse.pre_decision,
            motif=avis_analyse.motif,
            avis_fraude=avis_fraude,
            avis_analyse=avis_analyse,
            encours_apres_ticket_fcfa=avis_analyse.encours_apres_ticket_fcfa,
            commission_estimee_fcfa=avis_analyse.commission_estimee_fcfa,
            chunks_cites=list(set(avis_fraude.chunks_cites + avis_analyse.chunks_cites)),
        )
    except Exception as exc:
        logger.error("Pipeline pré-décision échoué: %s", exc, exc_info=True)
        return _fallback_predecision(fraude_input, contexte, str(exc))


def _run_fraude_with_retry(inp: FraudeInput) -> AvisFraude:
    for attempt in range(MAX_RETRIES + 1):
        try:
            avis = run_fraude_agent(inp)
            vr = validate_avis_fraude(avis, inp.ticket)
            if vr.ok:
                return avis
            logger.warning("Gate Fraude échoué (essai %d): %s", attempt + 1, vr.errors)
        except Exception as exc:
            logger.warning("Agent Fraude exception (essai %d): %s", attempt + 1, exc)
    # Fallback fraude neutre
    return AvisFraude(
        niveau_risque="MOYEN",
        signaux_detectes=[],
        confiance=0.3,
        chunks_cites=["doctrine_fraude#regle-aggregation"],
        motif="Analyse de fraude non conclusive après plusieurs essais, examen manuel recommandé.",
    )


def _run_analyste_with_retry(inp: AnalysteInput) -> AvisAnalyse:
    encours_avant = inp.contexte.encours_actuel_fcfa
    for attempt in range(MAX_RETRIES + 1):
        try:
            avis = run_analyste_agent(inp)
            vr = validate_avis_analyse(avis, inp.ticket, encours_avant)
            if vr.ok:
                return avis
            logger.warning("Gate Analyste échoué (essai %d): %s", attempt + 1, vr.errors)
        except Exception as exc:
            logger.warning("Agent Analyste exception (essai %d): %s", attempt + 1, exc)
    return AvisAnalyse(
        pre_decision="TRANSFERE_ANALYSTE",
        motif="Analyse non conclusive après plusieurs essais, étude humaine requise.",
        encours_apres_ticket_fcfa=encours_avant + inp.ticket.montant_total_fcfa,
        commission_estimee_fcfa=None,
        confiance=0.2,
        chunks_cites=["conditions_eligibilite#criteres-generaux"],
    )


def _court_circuit_fraude(
    avis: AvisFraude, inp: FraudeInput, ctx: ContexteSnapshot
) -> AvisAnalyse:
    signaux = (
        ", ".join(s.libelle for s in avis.signaux_detectes) or "risque élevé non détaillé"
    )
    return AvisAnalyse(
        pre_decision="TRANSFERE_ANALYSTE",
        motif=(
            f"Court-circuit fraude: risque ELEVE détecté ({signaux}). "
            "Étude humaine approfondie requise."
        ),
        encours_apres_ticket_fcfa=ctx.encours_actuel_fcfa + inp.ticket.montant_total_fcfa,
        commission_estimee_fcfa=None,
        confiance=1.0,
        chunks_cites=avis.chunks_cites,
    )


def _fallback_predecision(inp: FraudeInput, ctx: ContexteSnapshot, err: str) -> PreDecision:
    fallback_fraude = AvisFraude(
        niveau_risque="MOYEN",
        signaux_detectes=[],
        confiance=0.0,
        chunks_cites=["doctrine_fraude#regle-aggregation"],
        motif="Analyse automatique indisponible, examen manuel requis.",
    )
    fallback_analyse = AvisAnalyse(
        pre_decision="TRANSFERE_ANALYSTE",
        motif=f"Erreur pipeline pré-décision: {err[:100]}. Étude humaine requise par sécurité.",
        encours_apres_ticket_fcfa=ctx.encours_actuel_fcfa + inp.ticket.montant_total_fcfa,
        commission_estimee_fcfa=None,
        confiance=0.0,
        chunks_cites=["conditions_eligibilite#criteres-generaux"],
    )
    return PreDecision(
        verdict="TRANSFERE_ANALYSTE",
        motif=fallback_analyse.motif,
        avis_fraude=fallback_fraude,
        avis_analyse=fallback_analyse,
        encours_apres_ticket_fcfa=fallback_analyse.encours_apres_ticket_fcfa,
        commission_estimee_fcfa=None,
        chunks_cites=[
            "doctrine_fraude#regle-aggregation",
            "conditions_eligibilite#criteres-generaux",
        ],
    )
