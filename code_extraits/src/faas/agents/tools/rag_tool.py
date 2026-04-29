"""Outil CrewAI — Recherche sémantique dans Qdrant."""
from __future__ import annotations

from pydantic import BaseModel, Field
from crewai.tools import BaseTool

from src.faas.config import get_settings


class _RagInput(BaseModel):
    query: str = Field(description="La question ou le sujet à rechercher dans la doctrine FaaS")


class RagTool(BaseTool):
    """Recherche sémantique dans une collection Qdrant FaaS Capital.

    Instancier avec la collection cible :
        RagTool(collection="doctrine_fraude")
    """

    name: str = "RagTool"
    description: str = (
        "Recherche sémantique dans la base de connaissance FaaS Capital. "
        "Retourne les chunks documentaires les plus pertinents avec leurs identifiants."
    )
    args_schema: type[BaseModel] = _RagInput
    collection: str = ""

    def model_post_init(self, __context: object) -> None:
        # Personnalise le nom pour faciliter le debug CrewAI
        self.name = f"RagTool[{self.collection}]"
        self.description = (
            f"Recherche sémantique dans la collection '{self.collection}' de Qdrant. "
            "Retourne les passages de doctrine les plus pertinents avec leurs chunk_id."
        )

    def _run(self, query: str) -> str:
        try:
            from fastembed import TextEmbedding
            from qdrant_client import QdrantClient

            settings = get_settings()
            client = QdrantClient(url=settings.qdrant_url, timeout=10)
            embedder = TextEmbedding(model_name="BAAI/bge-small-en-v1.5")
            vector = list(embedder.embed([query]))[0].tolist()

            hits = client.search(
                collection_name=self.collection,
                query_vector=vector,
                limit=4,
            )
            if not hits:
                return f"Aucun résultat dans '{self.collection}' pour : {query}"

            chunks = []
            for hit in hits:
                chunk_id = hit.payload.get("chunk_id", str(hit.id))
                text = hit.payload.get("text", "").strip()
                chunks.append(f"[{chunk_id}]\n{text}")
            return "\n\n---\n\n".join(chunks)

        except Exception as exc:
            return (
                f"[RagTool] Service Qdrant indisponible ({exc}). "
                "Raisonne avec tes connaissances générales de la doctrine FaaS Capital."
            )
