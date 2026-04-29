# Guide de lancement — FaaS Capital

> Durée estimée : 15 à 30 minutes selon votre connexion internet.

---

## Étape 0 — Vérifier les prérequis

```bash
# Ces 5 commandes doivent toutes répondre sans erreur
git --version           # git version 2.40+
docker --version        # Docker version 24+
docker compose version  # Docker Compose version v2.20+
make --version          # GNU Make 3.81+
curl --version          # n'importe quelle version
```

**Si une commande échoue** → voir § Résolution de problèmes en fin de fichier.

---

## Étape 1 — Cloner le projet

```bash
git clone <url-fournie-par-le-formateur> faas_capital
cd faas_capital
```

Vérifier que le dossier contient bien `docker-compose.yml` et `src/` :

```bash
ls -la
```

---

## Étape 2 — Configurer les secrets

```bash
cp .env.example .env
```

Ouvrir `.env` dans votre éditeur et renseigner **au minimum** :

```bash
# Voie cloud (recommandée — meilleure qualité LLM)
ANTHROPIC_API_KEY=sk-ant-...   # votre clé Anthropic

# Voie locale (si pas de clé Anthropic — requiert 8+ Go RAM)
# Rien à mettre ici, configurer Ollama à l'étape 4
```

Les autres variables ont des valeurs par défaut correctes pour le développement.

```bash
chmod 600 .env   # sécurité : fichier lisible seulement par vous
```

---

## Étape 3 — Démarrer la stack Docker

```bash
# Démarrer les services essentiels (postgres + qdrant + api)
docker compose up -d postgres qdrant api

# Suivre les logs du démarrage de l'API (ctrl+C pour quitter)
docker compose logs -f api
```

**Ce que vous devez voir dans les logs :**

```
[entrypoint] Attente PostgreSQL...
[entrypoint] PostgreSQL prêt.
[entrypoint] Attente Qdrant...
[entrypoint] Qdrant prêt.
[entrypoint] Migrations Alembic...
[entrypoint] Indexation corpus RAG (idempotente)...
[entrypoint] Démarrage uvicorn...
INFO:     Application startup complete.
```

Si vous voyez ces lignes, l'application est prête.

---

## Étape 4 (optionnel) — Voie locale avec Ollama

Si vous n'avez pas de clé Anthropic et voulez utiliser Ollama :

```bash
# Démarrer Ollama
docker compose up -d ollama

# Télécharger le modèle Qwen (~4.7 Go, 5-15 min selon connexion)
docker exec -it faas_capital-ollama-1 ollama pull qwen2.5-coder:7b

# Vérifier que le modèle est disponible
docker exec -it faas_capital-ollama-1 ollama list
```

Ensuite dans `.env` :
```bash
LLM_MODEL_APP_AGENTS=ollama/qwen2.5-coder:7b
```

---

## Étape 5 — Vérifier que tout fonctionne

```bash
# Health check de l'API
curl http://localhost:8000/health | python3 -m json.tool
```

Réponse attendue :
```json
{
  "status": "ok",
  "version": "0.1.0",
  "env": "development"
}
```

```bash
# Explorer l'API OpenAPI (Swagger interactif)
open http://localhost:8000/docs       # macOS
xdg-open http://localhost:8000/docs   # Linux
```

### Comptes de démo (créés automatiquement au premier démarrage)

Le seed est lancé automatiquement par l'entrypoint Docker. Trois comptes sont
disponibles immédiatement :

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Administrateur | `admin@faas.local` | `admin1234` |
| Partenaire financier | `partenaire@faas.local` | `partenaire1234` |
| Client PME | `client@faas.local` | `client1234` |

> Si vous ne voyez pas ces comptes, lancez manuellement :
> `docker compose exec api python -m scripts.seed_demo`

### Parcours utilisateur

```bash
# 1. Ouvrir la page de login (point d'entrée)
open http://localhost:8000/                  # → redirige vers /client/login

# 2. Se connecter en tant que client
#    → email: client@faas.local / password: client1234
#    → arrive sur /client/dashboard

# 3. Soumettre un ticket d'affacturage
#    → /client/tickets/nouveau

# 4. Se déconnecter, puis se reconnecter en partenaire
#    → /partenaire/dashboard
#    → voir les tickets en attente de décision

# 5. Se connecter en tant qu'admin (back-office)
open http://localhost:8000/admin/dashboard
#    → email: admin@faas.local / password: admin1234
```

