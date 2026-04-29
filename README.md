# Formation IA-SDLC — FaaS Capital
## Pack stagiaire — Lisez ce fichier en premier

> Vous tenez le **kit complet** pour la formation FaaS Capital.
> Il contient la présentation, la documentation, les exercices, et tout
> le matériel d'accompagnement de la journée.

---

## 📦 Ce que contient ce pack

```
formation_faas_capital_stagiaire/
├── README.md                          ← VOUS ÊTES ICI
├── AIDE_MEMOIRE_1_PAGE.md             ← Cheatsheet imprimable
├── FaaS_Capital_Making_Of.pptx        ← La présentation (17 slides)
├── formation_stagiaires/              ← La documentation
│   ├── 00_LISEZ_MOI_EN_PREMIER.md     ← Index et orientation par profil
│   ├── 01_contexte_projet.md          ← Le quoi et le pourquoi
│   ├── 02_guide_lancement.md          ← Démarrage pas à pas
│   ├── 03_aide_memoire_commandes.md   ← Cheatsheet
│   ├── 04_programme_de_la_journee.md  ← Programme heure par heure
│   ├── 05_glossaire.md                ← 30+ termes IA-SDLC + métier
│   ├── 06_tutoriel_pas_a_pas.md       🎯 Du zéro au mini-bolt (béotien)
│   ├── 07_consignes_aux_agents.md     🔧 Code Python des agents (CrewAI)
│   ├── 08_scripts_shell.md            ⚙️ Makefile + entrypoint Docker + hooks
│   └── starter/
│       ├── README.md                  ← Mode d'emploi du starter
│       ├── setup_check.sh             ← À LANCER LA VEILLE
│       ├── bolt_template/             ← Squelette à copier pendant l'atelier
│       └── vscode_workspace/          ← Configuration VS Code
└── code_extraits/                     ← Les fichiers décortiqués dans 07 et 08
    ├── README.md                      ← Carte des extraits
    ├── Makefile
    ├── .pre-commit-config.yaml
    ├── deploy/entrypoint.sh
    ├── scripts/{seed_demo,indexer_corpus}.py
    ├── src/faas/agents/{fraude,analyste,pipeline,validation,schemas}.py
    └── making_of/dev_crew/agents.py
```

**Volume total** : ~3 300 lignes de doc + ~1 300 lignes de code de référence + 17 slides + scripts.

---

## 🚀 Que faire MAINTENANT (la veille de la formation)

### Étape 1 — Récupérer le code source du projet

Le pack ne contient **pas** le code de FaaS Capital lui-même (4 200+ LOC,
118 tests, 24 bolts). Demandez l'URL du repo à votre formateur, puis :

```bash
git clone <url-fournie> faas_capital
cd faas_capital
```

### Étape 2 — Copier ce pack DANS le repo cloné

```bash
# Vous êtes dans le répertoire faas_capital/
# Copier le contenu du pack à la racine
cp -r /chemin/vers/formation_faas_capital_stagiaire/formation_stagiaires .
cp /chemin/vers/formation_faas_capital_stagiaire/FaaS_Capital_Making_Of.pptx .
```

> **Si le formateur a déjà inclus `formation_stagiaires/` dans le repo**,
> cette étape est inutile. Vérifiez avec `ls formation_stagiaires/`.

### Étape 3 — Vérifier votre poste

```bash
bash formation_stagiaires/starter/setup_check.sh
```

Si tout est ✓, super. Si ✗, lisez les messages — ils sont précis.

### Étape 4 — Pré-télécharger les images Docker (~10-15 min)

```bash
bash formation_stagiaires/starter/setup_check.sh --pull
```

Cela télécharge à l'avance les images `postgres`, `qdrant`, `ollama`.
Le jour J, votre stack démarrera en 45 secondes au lieu de 10 minutes.

### Étape 5 — Lire au moins 2 fichiers d'orientation

```bash
# 1. L'index général (5 min)
cat formation_stagiaires/00_LISEZ_MOI_EN_PREMIER.md

# 2. Selon votre profil, choisir UN fichier prioritaire :
#    - Débutant complet           → formation_stagiaires/06_tutoriel_pas_a_pas.md
#    - Dev Python expérimenté     → formation_stagiaires/07_consignes_aux_agents.md
#    - DevOps / SRE               → formation_stagiaires/08_scripts_shell.md
#    - Architecte / sponsor       → formation_stagiaires/01_contexte_projet.md
```

---

## 🎯 Le jour de la formation — séquence type

