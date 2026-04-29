# FaaS Capital — Makefile
# Cibles : `make help` pour la liste complète

.DEFAULT_GOAL := help
SHELL := /bin/bash

# Couleurs
GREEN  := \033[0;32m
YELLOW := \033[0;33m
RED    := \033[0;31m
NC     := \033[0m

# Variables
PYTHON ?= python3.11
VENV   := .venv
UV     := uv
COMPOSE := docker compose

# ===== Help =====

.PHONY: help
help:  ## Affiche cette aide
	@echo "$(GREEN)FaaS Capital — cibles disponibles$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(YELLOW)%-25s$(NC) %s\n", $$1, $$2}'

# ===== Diagnostic =====

.PHONY: doctor
doctor:  ## Diagnostic complet (versions, ports, env)
	@echo "$(GREEN)Python:$(NC) $$($(PYTHON) --version 2>&1 || echo 'non trouvé')"
	@echo "$(GREEN)uv:$(NC) $$($(UV) --version 2>&1 || echo 'non trouvé')"
	@echo "$(GREEN)Docker:$(NC) $$(docker --version 2>&1 || echo 'non trouvé')"
	@echo "$(GREEN)Compose:$(NC) $$(docker compose version 2>&1 || echo 'non trouvé')"
	@echo "$(GREEN)Git:$(NC) $$(git --version 2>&1 || echo 'non trouvé')"
	@echo ""
	@echo "$(GREEN)Ports utilisés:$(NC)"
	@for port in 8000 5432 6333 3000 4000 11434; do \
		if lsof -ti :$$port >/dev/null 2>&1; then \
			echo "  $(RED)$$port pris$(NC)"; \
		else \
			echo "  $(GREEN)$$port libre$(NC)"; \
		fi; \
	done
	@echo ""
	@if [ -f .env ]; then \
		echo "$(GREEN).env présent$(NC) ($(shell stat -f '%Sp' .env 2>/dev/null || stat -c '%a' .env 2>/dev/null))"; \
	else \
		echo "$(RED).env absent$(NC) — copier .env.example"; \
	fi

# ===== Setup =====

.PHONY: install
install:  ## Crée le venv et installe les deps
	@if [ ! -d $(VENV) ]; then \
		echo "$(GREEN)Création venv $(VENV) avec $(PYTHON)$(NC)"; \
		$(UV) venv --python $(PYTHON) $(VENV); \
	fi
	@echo "$(GREEN)Installation deps$(NC)"
	@$(UV) pip install --python $(VENV)/bin/python -e ".[dev]"

.PHONY: install-prod
install-prod:  ## Installation production (sans deps dev)
	@$(UV) pip install --python $(VENV)/bin/python -e "."

.PHONY: lock
lock:  ## Génère requirements.lock pinné
	@$(UV) pip compile pyproject.toml --extra dev -o requirements.lock

# ===== Qualité =====

.PHONY: format
format:  ## Format avec ruff
	@$(VENV)/bin/ruff format src tests

.PHONY: lint
lint:  ## Lint ruff
	@$(VENV)/bin/ruff check src tests

.PHONY: typecheck
typecheck:  ## mypy --strict
	@$(VENV)/bin/mypy src

.PHONY: security
security:  ## bandit + pip-audit
	@$(VENV)/bin/bandit -r src
	@$(VENV)/bin/pip-audit

.PHONY: qa
qa: lint typecheck security test  ## Lint + typecheck + security + test

# ===== Tests =====

.PHONY: test
test:  ## Tests unit + integration
	@$(VENV)/bin/pytest tests/unit tests/integration -v

.PHONY: test-unit
test-unit:  ## Tests unit seul
	@$(VENV)/bin/pytest tests/unit -v

.PHONY: test-integration
test-integration:  ## Tests integration seul
	@$(VENV)/bin/pytest tests/integration -v

.PHONY: test-e2e
test-e2e:  ## Tests E2E (LLM mocké)
	@$(VENV)/bin/pytest tests/e2e -v -m "not live"

.PHONY: test-live
test-live:  ## Tests E2E avec vrai LLM (coûteux)
	@$(VENV)/bin/pytest tests/e2e -v -m live

.PHONY: test-cov
test-cov:  ## Tests avec couverture HTML
	@$(VENV)/bin/pytest --cov=src --cov-report=html --cov-report=term

# ===== Stack =====

.PHONY: up
up:  ## Démarre la stack Docker
	@$(COMPOSE) up -d
	@echo "$(GREEN)Stack démarrée. make check pour vérifier.$(NC)"

.PHONY: down
down:  ## Stoppe la stack (conserve volumes)
	@$(COMPOSE) down

.PHONY: clean
clean:  ## Nettoyage caches Python
	@find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	@find . -type d -name "*.egg-info" -exec rm -rf {} + 2>/dev/null || true
	@rm -rf .pytest_cache .mypy_cache .ruff_cache htmlcov .coverage

.PHONY: clean-all
clean-all: clean down  ## Clean + arrête Docker + supprime volumes
	@$(COMPOSE) down -v
	@echo "$(YELLOW)Volumes supprimés. Données locales perdues.$(NC)"

.PHONY: logs
logs:  ## Tail logs de tous les services
	@$(COMPOSE) logs -f --tail=100

.PHONY: ps
ps:  ## État des conteneurs
	@$(COMPOSE) ps

.PHONY: check
check:  ## Vérifie que tous les services répondent
	@echo "$(GREEN)Vérification de la stack$(NC)"
	@curl -fsS http://localhost:6333/collections >/dev/null && echo "$(GREEN)✓ Qdrant$(NC)" || echo "$(RED)✗ Qdrant$(NC)"
	@curl -fsS http://localhost:3000/api/public/health >/dev/null 2>&1 && echo "$(GREEN)✓ Langfuse$(NC)" || echo "$(YELLOW)? Langfuse$(NC)"
	@curl -fsS http://localhost:4000/health >/dev/null 2>&1 && echo "$(GREEN)✓ LiteLLM$(NC)" || echo "$(YELLOW)? LiteLLM$(NC)"
	@curl -fsS http://localhost:11434/api/tags >/dev/null 2>&1 && echo "$(GREEN)✓ Ollama$(NC)" || echo "$(YELLOW)? Ollama$(NC)"
	@$(COMPOSE) exec -T postgres pg_isready -U faas >/dev/null 2>&1 && echo "$(GREEN)✓ Postgres$(NC)" || echo "$(RED)✗ Postgres$(NC)"

# ===== Application =====

.PHONY: api
api:  ## Lance l'API FastAPI sur :8000
	@$(VENV)/bin/uvicorn src.faas.api.main:app --reload --host 0.0.0.0 --port 8000

.PHONY: shell
shell:  ## Shell Python dans le venv
	@$(VENV)/bin/python

# ===== Base de données =====

.PHONY: db-create
db-create:  ## Crée la base si absente
	@$(COMPOSE) exec -T postgres psql -U faas -lqt | grep -qw faas || \
		$(COMPOSE) exec -T postgres createdb -U faas faas

.PHONY: db-migrate
db-migrate:  ## Applique migrations alembic
	@$(VENV)/bin/alembic upgrade head

.PHONY: db-rollback
db-rollback:  ## Rollback dernière migration
	@$(VENV)/bin/alembic downgrade -1

.PHONY: db-reset
db-reset:  ## DEV uniquement : drop + recrée + migrate
	@$(VENV)/bin/alembic downgrade base
	@$(VENV)/bin/alembic upgrade head

.PHONY: db-shell
db-shell:  ## psql interactif
	@$(COMPOSE) exec postgres psql -U faas -d faas

# ===== Corpus RAG =====

.PHONY: index-corpus
index-corpus:  ## Indexe corpus_faas/*.md dans Qdrant
	@$(VENV)/bin/python -m scripts.indexer_corpus

.PHONY: reindex-corpus
reindex-corpus:  ## Drop collections + réindexe (force)
	@$(VENV)/bin/python -m scripts.indexer_corpus --force

# ===== Crew dev =====

.PHONY: crew-bolt
crew-bolt:  ## Lance un bolt par le crew dev (BOLT=NN_slug)
	@$(VENV)/bin/python -m making_of.dev_crew.run --bolt $(BOLT)

.PHONY: crew-window
crew-window:  ## Lance une fenêtre parallèle (WIN=F1|F2|F3)
	@$(VENV)/bin/python -m making_of.dev_crew.run --window $(WIN)

.PHONY: crew-all
crew-all:  ## Lance toute la séquence des bolts
	@$(VENV)/bin/python -m making_of.dev_crew.run --all

.PHONY: crew-status
crew-status:  ## État des bolts (DONE / BLOCKED / pending)
	@$(VENV)/bin/python -m making_of.dev_crew.status

# ===== Audit AI-DLC =====

.PHONY: benchmark
benchmark:  ## Lance le golden dataset (mock-LLM)
	@$(VENV)/bin/pytest tests/e2e/test_scenarios_golden.py -v

.PHONY: audit
audit:  ## Audit 3D fonctionnel + cadre + process
	@$(VENV)/bin/python -m scripts.auditer_complet

.PHONY: manifest
manifest:  ## Génère making_of/audit/manifest.json
	@$(VENV)/bin/python -m scripts.generer_manifest

.PHONY: livrable
livrable:  ## Produit le .zip livrable
	@$(VENV)/bin/python -m scripts.livrable_generer

# ===== Build =====

.PHONY: build
build:  ## Build image Docker app
	@docker build -t faas-capital:dev .

.PHONY: image-info
image-info:  ## Taille, USER, healthcheck de l'image
	@docker images faas-capital --format "Taille: {{.Size}}"
	@docker inspect faas-capital:dev | jq '.[0].Config.User, .[0].Config.Healthcheck.Test'
