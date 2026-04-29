# 08 — Scripts shell, Makefile, entrypoint Docker

> **Objet** : tout ce qui n'est pas du Python applicatif mais qui fait
> tourner FaaS Capital — automatisation, scripts d'exploitation, hooks.
>
> **Pré-requis** : avoir lu `06_tutoriel_pas_a_pas.md` et `07_consignes_aux_agents.md`.

---

## Plan

| Partie | Sujet |
|--------|-------|
| **A** | Pourquoi des scripts shell dans un projet 100% Python ? |
| **B** | Le **Makefile** — 35+ cibles, la VRAIE interface de commande |
| **C** | **`deploy/entrypoint.sh`** — l'orchestration au démarrage du container |
| **D** | **`setup_check.sh`** — la pre-flight check de la formation |
| **E** | Les **`scripts/*.py`** invocables via `python -m scripts.X` |
| **F** | Le **hook `pre-commit`** — la dernière barrière avant push |
| **G** | Check-list : quand écrire un `.sh`, une cible `make`, ou un script Python ? |

---

# A — Pourquoi des scripts shell ?

Le code applicatif est en Python — agents, API, modèles, tests. Mais
**autour** du Python, il y a tout un écosystème **shell** :

```
┌─────────────────────────────────────────────────┐
│  Avant le Python                                │
│  → setup_check.sh : prérequis OS/Docker         │
│  → make install   : créer venv + deps           │
├─────────────────────────────────────────────────┤
│  Pendant le Python                              │
│  → entrypoint.sh : démarrage container          │
│  → make api      : lancer FastAPI               │
│  → make crew-bolt: lancer un bolt               │
├─────────────────────────────────────────────────┤
│  Autour du Python                               │
│  → make qa       : lint + types + sec + tests   │
│  → pre-commit    : hook git avant chaque commit │
│  → docker compose: orchestration multi-services │
└─────────────────────────────────────────────────┘
```

**3 raisons** de garder du shell même en projet Python :

1. **OS-level** : créer un venv, vérifier les ports, attendre Postgres
   sont des opérations qui se font naturellement en bash, pas en Python
2. **Universel** : `make` existe partout (macOS, Linux, BSD) ; pas
   besoin d'avoir Python installé pour faire `make doctor`
3. **Documentation auto** : `make help` est une habitude dev mondiale

---

# B — Le Makefile : 35+ cibles auto-documentées

`Makefile` est **le point d'entrée** humain du projet. Quand un nouveau dev
arrive, il tape `make help` — pas `cat README.md`.

## B.1 — Le pattern « self-documenting Makefile »

Toute cible qui a un commentaire `## ...` apparaît dans `make help`.

**Extrait du Makefile, lignes 21-26 :**

```make
.PHONY: help
help:  ## Affiche cette aide
	@echo "$(GREEN)FaaS Capital — cibles disponibles$(NC)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(YELLOW)%-25s$(NC) %s\n", $$1, $$2}'
```

**Comment ça marche** : `grep` extrait toutes les lignes `cible: ## description`,
`awk` les formate en colonnes. Vous écrivez `make help` → vous obtenez :

```
FaaS Capital — cibles disponibles
  help                      Affiche cette aide
  doctor                    Diagnostic complet (versions, ports, env)
  install                   Crée le venv et installe les deps
  qa                        Lint + typecheck + security + test
  up                        Démarre la stack Docker
  …
```

> **Règle d'or** : toute nouvelle cible que vous ajoutez DOIT avoir un `## …`.
> Sinon elle est invisible aux nouveaux arrivants.

## B.2 — Les variables en haut

```make
PYTHON  ?= python3.11           # ?= = "défaut, surchargeable"
VENV    := .venv                # := = "fixe une fois pour toutes"
UV      := uv
COMPOSE := docker compose
```

**Pourquoi `?=` vs `:=`** :
- `?=` : valeur par défaut, peut être écrasée — `PYTHON=python3.12 make install`
- `:=` : valeur fixe, ne change pas

## B.3 — Les 7 catégories de cibles