| Horaire | Bloc | Référence dans ce pack |
|---------|------|------------------------|
| 09h00 – 10h30 | Le projet & la méthode | PPT slides 1-7 + tuto §1, §2 |
| 10h45 – 12h30 | La stack en profondeur | PPT slides 8-15 + `07` + `08` |
| 14h00 – 15h30 | Agents & RAG en pratique | tuto §3, §4 |
| 15h45 – 17h30 | Atelier mini-bolt | tuto §5 + `starter/bolt_template/` |

---

## 🆘 En cas de problème

| Vous voyez… | Action |
|-------------|--------|
| `setup_check.sh` retourne ✗ | Lire la ligne `02_guide_lancement.md` § Résolution de problèmes |
| Une commande citée dans un doc échoue | Vérifier que vous êtes dans le repo `faas_capital/` (pas dans le pack) |
| `docker compose up` plante | `docker compose logs api` pour voir l'erreur |
| Login web ne marche pas | Vérifier que les comptes démo sont seedés : `docker compose exec api python -m scripts.seed_demo` |
| Un fichier `.md` cite un chemin qui n'existe pas | Le repo a peut-être divergé — signaler au formateur |

---

## 📚 Comprendre l'architecture des fichiers

Ce pack est construit sur **3 piliers pédagogiques** :

```
   06_tutoriel_pas_a_pas.md       ← LE PARCOURS
   ├─ Phase 1 : Comprendre                  (qu'est-ce qu'un agent ?)
   ├─ Phase 2 : Installer & lancer
   ├─ Phase 3 : Observer un agent
   ├─ Phase 4 : Voir le pipeline tourner
   └─ Phase 5 : Écrire votre mini-bolt

   07_consignes_aux_agents.md     ← LE CODE PYTHON
   ├─ A : Anatomie d'un Agent CrewAI
   ├─ B : Anatomie d'une Task
   ├─ C : Décortique de fraude.py
   ├─ D : Comment chaîner 2 agents
   ├─ E : Le crew dev (6 agents)
   └─ F : Check-list pour votre agent

   08_scripts_shell.md            ← L'INFRA
   ├─ A : Pourquoi du shell ?
   ├─ B : Le Makefile (35+ cibles)
   ├─ C : entrypoint.sh décortiqué
   ├─ D : setup_check.sh
   ├─ E : scripts/*.py
   ├─ F : pre-commit
   └─ G : Quel outil pour quelle tâche ?
```

Chaque fichier est **auto-suffisant** mais ils se complètent. À la fin
de la journée, vous pourrez **comprendre, modifier et étendre** FaaS
Capital sans dépendre d'un formateur.

---

## ✋ Règle d'or de la formation

**On ne contourne pas les gates.** Si `ruff`, `mypy`, `pytest` ou `bandit`
échouent, on **corrige** — on ne commente pas le code pour faire taire
l'erreur, on n'ajoute pas `# noqa` sans justification, on n'utilise pas
`git commit --no-verify`.

C'est exactement ce qu'un agent IA bien configuré ferait. C'est ce qui
fait la différence entre du code "qui marche" et du code de production.

---

## 🌍 À propos

| | |
|---|---|
| **Formation** | IA-SDLC — Agentic Development Lifecycle |
| **Cas d'étude** | FaaS Capital — affacturage as-a-service UEMOA |
| **Format** | 1 jour · ~6h utiles · alternance présentation / pratique |
| **Cohorte** | Dakar 2026 |
| **Méthode** | AI-DLC v1.0 — bolts, 6 agents, ValidationGates |
| **Stack** | FastAPI · CrewAI · Qdrant · PostgreSQL · HTMX · Ollama |

---

## ✅ Avant de commencer la journée — auto-diagnostic

Cochez ces 5 cases pour valider que vous êtes prêt :

- [ ] Repo `faas_capital/` cloné et accessible
- [ ] `bash formation_stagiaires/starter/setup_check.sh` retourne tout vert
- [ ] Vous avez lu **au moins** `00_LISEZ_MOI_EN_PREMIER.md`
- [ ] La présentation `FaaS_Capital_Making_Of.pptx` s'ouvre dans PowerPoint / LibreOffice / Keynote
- [ ] Vous savez répondre à : *« Qu'est-ce qu'un bolt ? Qu'est-ce qu'un intent ? Qu'est-ce qu'un ValidationGate ? »* (sinon → `05_glossaire.md`)

Si les 5 cases sont cochées, à demain. Bonne formation !

---

*Pack stagiaire FaaS Capital · Formation IA-SDLC · Agilicis · 2026-04-28*
