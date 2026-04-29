"""Indexe les fichiers de corpus_faas/ dans Qdrant.

Chaque chunk est extrait sur les sections markdown ###. Métadonnées
incluses : source, section, chunk_id, version_hash.

Usage :
    python -m scripts.indexer_corpus           # idempotent
    python -m scripts.indexer_corpus --force   # drop + recreate
"""
from __future__ import annotations

import argparse
import hashlib
import re
import sys
import uuid
from pathlib import Path

from qdrant_client import QdrantClient
from qdrant_client.http.models import Distance, PointStruct, VectorParams
from src.faas.config import get_settings

REPO_ROOT = Path(__file__).resolve().parent.parent
CORPUS_DIR = REPO_ROOT / "corpus_faas"

# Collection name -> filename
COLLECTIONS = {
    "doctrine_fraude": "doctrine_fraude.md",
    "conditions_eligibilite": "conditions_eligibilite.md",
    "grille_encours": "grille_encours.md",
    "bareme_commissions": "bareme_commissions.md",
    "liste_secteurs": "liste_secteurs.md",
}

CHUNK_ID_PATTERN = re.compile(r"`\[chunk_id:\s*(?P<id>[\w_\-]+#[\w_\-]+)\s*\]`")
SECTION_PATTERN = re.compile(r"^##\s+(?P<title>.+)$", re.MULTILINE)


def _file_hash(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()[:16]


def _chunk_markdown(content: str, source: str) -> list[dict]:
    """Découpe un .md sur les sections ###.

    Retourne une liste de chunks {chunk_id, section, text, source}.
    Le chunk_id est extrait du marqueur `[chunk_id: xxx#yyy]` quand présent,
    sinon généré depuis le titre.
    """
    chunks: list[dict] = []
    parts = SECTION_PATTERN.split(content)
    # parts[0] = avant la première ###, parts[1] = titre1, parts[2] = corps1, etc.
    for i in range(1, len(parts), 2):
        title = parts[i].strip()
        body = parts[i + 1] if i + 1 < len(parts) else ""
        text = f"## {title}\n\n{body}".strip()
        # Extraction chunk_id explicite si présent
        m = CHUNK_ID_PATTERN.search(body)
        if m:
            chunk_id = m.group("id")
        else:
            slug = re.sub(r"[^\w]+", "-", title.lower()).strip("-")
            chunk_id = f"{Path(source).stem}#{slug}"
        chunks.append({
            "chunk_id": chunk_id,
            "section": title,
            "text": text,
            "source": source,
        })
    return chunks


def index_collection(
    client: QdrantClient,
    collection_name: str,
    filename: str,
    embedder,
    force: bool = False,
) -> int:
    """Indexe un fichier de corpus dans une collection Qdrant. Retourne nb chunks."""
    path = CORPUS_DIR / filename
    if not path.exists():
        print(f"  ! {filename} absent — skipped")
        return 0

    content = path.read_text(encoding="utf-8")
    chunks = _chunk_markdown(content, filename)
    if not chunks:
        print(f"  ! {filename} : 0 chunks extraits")
        return 0

    version_hash = _file_hash(content)
    texts = [c["text"] for c in chunks]
    embeddings = list(embedder.embed(texts))
    if not embeddings:
        return 0

    vector_size = len(embeddings[0])

    # Drop si force, ou crée si absent
    if force and client.collection_exists(collection_name):
        client.delete_collection(collection_name)
    if not client.collection_exists(collection_name):
        client.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
        )

    points = [
        PointStruct(
            id=str(uuid.uuid4()),
            vector=list(embeddings[idx]),
            payload={
                "chunk_id": c["chunk_id"],
                "section": c["section"],
                "text": c["text"],
                "source": c["source"],
                "version_hash": version_hash,
            },
        )
        for idx, c in enumerate(chunks)
    ]
    client.upsert(collection_name=collection_name, points=points, wait=True)
    return len(points)


def main() -> int:
    parser = argparse.ArgumentParser(description="Indexe corpus_faas/ dans Qdrant.")
    parser.add_argument("--force", action="store_true", help="Drop + recreate collections")
    args = parser.parse_args()

    # Bypass proxy système pour les services locaux
    import os as _os
    _os.environ.setdefault("NO_PROXY", "localhost,127.0.0.1")

    settings = get_settings()
    print(f"Indexation corpus → {settings.qdrant_url}")

    client = QdrantClient(url=settings.qdrant_url, prefer_grpc=False, timeout=30)

    # Embedder fastembed
    from fastembed import TextEmbedding

    embedder = TextEmbedding(model_name="BAAI/bge-small-en-v1.5")

    total = 0
    for collection_name, filename in COLLECTIONS.items():
        n = index_collection(client, collection_name, filename, embedder, force=args.force)
        print(f"  ✓ {collection_name} : {n} chunks")
        total += n

    print(f"\nIndexation terminée : {total} chunks dans {len(COLLECTIONS)} collections.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