| Catégorie | Cibles principales | À quoi ça sert |
|-----------|--------------------|----------------|
| **Diagnostic** | `doctor`, `check`, `ps`, `logs` | Voir l'état du système |
| **Setup** | `install`, `install-prod`, `lock` | Créer venv + deps |
| **Qualité** | `format`, `lint`, `typecheck`, `security`, `qa` | Les 4 gates + agrégat |
| **Tests** | `test`, `test-unit`, `test-integration`, `test-cov` | Pytest + variantes |
| **Stack** | `up`, `down`, `clean`, `clean-all` | Docker compose |
| **App** | `api`, `shell`, `db-migrate`, `db-shell` | Lancer / inspecter |
| **Crew dev** | `crew-bolt`, `crew-window`, `crew-all` | Production de code IA |

## B.4 — Les 5 cibles fondamentales à retenir

```bash
make help          # 1. Découvrir le projet
make doctor        # 2. Vérifier que ma machine est prête
make up            # 3. Démarrer la stack Docker
make qa            # 4. Tout vérifier (lint+types+sec+tests)
make crew-bolt BOLT=24_admin_stats   # 5. Lancer un bolt
```

## B.5 — Décortique d'une cible composée

**`make qa`** est une **agrégation** :

```make
.PHONY: qa
qa: lint typecheck security test  ## Lint + typecheck + security + test
```

Cette ligne dit : « pour exécuter `qa`, exécute d'abord `lint`, `typecheck`,
`security`, `test` dans cet ordre ». Si `lint` échoue, `qa` s'arrête —
c'est l'idiome **fail-fast** par défaut de make.

## B.6 — La cible `doctor` : lecture d'un diagnostic

```make
.PHONY: doctor
doctor:  ## Diagnostic complet (versions, ports, env)
	@echo "$(GREEN)Python:$(NC) $$($(PYTHON) --version 2>&1 || echo 'non trouvé')"
	@echo "$(GREEN)uv:$(NC) $$($(UV) --version 2>&1 || echo 'non trouvé')"
	# … (5 lignes du même type)
	@echo "$(GREEN)Ports utilisés:$(NC)"
	@for port in 8000 5432 6333 3000 4000 11434; do \
		if lsof -ti :$$port >/dev/null 2>&1; then \
			echo "  $(RED)$$port pris$(NC)"; \
		else \
			echo "  $(GREEN)$$port libre$(NC)"; \
		fi; \
	done
```

**Patterns importants** :
- **`@`** devant la commande : ne pas afficher la commande elle-même (juste son output)
- **`$$`** au lieu de `$` : c'est l'échappement bash dans un Makefile
- **`||`** : « OU si ça plante » — `command || echo 'fallback'`
- **`;\`** en fin de ligne : continuer la même commande shell sur plusieurs lignes

---

# C — `deploy/entrypoint.sh` : l'orchestration au démarrage

Quand le container `api` démarre, il **n'exécute pas directement uvicorn**.
Il lance d'abord un script qui orchestre 5 étapes critiques.

## C.1 — Le code complet, annoté

**`deploy/entrypoint.sh`** :

```bash
#!/bin/sh                                              # POSIX shell (pas bash !)
# Entrypoint FaaS Capital — migrations + indexation + démarrage
set -e                                                 # ① fail-fast : exit dès qu'une commande échoue

# ─── Étape 1 : attendre que Postgres soit prêt ───────────────────
echo "[entrypoint] Attente PostgreSQL..."
until python -c "
import sys
from sqlalchemy import create_engine, text
try:
    e = create_engine('${DATABASE_URL}')                # ② substitution shell de la var d'env
    e.connect().execute(text('SELECT 1'))
    sys.exit(0)
except Exception:
    sys.exit(1)
" 2>/dev/null; do                                       # ③ rediriger stderr pour ne pas polluer
  sleep 2                                               # ④ retry toutes les 2 secondes
done
echo "[entrypoint] PostgreSQL prêt."

# ─── Étape 2 : attendre Qdrant ───────────────────────────────────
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

# ─── Étape 3 : appliquer les migrations Alembic ──────────────────
echo "[entrypoint] Migrations Alembic..."
alembic upgrade head                                    # ⑤ idempotent : applique seulement les nouvelles

