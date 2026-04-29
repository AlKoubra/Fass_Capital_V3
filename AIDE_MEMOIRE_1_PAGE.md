# 🗒  FaaS Capital — Aide-mémoire 1 page (à imprimer)

## 🚀 Démarrer la stack

```bash
docker compose up -d postgres qdrant api    # ~45s pour healthy
curl localhost:8000/health                   # → status:ok
open http://localhost:8000/                  # → page de login
```

## 🔑 Comptes démo (seed automatique)

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | `admin@faas.local` | `admin1234` |
| Partenaire | `partenaire@faas.local` | `partenaire1234` |
| Client | `client@faas.local` | `client1234` |

## 🤖 Les 6 agents du crew dev — qui lit quoi, qui écrit quoi

| # | Agent | LIT | ÉCRIT |
|---|-------|-----|-------|
| 1 | Architecte | `intent.md` | `plan.json` |
| 2 | Spec-Writer | `plan.json` | `tests/` (rouges) |
| 3 | Codeur | `plan.json` + `tests/` | `src/` |
| 4 | Testeur | code + tests | `test_report.json` |
| 5 | Reviewer | tout | `review.md` |
| 6 | Scribe | tout | `notes.md` + index |

## 🎯 Cycle d'un bolt (45-50 min)

```
intent.md → plan.json → tests rouges → code → tests verts → review → commit
```

**Règle absolue** : pas de code avant tests rouges.

## 🛠 Commandes essentielles

```bash
# Diagnostic
make doctor                                   # versions + ports + .env
make ps                                       # état containers
make logs                                     # tail de tous les logs

# Qualité (les 4 gates)
make lint                                     # ruff
make typecheck                                # mypy --strict
make security                                 # bandit + pip-audit
make test                                     # pytest 118 tests
make qa                                       # les 4 d'un coup

# Stack
make up                                       # docker compose up -d
make down                                     # stop (volumes conservés)
make clean-all                                # stop + drop volumes (DANGER)

# Crew dev
make crew-bolt BOLT=24_admin_stats            # un bolt
make crew-window WIN=F1                       # une fenêtre parallèle
make crew-all                                 # toute la séquence
```

## 🧪 Auth en CLI

```bash
TOKEN=$(curl -sS -X POST http://localhost:8000/api/v1/auth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "username=admin@faas.local" \
  --data-urlencode "password=admin1234" \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

curl -sS http://localhost:8000/api/v1/admin/clients \
  -H "Authorization: Bearer $TOKEN"
```

## 🤖 Anatomie d'un Agent CrewAI

```python
agent = Agent(
    role="...",           # 1 phrase courte
    goal="...",           # objectif mesurable
    backstory="...",      # 5-15 lignes, prompt système
    tools=[...],          # outils Python typés
    llm=llm,              # Sonnet ou Qwen via LiteLLM
    allow_delegation=False,
    verbose=False,
    max_iter=5,
)
task = Task(
    description="...",    # contexte injecté + instructions numérotées
    expected_output="...",
    agent=agent,
)
crew = Crew(agents=[agent], tasks=[task], process=Process.sequential)
result = crew.kickoff()
```

## 🛡 Le ValidationGate

Après chaque appel LLM, vérifier les invariants Pydantic :

```python
avis = run_fraude_agent(input)
vr = validate_avis_fraude(avis, ticket)
if not vr.ok:
    retry()  # max 3 essais, puis fallback TRANSFERE_ANALYSTE
```

## 🆘 Si ça plante

| Erreur | Solution |
|--------|----------|
| `ruff: command not found` dans le container | `docker compose build api` |
| Login web ne marche pas | `docker compose exec api python -m scripts.seed_demo` |
| Tests vides en local | `source .venv/bin/activate && pytest tests/` |
| Migration Alembic ratée | `docker compose exec postgres psql -U faas -d faas -c "DROP TABLE alembic_version"` puis redémarrer |
| Qdrant trop de chunks | `python -m scripts.indexer_corpus --force` |

## 🔗 URLs locales

```
http://localhost:8000/              → page login (redirige selon rôle)
http://localhost:8000/docs          → Swagger interactif
http://localhost:8000/admin/dashboard → admin (après login)
http://localhost:6333/dashboard     → Qdrant UI (collections, points)
http://localhost:8000/health        → {"status":"ok",...}
```

## 📐 Les 4 gates qualité — VERDICT 0 erreur obligatoire

| Gate | Outil | Promesse |
|------|-------|----------|
| Lint | `ruff` 0.7.4 | 0 erreur (15 catégories) |
| Types | `mypy --strict` 1.13 | 0 `Any` implicite |
| Sécu | `bandit` 1.7.10 | 0 alerte HIGH |
| Tests | `pytest` 9.0.3 | 118 PASSED |

**Pas de gate court-circuitable**. Pre-commit hook installé : `pre-commit install`.

---

*1 page · imprimer recto-verso si besoin · garder sous les yeux*
