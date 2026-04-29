#!/bin/sh
# Entrypoint FaaS Capital — migrations + indexation + démarrage
set -e

echo "[entrypoint] Attente PostgreSQL..."
until python -c "
import sys
from sqlalchemy import create_engine, text
try:
    e = create_engine('${DATABASE_URL}')
    e.connect().execute(text('SELECT 1'))
    sys.exit(0)
except Exception:
    sys.exit(1)
" 2>/dev/null; do
  sleep 2
done
echo "[entrypoint] PostgreSQL prêt."

echo "[entrypoint] Attente Qdrant..."
until python -c "
import sys, urllib.request
try:
    urllib.request.urlopen('${QDRANT_URL:-http://qdrant:6333}/healthz', timeout=3)
    sys.exit(0)
except Exception:
    sys.exit(1)
" 2>/dev/null; do
  sleep 2
done
echo "[entrypoint] Qdrant prêt."

echo "[entrypoint] Migrations Alembic..."
alembic upgrade head

echo "[entrypoint] Seed des comptes de démo (idempotent)..."
python -m scripts.seed_demo || echo "[entrypoint] Seed ignoré (déjà présent ?)"

echo "[entrypoint] Indexation corpus RAG (idempotente)..."
python -m scripts.indexer_corpus || echo "[entrypoint] Indexation ignorée (Qdrant indisponible?)"

echo "[entrypoint] Démarrage uvicorn..."
# uvicorn attend les niveaux en minuscules (info, debug...) — FAAS_LOG_LEVEL peut être en majuscules
LOG_LEVEL_LOWER=$(echo "${FAAS_LOG_LEVEL:-info}" | tr '[:upper:]' '[:lower:]')
exec uvicorn src.faas.api.main:app \
  --host 0.0.0.0 \
  --port 8000 \
  --workers "${UVICORN_WORKERS:-2}" \
  --log-level "${LOG_LEVEL_LOWER}"