# ─── Étape 4 : seeder les comptes démo ───────────────────────────
echo "[entrypoint] Seed des comptes de démo (idempotent)..."
python -m scripts.seed_demo || echo "[entrypoint] Seed ignoré (déjà présent ?)"
                                                        # ⑥ "|| echo" : tolère l'échec sans tuer le démarrage

# ─── Étape 5 : indexer le corpus RAG ─────────────────────────────
echo "[entrypoint] Indexation corpus RAG (idempotente)..."
python -m scripts.indexer_corpus || echo "[entrypoint] Indexation ignorée (Qdrant indisponible?)"

# ─── Étape 6 : lancer uvicorn ────────────────────────────────────
echo "[entrypoint] Démarrage uvicorn..."
LOG_LEVEL_LOWER=$(echo "${FAAS_LOG_LEVEL:-info}" | tr '[:upper:]' '[:lower:]')
                                                        # ⑦ uvicorn veut info, pas INFO
exec uvicorn src.faas.api.main:app \                    # ⑧ "exec" remplace le shell par uvicorn
  --host 0.0.0.0 \
  --port 8000 \
  --workers "${UVICORN_WORKERS:-2}" \
  --log-level "${LOG_LEVEL_LOWER}"
```

## C.2 — Les 8 patterns à retenir

| # | Pattern | Pourquoi |
|---|---------|----------|
| ① | `set -e` | Une commande qui échoue arrête tout le script — pas de démarrage avec une migration ratée |
| ② | `${VAR}` | Lit la variable d'env injectée par `docker compose` |
| ③ | `2>/dev/null` | Cacher les erreurs de polling (sinon les logs sont illisibles) |
| ④ | `sleep 2` dans `until` | Polling doux — on n'attend pas activement |
| ⑤ | `alembic upgrade head` | Idempotent : si déjà à `head`, fait rien |
| ⑥ | `cmd \|\| echo "..."` | Tolérer un échec non-bloquant (le seed peut planter si déjà fait) |
| ⑦ | `tr '[:upper:]' '[:lower:]'` | Normaliser la casse — uvicorn rejette `INFO` |
| ⑧ | `exec uvicorn` | **Le shell disparaît**, uvicorn devient PID 1 — gestion correcte des signaux SIGTERM |

> **Le piège classique** : si vous oubliez `exec` et faites juste `uvicorn ...`,
> le shell reste en PID 1 et il intercepte les signaux. `docker stop` ne
> termine pas proprement uvicorn → 10s de timeout → SIGKILL → perte de
> requêtes en cours.

## C.3 — Pourquoi **`#!/bin/sh`** et pas `#!/bin/bash` ?

L'image Docker `python:3.11.15-slim` est basée sur Debian slim, qui
**n'embarque pas bash** par défaut — uniquement `dash` (POSIX shell).
Si vous mettez `#!/bin/bash`, votre container plantera au démarrage.

**Conséquence** : pas de syntaxe bash-only :
- ❌ `[[ $foo == "bar" ]]`  → utiliser `[ "$foo" = "bar" ]`
- ❌ `array=(a b c)`         → utiliser des variables séparées
- ❌ `<(commande)` (process substitution)  → utiliser des fichiers temp

---

# D — `setup_check.sh` : la pre-flight check de la formation

Le script que les stagiaires lancent **la veille** pour vérifier leur poste.
On l'a écrit nous, donc on peut décortiquer chaque choix.

## D.1 — Structure générale

```bash
#!/usr/bin/env bash                       # ① bash explicite (script local, pas dans Docker)
set -euo pipefail                         # ② strict mode : -e + -u (unset var = erreur) + pipefail

# ─── Helpers de couleur ─────────────────────────────
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'                              # ③ "No Color" = reset

ok()   { echo -e "${GREEN}✓${NC} $*"; }   # ④ fonction shell : 3 lignes pour status
warn() { echo -e "${YELLOW}⚠${NC} $*"; }
fail() { echo -e "${RED}✗${NC} $*"; FAILED=1; }

FAILED=0                                   # ⑤ accumulateur d'échecs

# ─── 8 sections de check ───────────────────────────
echo "1. Outils en ligne de commande"
command -v git >/dev/null && ok "git ..." || fail "git non installé"
# … (7 autres sections)

# ─── Verdict final ─────────────────────────────────
if [ "$FAILED" = "1" ]; then
  echo -e "${RED} ✗ Pré-requis incomplets${NC}"
  exit 1                                  # ⑥ exit code 1 → CI/CD peut détecter
else
  echo -e "${GREEN} ✓ Prêt pour la formation${NC}"
fi
```

