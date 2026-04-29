"""Outil CrewAI — Historique des transactions d'un client."""
from __future__ import annotations

from pydantic import BaseModel, Field
from crewai.tools import BaseTool

from src.faas.config import get_settings


class _HistoriqueInput(BaseModel):
    client_id: str = Field(description="UUID du client dont on veut l'historique")


class HistoriqueClientTool(BaseTool):
    """Retourne l'historique des tickets soumis par un client sur 90 jours."""

    name: str = "HistoriqueClientTool"
    description: str = (
        "Consulte l'historique transactionnel d'un client FaaS Capital sur les 90 derniers jours. "
        "Retourne le nombre de tickets soumis et le montant total en FCFA. "
        "Utile pour détecter une multiplication anormale de tickets."
    )
    args_schema: type[BaseModel] = _HistoriqueInput

    def _run(self, client_id: str) -> str:
        try:
            from sqlalchemy import create_engine, text

            settings = get_settings()
            engine = create_engine(settings.database_url, connect_args={"connect_timeout": 5})
            with engine.connect() as conn:
                row = conn.execute(
                    text("""
                        SELECT
                            COUNT(*)           AS nb_tickets,
                            COALESCE(SUM(montant_total_fcfa), 0) AS montant_total
                        FROM tickets
                        WHERE client_id = :cid
                          AND created_at >= NOW() - INTERVAL '90 days'
                    """),
                    {"cid": client_id},
                ).fetchone()

            if row:
                return (
                    f"Historique client {client_id} (90 derniers jours) :\n"
                    f"- Tickets soumis : {row[0]}\n"
                    f"- Montant total  : {row[1]:,} FCFA"
                )
            return f"Aucun historique trouvé pour le client {client_id}."

        except Exception as exc:
            return (
                f"[HistoriqueClientTool] Base de données indisponible ({exc}). "
                "Utilise les données d'historique déjà présentes dans le contexte du ticket."
            )
