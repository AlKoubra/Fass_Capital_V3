"""Outil CrewAI — Convention cadre d'un client."""
from __future__ import annotations

from pydantic import BaseModel, Field
from crewai.tools import BaseTool

from src.faas.config import get_settings


class _ConventionInput(BaseModel):
    client_id: str = Field(description="UUID du client dont on veut consulter la convention")


class ConventionTool(BaseTool):
    """Retourne les paramètres de la convention-cadre signée avec un client FaaS Capital."""

    name: str = "ConventionTool"
    description: str = (
        "Consulte la convention-cadre d'un client FaaS Capital : plafond autorisé, "
        "taux de commission, durée maximale des factures acceptées, secteurs exclus. "
        "Utiliser pour vérifier si un ticket respecte les conditions contractuelles."
    )
    args_schema: type[BaseModel] = _ConventionInput

    def _run(self, client_id: str) -> str:
        try:
            from sqlalchemy import create_engine, text

            settings = get_settings()
            engine = create_engine(settings.database_url, connect_args={"connect_timeout": 5})
            with engine.connect() as conn:
                row = conn.execute(
                    text("""
                        SELECT
                            plafond_fcfa,
                            taux_commission_pct,
                            echeance_max_jours,
                            secteurs_exclus
                        FROM conventions
                        WHERE client_id = :cid
                          AND statut = 'ACTIVE'
                        LIMIT 1
                    """),
                    {"cid": client_id},
                ).fetchone()

            if not row:
                return f"Aucune convention active trouvée pour le client {client_id}."

            plafond, taux, echeance_max, secteurs_exclus = row
            return (
                f"Convention active — client {client_id} :\n"
                f"- Plafond autorisé   : {plafond:,} FCFA\n"
                f"- Taux commission    : {taux:.2f} %\n"
                f"- Échéance max       : {echeance_max} jours\n"
                f"- Secteurs exclus    : {secteurs_exclus or 'aucun spécifique'}"
            )

        except Exception as exc:
            return (
                f"[ConventionTool] Base de données indisponible ({exc}). "
                "Utilise le plafond_convention_fcfa déjà fourni dans le contexte du ticket."
            )