## D.2 — Patterns à retenir

| # | Pattern | Pourquoi |
|---|---------|----------|
| ① | `#!/usr/bin/env bash` | Plus portable que `#!/bin/bash` (suit le `$PATH`) |
| ② | `set -euo pipefail` | Détecte 3 classes d'erreurs : commande échoue, var non définie, pipe partiel |
| ③ | Variables de couleur | Lisibilité du output dans un terminal |
| ④ | Fonctions `ok/warn/fail` | DRY : on écrit `ok "git installé"`, pas `echo -e "${GREEN}✓${NC} git installé"` à chaque fois |
| ⑤ | `FAILED=1` accumulateur | Permet de **continuer** les checks même après un échec, et de produire un verdict final |
| ⑥ | `exit 1` final | Permet à `bash setup_check.sh && make up` de s'arrêter si check fail |

## D.3 — Comment ajouter votre propre check

Le pattern à copier :

```bash
echo "9. Mon nouveau check"
if command_qui_teste_quelque_chose >/dev/null 2>&1; then
  ok "tout va bien"
else
  warn "rien de grave mais à vérifier"   # OU fail si bloquant
fi
```

Si votre check doit pouvoir bloquer le verdict final, utilisez `fail`.
Sinon, `warn` (le verdict reste vert).

---

# E — Les `scripts/*.py` invocables via `python -m`

À côté du code applicatif (`src/faas/`) et des tests (`tests/`), il y a
des **scripts d'opération** dans `scripts/`.

## E.1 — Inventaire

```
scripts/
├── __init__.py          ← rend le dossier importable comme module
├── indexer_corpus.py    ← indexer corpus_faas/ dans Qdrant
└── seed_demo.py         ← créer 3 comptes démo (idempotent)
```

## E.2 — Pourquoi `python -m scripts.X` et pas `bash` ?

| Approche | Avantage | Inconvénient |
|----------|----------|--------------|
| `bash scripts/indexer.sh` | Rapide à écrire | Pas typé, pas de réutilisation, pas de Pydantic |
| `python -m scripts.indexer_corpus` | Type-safe, importable, peut utiliser tout l'écosystème Python | Démarrage plus lent (~200 ms) |

**Règle FaaS** : tout ce qui touche au domaine (DB, Qdrant, agents) → Python
typé. Tout ce qui touche à l'OS (ports, fichiers, env) → shell.

## E.3 — Anatomie de `seed_demo.py`

```python
"""Seed initial — crée un tenant + 3 utilisateurs de démo."""
from __future__ import annotations
import sys
from uuid import uuid4

from sqlalchemy import select
from src.faas.auth.password import hash_password
from src.faas.domain.models.tenant import Tenant
from src.faas.domain.models.user import User
from src.faas.infra.db import get_session_factory


DEMO_USERS = [
    {"email": "admin@faas.local", "password": "admin1234", "role": "administrateur"},
    {"email": "partenaire@faas.local", "password": "partenaire1234", "role": "partenaire"},
    {"email": "client@faas.local", "password": "client1234", "role": "client"},
]


def main() -> int:
    session_factory = get_session_factory()
    with session_factory() as session:
        for spec in DEMO_USERS:
            existing = session.execute(
                select(User).where(User.email == spec["email"])
            ).scalar_one_or_none()
            if existing is None:
                # ① Idempotent : on ne crée que si absent
                session.add(User(...))
        session.commit()
    return 0


if __name__ == "__main__":
    sys.exit(main())                         # ② sys.exit transmet le code à l'OS
```

**Patterns importants** :

- **① Idempotence** : on lit avant d'écrire. Le script peut tourner 100×
  sans casser. C'est ce qui permet de l'appeler depuis l'entrypoint Docker
- **② `sys.exit(main())`** : convention Python pour qu'un script ait un
  exit code (0 = succès, autre = échec). Indispensable pour le shell

