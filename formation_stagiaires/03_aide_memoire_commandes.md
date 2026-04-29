# Aide-mémoire — Commandes FaaS Capital

> Gardez ce fichier ouvert pendant la formation.

---

## Stack Docker

```bash
# Démarrer les services essentiels
docker compose up -d postgres qdrant api

# Démarrer tout (y compris Langfuse + LiteLLM + Ollama)
docker compose up -d

# Voir les logs en temps réel
docker compose logs -f api
docker compose logs -f postgres

# État des services
docker compose ps

# Redémarrer un service
docker compose restart api

# Stopper (volumes conservés)
docker compose down

# Reset complet (DANGER — supprime les données)
docker compose down -v
```

---

## API FastAPI

```bash
# Health check
curl http://localhost:8000/health

# Docs interactives
open http://localhost:8000/docs

# Portails UI
open http://localhost:8000/           # Client
open http://localhost:8000/admin/dashboard  # Admin

# Créer un token JWT (exemple)
curl -s -X POST http://localhost:8000/auth/token \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@faas.sn","password":"<pwd>"}' | jq .access_token

# Appel authentifié (avec token)
TOKEN="eyJ..."
curl -s http://localhost:8000/admin/clients \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## Tests

```bash
# Tous les tests (unit + intégration)
pytest tests/ -v

# Tests unit seulement
pytest tests/unit/ -v

# Tests d'intégration seulement
pytest tests/integration/ -v

# Un fichier spécifique
pytest tests/unit/test_tools_agents.py -v

# Avec couverture
pytest tests/ --cov=src/faas --cov-report=term-missing

# Tests rapides (sans les lents)
pytest tests/ -v -m "not slow"
```

---

## Qualité du code

```bash
# Linting + formatage (ruff)
ruff check src/ tests/
ruff check --fix src/ tests/   # auto-corriger

# Type checking (mypy strict)
mypy src/ --strict

# Sécurité (bandit)
bandit -r src/ -ll

# Tout en une commande
make lint
```

---

## Base de données

```bash
# Appliquer les migrations
alembic upgrade head

# État des migrations
alembic current
alembic history

# Créer une nouvelle migration (à partir des modèles)
alembic revision --autogenerate -m "description"

# Rollback d'une migration
alembic downgrade -1

# Connexion directe à PostgreSQL
docker compose exec postgres psql -U faas -d faas
```

---

## RAG (Qdrant)

```bash
# Réindexer le corpus
python -m scripts.indexer_corpus

# Vérifier les collections dans Qdrant
curl http://localhost:6333/collections | jq

# Voir une collection
curl http://localhost:6333/collections/politiques_credit | jq

# Interface Qdrant (si elle est disponible)
open http://localhost:6333/dashboard
```

---

## CrewAI — Crew Dev

```bash
# Lancer un bolt en mode A (CrewAI réel)
python -m making_of.dev_crew.run --bolt 00_squelette
python -m making_of.dev_crew.run --bolt 01_config

# Lancer une fenêtre parallèle
python -m making_of.dev_crew.run --window F1

# Lancer la séquence complète
python -m making_of.dev_crew.run --all

# Voir l'état des bolts
cat making_of/bolts/README.md
```

---

## Environnement Python

```bash
# Créer et activer l'environnement
uv venv .venv
source .venv/bin/activate     # macOS/Linux
.venv\Scripts\activate        # Windows

# Installer les dépendances (avec dev)
uv pip install -e ".[dev]"

# Vérifier les vulnérabilités
pip-audit

# Vérifier que tout est installé
python -c "import faas; print('ok')"
```

---

## Ollama (modèle local)

```bash
# Télécharger le modèle
docker exec -it faas_capital-ollama-1 ollama pull qwen2.5-coder:7b

# Lister les modèles disponibles
docker exec -it faas_capital-ollama-1 ollama list

# Tester une inférence directe
curl http://localhost:11434/api/generate \
  -d '{"model":"qwen2.5-coder:7b","prompt":"Explique le TDD en 1 phrase"}' \
  | jq .response
```

---

## Makefile (toutes les cibles)

```bash
make help           # aide
make up             # docker compose up -d (tous services)
make down           # docker compose down
make clean          # down + rm volumes
make api            # uvicorn dev (hot reload, hors docker)
make test           # pytest
make lint           # ruff + mypy
make fmt            # ruff format
make db-migrate     # alembic upgrade head
make db-reset       # drop + create + migrate (DEV only)
make index-corpus   # python -m scripts.indexer_corpus
make check          # vérifier que tous les services répondent
make crew-bolt      # make crew-bolt BOLT=00_squelette
make crew-all       # séquence complète
```

---

## Variables d'environnement utiles

| Variable | Défaut | Description |
|----------|--------|-------------|
| `ANTHROPIC_API_KEY` | vide | Clé Anthropic (cloud LLM) |
| `LLM_MODEL_APP_AGENTS` | `ollama/qwen2.5-coder:7b` | Modèle pour les agents applicatifs |
| `FAAS_ENV` | `development` | Environnement (active/désactive features) |
| `FAAS_LOG_LEVEL` | `INFO` | Niveau de log (`DEBUG` pour verbose) |
| `API_PORT` | `8000` | Port de l'API |
| `POSTGRES_PORT` | `5432` | Port PostgreSQL |
| `QDRANT_HTTP_PORT` | `6333` | Port HTTP Qdrant |
| `UVICORN_WORKERS` | `2` | Nombre de workers uvicorn |

---

## Raccourcis Git

```bash
# Voir l'état
git status
git log --oneline -10

# Créer un commit bolt
git add src/ tests/ making_of/bolts/NN/
git commit -m "bolt-NN-done: description"

# Voir les tags bolt
git tag | grep bolt
```

---

*En cas de doute :* `making_of/setup/premier_lancement.md` et
`making_of/build/reproductibilite.md` contiennent les références complètes.
