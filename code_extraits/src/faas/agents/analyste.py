"""Agent CrewAI Analyste Affacturage (Bolt 12)."""
from __future__ import annotations

import re

from crewai import LLM, Agent, Crew, Process, Task
from src.faas.agents.schemas import AnalysteInput, AvisAnalyse
from src.faas.agents.tools.convention_tool import ConventionTool
from src.faas.agents.tools.encours_tool import EncoursTool
from src.faas.agents.tools.rag_tool import RagTool
from src.faas.config import get_settings

_ANALYSTE_BACKSTORY = """
Tu es l'agent Analyste Affacturage de FaaS Capital, plateforme d'affacturage UEMOA.
Ta mission: évaluer l'éligibilité d'un ticket selon la doctrine FaaS et produire la pré-décision finale.
Tu appliques strictement: conditions d'éligibilité, barème commissions, grille encours,
classification secteurs.
Tu produis un avis structuré avec: pre_decision, motif, encours_apres_ticket_fcfa,
commission_estimee_fcfa, confiance, chunks_cites.
Les 4 valeurs possibles de pre_decision: PRE_ACCEPTE, REJETE, TRANSFERE_ANALYSTE,
INFOS_COMPLEMENTAIRES.
Tu réponds TOUJOURS en JSON valide correspondant au schéma AvisAnalyse.
"""


def _build_analyste_llm() -> LLM:
    settings = get_settings()
    model = settings.llm_model_app_agents
    if model.startswith("ollama/"):
        return LLM(model=model, base_url=settings.ollama_url, temperature=0.1)
    return LLM(model=model, api_key=settings.anthropic_api_key, temperature=0.1)


def run_analyste_agent(analyste_input: AnalysteInput) -> AvisAnalyse:
    """Lance l'agent Analyste et retourne un AvisAnalyse validé.

    Si avis_fraude.niveau_risque == "ELEVE", court-circuite et retourne TRANSFERE_ANALYSTE.
    """
    # Court-circuit fraude
    if analyste_input.avis_fraude.niveau_risque == "ELEVE":
        signaux = ", ".join(s.libelle for s in analyste_input.avis_fraude.signaux_detectes)
        return AvisAnalyse(
            pre_decision="TRANSFERE_ANALYSTE",
            motif=f"Risque de fraude élevé détecté: {signaux}. Étude humaine approfondie requise.",
            encours_apres_ticket_fcfa=(
                analyste_input.contexte.encours_actuel_fcfa
                + analyste_input.ticket.montant_total_fcfa
            ),
            commission_estimee_fcfa=None,
            confiance=1.0,
            chunks_cites=analyste_input.avis_fraude.chunks_cites,
        )

    llm = _build_analyste_llm()
    agent = Agent(
        role="Agent Analyste Affacturage FaaS Capital",
        goal="Évaluer l'éligibilité du ticket et produire la pré-décision finale",
        backstory=_ANALYSTE_BACKSTORY,
        tools=[
            RagTool(collection="conditions_eligibilite"),
            RagTool(collection="grille_encours"),
            RagTool(collection="bareme_commissions"),
            RagTool(collection="liste_secteurs"),
            EncoursTool(),
            ConventionTool(),
        ],
        llm=llm,
        allow_delegation=False,
        verbose=False,
        max_iter=5,
    )

    context_json = analyste_input.model_dump_json(indent=2)
    task = Task(
        description=f"""
Analyse ce ticket et produis la pré-décision finale selon la doctrine FaaS Capital.

CONTEXTE:
{context_json}

Règles critiques:
- Secteurs interdits → REJETE (crypto, armement, jeux hasard)
- RCCM < 6 mois → REJETE
- CA annuel < 10 000 000 FCFA → REJETE
- Ticket > 40% CA annuel → REJETE
- Encours après ticket > plafond convention → REJETE
- Données manquantes cruciales → INFOS_COMPLEMENTAIRES
- Cas complexe → TRANSFERE_ANALYSTE
- Sinon → PRE_ACCEPTE avec commission calculée

Retourne UNIQUEMENT un JSON valide:
{{
  "pre_decision": "PRE_ACCEPTE"|"REJETE"|"TRANSFERE_ANALYSTE"|"INFOS_COMPLEMENTAIRES",
  "motif": "explication détaillée (30-600 chars)",
  "encours_apres_ticket_fcfa": <int>,
  "commission_estimee_fcfa": <int si PRE_ACCEPTE, null sinon>,
  "confiance": 0.0-1.0,
  "chunks_cites": ["chunk_id1", ...]
}}
""",
        expected_output="JSON valide correspondant au schéma AvisAnalyse",
        agent=agent,
    )

    crew = Crew(agents=[agent], tasks=[task], process=Process.sequential, verbose=False)
    result = crew.kickoff()
    raw = str(result.raw if hasattr(result, "raw") else result)
    return _parse_avis_analyse(raw, analyste_input)


def _parse_avis_analyse(raw: str, inp: AnalysteInput) -> AvisAnalyse:
    """Extrait et valide l'AvisAnalyse depuis la sortie LLM."""
    match = re.search(r"\{[\s\S]*\}", raw)
    if match:
        try:
            return AvisAnalyse.model_validate_json(match.group(0))
        except Exception:  # nosec B110 — fallback intentionnel si JSON invalide
            pass
    # Fallback robuste
    return AvisAnalyse(
        pre_decision="TRANSFERE_ANALYSTE",
        motif="Analyse automatique non conclusive, transfert à l'analyste humain requis.",
        encours_apres_ticket_fcfa=(
            inp.contexte.encours_actuel_fcfa + inp.ticket.montant_total_fcfa
        ),
        commission_estimee_fcfa=None,
        confiance=0.2,
        chunks_cites=["conditions_eligibilite#criteres-generaux"],
    )