## E.4 — Anatomie de `indexer_corpus.py` (avec argparse)

```python
"""Indexe les fichiers de corpus_faas/ dans Qdrant.

Usage :
    python -m scripts.indexer_corpus           # idempotent
    python -m scripts.indexer_corpus --force   # drop + recreate
"""
import argparse
# … imports …

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--force",
        action="store_true",
        help="Drop + recreate collections"
    )
    args = parser.parse_args()

    if args.force:
        # 1. Supprimer toutes les collections
        for name in COLLECTIONS:
            client.delete_collection(name)

    # 2. (Re)créer et upsert tous les chunks
    for name, filename in COLLECTIONS.items():
        index_file(client, name, filename)
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

**Pattern argparse** : tout script avec un flag CLI doit utiliser `argparse`.
Permet `--help` automatique, validation des types, valeurs par défaut.

## E.5 — Comment écrire votre propre script

```bash
# 1. Créer le fichier
touch scripts/mon_script.py

# 2. Le rendre importable comme module
# (pas besoin de chmod +x — on lance avec python -m, pas ./)

# 3. Squelette minimal :
cat > scripts/mon_script.py <<'EOF'
"""Description du script."""
from __future__ import annotations
import sys

def main() -> int:
    print("Hello from script")
    return 0

if __name__ == "__main__":
    sys.exit(main())
EOF

# 4. L'invoquer :
docker compose exec api python -m scripts.mon_script
```

---

# F — Le hook `pre-commit` : la dernière barrière avant push

`pre-commit` est un framework qui exécute des **hooks git** — des scripts
qui tournent **avant** que `git commit` ne crée le commit.

## F.1 — Le fichier `.pre-commit-config.yaml`

```yaml
repos:
  # ─── Hygiène basique des fichiers ────────────────────────────
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: trailing-whitespace          # supprime les espaces en fin de ligne
      - id: end-of-file-fixer            # garantit un \n final
      - id: check-yaml                   # YAML syntaxe valide
      - id: check-toml                   # TOML syntaxe valide
      - id: check-json                   # JSON syntaxe valide
      - id: check-merge-conflict         # détecte les marqueurs <<<<< oubliés
      - id: check-added-large-files
        args: ["--maxkb=500"]            # bloque tout fichier > 500 Ko
      - id: detect-private-key           # détecte les clés privées commitées par erreur

  # ─── Lint + format Python ────────────────────────────────────
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.7.4
    hooks:
      - id: ruff                         # lint
        args: [--fix]                    # auto-corrige ce qui peut l'être
      - id: ruff-format                  # format

  # ─── Sécurité statique ───────────────────────────────────────
  - repo: https://github.com/PyCQA/bandit
    rev: 1.7.10
    hooks:
      - id: bandit
        args: ["-r", "src/", "-c", "pyproject.toml"]
        additional_dependencies: ["bandit[toml]"]
```

## F.2 — Comment l'installer (1 fois, à l'arrivée sur le projet)

```bash
# 1. Installer pre-commit dans le venv
source .venv/bin/activate
pip install pre-commit

# 2. Installer les hooks dans .git/hooks/
pre-commit install
# → écrit .git/hooks/pre-commit

# 3. (Optionnel) lancer sur tous les fichiers une fois pour ramener au propre
pre-commit run --all-files
```

## F.3 — Ce qui se passe à chaque `git commit`

```
[Vous]                  git commit -m "..."
                              │
                              ▼
[git hook]              .git/hooks/pre-commit
                              │
                              ▼
[pre-commit framework]  Lit .pre-commit-config.yaml
                              │
                              ▼
                        Lance ruff sur les fichiers staged
                              │
                              ├── ✓ tout passe → commit créé
                              │
                              └── ✗ erreur → commit AVORTÉ
                                            (vous corrigez, puis re-commitez)