### Test rapide en ligne de commande

```bash
# Récupérer un token JWT admin
TOKEN=$(curl -sS -X POST http://localhost:8000/api/v1/auth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin@faas.local&password=admin1234" | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

# Lister les clients (réponse: [] tant que personne ne s'est pré-enregistré)
curl -sS http://localhost:8000/api/v1/admin/clients \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

# Lister les tickets
curl -sS http://localhost:8000/api/v1/admin/tickets \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

---

## Étape 6 — Exécuter les tests

```bash
# Installer l'environnement Python (si vous travaillez hors Docker)
pip install uv
uv venv .venv
source .venv/bin/activate
uv pip install -e ".[dev]"

# Lancer les tests
make test
# ou directement :
pytest tests/ -v --tb=short
```

Résultat attendu : `118 passed` (aucun `FAILED`).

---

## Étape 7 — Explorer le making_of/

```bash
# Index des bolts
cat making_of/bolts/README.md

# ADR — décisions architecturales
ls making_of/decisions/

# Lire une décision clé (pourquoi HTMX plutôt que React ?)
cat making_of/decisions/ADR-DEV-007_choix_htmx_vs_react.md
```

---

## Étape 8 — Lancer le crew dev (optionnel, atelier après-midi)

```bash
# S'assurer d'être dans le venv avec deps
source .venv/bin/activate

# Lancer un bolt en mode simulé
python -m making_of.dev_crew.run --bolt 00_squelette

# Ou la séquence complète
python -m making_of.dev_crew.run --all
```

> **Note :** Le mode "simulé" (Mode B) signifie que vous jouez les 6 rôles
> manuellement en suivant la séquence, sans CrewAI automatique.
> Le mode "CrewAI réel" (Mode A) requiert Anthropic ou Ollama configuré.

---

## Commandes utiles du Makefile

```bash
make help          # liste toutes les cibles disponibles
make up            # démarrer tous les services
make down          # stopper (données conservées)
make clean         # stopper + supprimer les volumes (DONNÉES PERDUES)
make test          # lancer pytest
make lint          # ruff + mypy
make api           # démarrer FastAPI en mode dev (hot reload)
make db-migrate    # appliquer les migrations Alembic
make index-corpus  # (ré)indexer le corpus RAG dans Qdrant
make check         # vérifier que tous les services répondent
```

---

## Arrêt propre

```bash
# Stopper les services (données conservées dans les volumes Docker)
docker compose down

# Ou si vous voulez repartir de zéro (ATTENTION : perd les données)
docker compose down -v
```

---

## Résolution de problèmes

### Docker n'est pas installé (macOS)
```bash
# Télécharger Docker Desktop : https://www.docker.com/products/docker-desktop/
# Puis redémarrer le terminal
```

### make n'est pas disponible (macOS)
```bash
xcode-select --install
```

### make n'est pas disponible (Ubuntu/Debian)
```bash
sudo apt-get install -y make
```

### L'API ne répond pas après 2 minutes
```bash
# Voir les logs pour identifier le problème
docker compose logs api

# Causes fréquentes :
# - Postgres pas encore prêt (attendre 30s de plus)
# - .env manquant ou mal configuré
# - Port 8000 déjà utilisé par un autre service
```

### Conflit de port
```bash
# Dans .env, changer le port
API_PORT=8001   # ou tout autre port libre
docker compose down && docker compose up -d
```

### Mémoire insuffisante pour Ollama
```bash
# Vérifier la RAM disponible
free -h         # Linux
vm_stat         # macOS

# Solution : utiliser la voie cloud (ANTHROPIC_API_KEY) ou augmenter
# la mémoire allouée à Docker Desktop dans Preferences > Resources
```

### Tests qui échouent
```bash
# Voir l'erreur détaillée
pytest tests/ -v --tb=long

# Si les tests d'intégration DB échouent, vérifier que Postgres tourne
docker compose ps postgres
```

---

*Pour aller plus loin :* `making_of/setup/premier_lancement.md` contient
la version complète de ce guide avec des options avancées (air-gap,
réplication, etc.).
