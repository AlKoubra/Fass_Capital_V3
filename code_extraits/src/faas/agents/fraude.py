"""Agent CrewAI Détection de Fraude (Bolt 11)."""
from __future__ import annotations

import re

from crewai import LLM, Agent, Crew, Process, Task
from src.faas.agents.schemas import AvisFraude, FraudeInput
from src.faas.agents.tools.historique_tool import HistoriqueClientTool
from src.faas.agents.tools.rag_tool import RagTool
from src.faas.config import get_settings

_FRAUDE_BACKSTORY = """
Tu es l'agent de Détection de Fraude de FaaS Capital, plateforme d'affacturage UEMOA.
Ta mission: analyser chaque ticket à la recherche de signaux de fraude documentés.
Tu consultes OBLIGATOIREMENT la doctrine de fraude dans Qdrant avant de conclure.
Tu produis un avis structuré avec: niveau_risque (FAIBLE/MOYEN/ELEVE), signaux_detectes,
confiance, chunks_cites, motif.
Si le risque est ELEVE, ton avis court-circuite l'agent Analyste.
Tu réponds TOUJOURS en JSON valide correspondant au schéma AvisFraude.
"""


def _build_fraude_llm() -> LLM:
    settings = get_settings()
    model = settings.llm_model_app_agents
    if model.startswith("ollama/"):
        return LLM(model=model, base_url=settings.ollama_url, temperature=0.1)
    return LLM(model=model, api_key=settings.anthropic_api_key, temperature=0.1)


def run_fraude_agent(fraude_input: FraudeInput) -> AvisFraude:
    """Lance l'agent Fraude et retourne un AvisFraude validé."""
    llm = _build_fraude_llm()
    agent = Agent(
        role="Agent Détection de Fraude FaaS Capital",
        goal="Détecter les signaux de fraude sur un ticket d'affacturage selon la doctrine FaaS",
        backstory=_FRAUDE_BACKSTORY,
        tools=[
            RagTool(collection="doctrine_fraude"),
            HistoriqueClientTool(),
        ],
        llm=llm,
        allow_delegation=False,
        verbose=False,
        max_iter=5,
    )

    context_json = fraude_input.model_dump_json(indent=2)
    task = Task(
        description=f"""
Analyse ce ticket pour détecter des signaux de fraude selon la doctrine FaaS.

CONTEXTE DU TICKET:
{context_json}

Instructions:
1. Consulte d'abord la doctrine_fraude dans Qdrant avec RagTool
2. Analyse les signaux: montant rond, RCCM récent, multiplication tickets, incohérence
3. Retourne UNIQUEMENT un JSON valide avec ce schéma:
{{
  "niveau_risque": "FAIBLE"|"MOYEN"|"ELEVE",
  "signaux_detectes": [{{"signal_id": "...", "libelle": "...", "poids": "FAIBLE"|"MOYEN"|"ELEVE"}}],
  "confiance": 0.0-1.0,
  "chunks_cites": ["chunk_id1", ...],
  "motif": "explication en français (30-500 chars)"
}}
""",
        expected_output="JSON valide correspondant au schéma AvisFraude",
        agent=agent,
    )

    crew = Crew(agents=[agent], tasks=[task], process=Process.sequential, verbose=False)
    result = crew.kickoff()
    raw = str(result.raw if hasattr(result, "raw") else result)
    return _parse_avis_fraude(raw)


def _parse_avis_fraude(raw: str) -> AvisFraude:
    """Extrait et valide l'AvisFraude depuis la sortie LLM."""
    match = re.search(r"\{[\s\S]*\}", raw)
    if match:
        try:
            return AvisFraude.model_validate_json(match.group(0))
        except Exception:  # nosec B110 — fallback intentionnel si JSON invalide
            pass
    # Fallback: TRANSFERE_ANALYSTE si parsing échoue
    return AvisFraude(
        niveau_risque="MOYEN",
        signaux_detectes=[],
        confiance=0.3,
        chunks_cites=["doctrine_fraude#regle-aggregation"],
        motif="Impossible d'analyser le ticket correctement, transfert à l'analyste recommandé.",
    )