```

> **Anti-pattern absolu : `git commit --no-verify`**.
> Ce flag **désactive** les hooks. Si vous l'utilisez sans raison, vous
> annulez tout l'intérêt du pre-commit. Ne l'utilisez **que** dans 2 cas :
> 1. Hook cassé qui empêche un commit légitime (alors : signaler + corriger le hook)
> 2. Commit d'urgence sur master en panne (alors : commit suivant avec fix complet)

## F.4 — Pourquoi ruff au pre-commit ET dans `make qa` ?

**Redondance volontaire**. Le pre-commit attrape les erreurs **avant**
qu'elles n'entrent dans l'historique git. `make qa` les attrape **après**,
en local ou en CI. Si quelqu'un fait `--no-verify`, le CI rattrape.

> **Principe** : autant de filets que possible, mais **chacun est non-bloquant
> indépendamment**. La sécurité ne repose pas sur un seul gate.

---

# G — Check-list : quel outil pour quelle tâche ?

Quand vous écrivez un nouvel utilitaire, posez-vous **dans cet ordre** :

```
        ┌─────────────────────────────────────────┐
        │   Quelle est la nature de l'utilitaire ?│
        └─────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
   Touche au          Touche à l'OS         Coordonne
   DOMAINE           (ports, fichiers,      plusieurs
   (DB, agents,        env, network)        commandes
   Pydantic)
        │                   │                   │
        ▼                   ▼                   ▼
   ✅ Python           ✅ Bash/sh           ✅ Cible Make
   scripts/X.py     setup_check.sh        make qa
                    entrypoint.sh         make crew-bolt
```

## G.1 — Heuristiques pratiques

| Question | Si OUI → ... | Si NON → ... |
|----------|-------------|--------------|
| Manipule SQLAlchemy / Pydantic / agents ? | Python (`scripts/*.py`) | Continuer |
| Test de connectivité, ports, env ? | Bash (`*.sh`) | Continuer |
| Suite de 2-3 commandes existantes ? | Cible Make | Continuer |
| Sera invoqué depuis Docker entrypoint ? | Bash POSIX (`#!/bin/sh`) | Continuer |
| Sera invoqué depuis CI/CD ? | Bash strict (`set -euo pipefail`) | Continuer |
| Sera lu par des humains régulièrement ? | Cible Make avec `## description` |  |

## G.2 — Les 3 erreurs typiques à éviter

1. **Réinventer Make en bash** : `mon_runner.sh` qui fait `if [ "$1" = "test" ] then …`
   → **non** : créez juste `make test`
2. **Réinventer Python en bash** : un script `.sh` qui parse du JSON avec
   `awk` → **non** : faites `python -m scripts.X`
3. **Mélanger les deux dans un seul fichier** : un `.sh` qui appelle Python
   inline avec une grosse string Python → **non** : extrayez dans un
   `scripts/X.py` propre

## G.3 — Le récap pour vos mini-bolts

Si pendant l'atelier (15h45-17h30) vous avez besoin d'écrire un utilitaire :

```
Besoin : "Compter les tickets en attente"
   → AVEC SQL/Pydantic        → scripts/compter_tickets.py
   → AVEC seulement curl      → cible make + curl + jq
   → AVEC seulement Postgres  → cible make + docker compose exec postgres psql

Besoin : "Vérifier que les ports sont libres avant le démarrage"
   → script .sh dans formation_stagiaires/starter/

Besoin : "Lancer pytest + ruff + mypy en une commande"
   → existe déjà : make qa
```

---

## Référence rapide

| Fichier | Rôle | À ne pas oublier |
|---------|------|------------------|
| `Makefile` | Interface humaine | `make help` toujours à jour |
| `deploy/entrypoint.sh` | Démarrage container | `#!/bin/sh`, `exec uvicorn` |
| `formation_stagiaires/starter/setup_check.sh` | Pre-flight formation | `set -euo pipefail` + accumulateur `FAILED` |
| `scripts/seed_demo.py` | Seed comptes démo | Idempotent, `sys.exit(main())` |
| `scripts/indexer_corpus.py` | Indexation RAG | `argparse` + flag `--force` |
| `.pre-commit-config.yaml` | Hooks git | Installer avec `pre-commit install` |

> **Principe directeur** : *le shell est l'OS, Python est le domaine, Make est l'humain*.
> Chacun reste dans son rôle. Quand on les fait coopérer proprement, le projet
> devient lisible par n'importe qui en 10 minutes.
