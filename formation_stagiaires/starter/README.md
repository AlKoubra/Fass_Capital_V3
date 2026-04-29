# Starter Pack — Formation FaaS Capital

> Tout ce dont vous avez besoin pour aller vite pendant la journée.

---

## Ce que contient ce dossier

| Élément | Quand l'utiliser | Pour quoi faire |
|---------|------------------|------------------|
| `setup_check.sh` | **La veille** de la formation | Vérifier que votre poste est prêt |
| `bolt_template/` | **15h45** — atelier de l'après-midi | Squelette à copier pour votre mini-bolt |
| `vscode_workspace/` | **Au démarrage** de la journée | Configuration VS Code (lint auto, tests, debug) |

---

## Avant la formation (la veille)

### 1. Vérifier votre poste

```bash
git clone <url-fournie> faas_capital
cd faas_capital
bash formation_stagiaires/starter/setup_check.sh
```

Si tout est ✓, vous êtes prêt. Si vous voyez des ✗, voir
`02_guide_lancement.md` § Résolution de problèmes.

### 2. Pré-télécharger les images Docker (recommandé)

Cela évite 5 à 15 minutes d'attente au démarrage de la journée :

```bash
bash formation_stagiaires/starter/setup_check.sh --pull
```

### 3. Configurer VS Code (recommandé)

```bash
mkdir -p .vscode
cp formation_stagiaires/starter/vscode_workspace/*.json .vscode/
```

Puis ouvrir le projet dans VS Code. La barre de notification proposera
d'installer les extensions recommandées (Python, Pylance, Ruff, mypy,
Docker, etc.). Cliquer sur "Install All".

### 4. (optionnel) Configurer ANTHROPIC_API_KEY

Si vous avez une clé Anthropic, la mettre dans `.env` après l'avoir
copié de `.env.example`. Sinon, la voie locale Ollama suffit pour
toute la formation.

---

## Pendant la formation

### Matin — vous lisez et explorez

Pas besoin du starter pack pour cette partie. Tout se fait dans le
repo `faas_capital` lui-même.

### Après-midi — atelier mini-bolt (15h45)

```bash
# 1. Copier le template à votre nom
cp -r formation_stagiaires/starter/bolt_template making_of/bolts/24_<votre-slug>

# 2. Ouvrir les fichiers et les remplir dans l'ordre :
#    intent.md → plan.json → tests_rouges.md → tests/<...>.py → src/<...>.py
#    → test_report.json → review.md → notes.md

# 3. Valider en boucle :
docker compose exec api ruff check src/ tests/
docker compose exec api mypy src/ --strict
docker compose exec api pytest tests/unit/test_<bolt>.py -v

# 4. Commit
git add making_of/bolts/24_<votre-slug> src/ tests/
git commit -m "bolt-24-done: <description courte>"
```

---

## Si vous voulez aller plus loin (post-formation)

### `faas_capital_starter/` — reconstruire from-scratch

Le projet contient également un `faas_capital_starter/` à la racine
du repo : c'est une **mini-app vide** (FastAPI + SQLAlchemy + Alembic)
qui sert de point de départ si vous voulez **rebâtir l'app entièrement
par vous-même**, en repassant les 24 bolts un à un.

C'est volontairement minimal : un `/health`, un modèle vide, une
migration Alembic, et c'est tout. À utiliser après la formation, en
exercice personnel ou en projet d'équipe.

```bash
ls /Users/ed/projects/agilicis/faas_capital/faas_capital_starter/
# alembic.ini  alembic/  pyproject.toml  src/faas_starter/  tests/
```

---

## Pourquoi ce starter et pas un autre ?

| Décision | Raison |
|----------|--------|
| Pas de scaffolding `cookiecutter` | Lecture du repo existant > génération de code générique |
| Pas de notebook Jupyter | L'app est un service web, pas une analyse data |
| Pas de Docker dédié au starter | La stack du repo principal est déjà tout prête |
| Template bolt en MD + JSON | Identique à ce que produit le crew dev — apprentissage transverse |
| VS Code + Pylance + Ruff | Stack outil 100% gratuite, multiplateforme, type-checking au save |

---

## Rappel des liens utiles pendant la journée

| Question | Où chercher |
|----------|-------------|
| Comment ça démarre ? | `formation_stagiaires/02_guide_lancement.md` |
| Quelle commande pour... ? | `formation_stagiaires/03_aide_memoire_commandes.md` |
| Programme de la journée ? | `formation_stagiaires/04_programme_de_la_journee.md` |
| Que veut dire ce mot ? | `formation_stagiaires/05_glossaire.md` |
| Pourquoi ce choix technique ? | `making_of/decisions/ADR-DEV-NNN_*.md` |
| Comment un bolt est structuré ? | `making_of/bolts/00_squelette/intent.md` |
| Comment lancer un bolt CrewAI ? | `making_of/dev_crew/orchestration.md` |
