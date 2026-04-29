"""Outil CrewAI — Encours actuel d'un client."""
from __future__ import annotations

from pydantic import BaseModel, Field
from crewai.tools import BaseTool

from src.faas.config import get_settings


class _EncoursInput(BaseModel):
    client_id: str = Field(description="UUID du client dont on veut l'encours actuel")


class EncoursTool(BaseTool):
    """Retourne l'encours FaaS Capital actuel d'un client (tickets en cours non remboursés)."""

    name: str = "EncoursTool"
    description: str = (
        "Consulte l'encours actuel d'un client FaaS Capital, c'est-à-dire le montant total "
        "des tickets actuellement financés et non encore remboursés (en FCFA). "
        "Nécessaire pour vérifier le respect du plafond de la convention."
    )
    args_schema: type[BaseModel] = _EncoursInput

    def _run(self, client_id: str) -> str:
        try:
            from sqlalchemy import create_engine, text

            settings = get_settings()
            engine = create_engine(settings.database_url, connect_args={"connect_timeout": 5})
            with engine.connect() as conn:
                row = conn.execute(
                    text("""
                        SELECT COALESCE(SUM(montant_total_fcfa), 0) AS encours
                        FROM tickets
                        WHERE client_id = :cid
                          AND statut IN ('FINANCE', 'EN_COURS')
                    """),
                    {"cid": client_id},
                ).fetchone()

            encours = row[0] if row else 0
            return (
                f"Encours actuel du client {client_id} : {encours:,} FCFA\n"
                f"(tickets au statut FINANCE ou EN_COURS)"
            )

        except Exception as exc:
            return (
                f"[EncoursTool] Base de données indisponible ({exc}). "
                "Utilise l'encours_actuel_fcfa déjà fourni dans le contexte du ticket."
            )
