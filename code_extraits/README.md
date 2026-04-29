# Extraits de code — fichiers décortiqués dans la documentation

> **Pourquoi ce dossier ?**
> Pour que vous puissiez lire `formation_stagiaires/07_consignes_aux_agents.md`
> et `formation_stagiaires/08_scripts_shell.md` **avec le code sous les
> yeux**, sans avoir besoin d'avoir cloné le repo `faas_capital/` au préalable.
>
> Tous les fichiers ici sont des **copies du repo**. Quand vous travaillerez
> dans le repo, c'est le repo qui fait foi. Ces extraits sont en lecture
> seule, à des fins pédagogiques.

---

## 📂 Carte des fichiers et où ils sont décortiqués

| Fichier (ici) | Documenté dans | Section |
|---------------|----------------|---------|
| `Makefile` | `08_scripts_shell.md` | B — Makefile (35+ cibles) |
| `.pre-commit-config.yaml` | `08_scripts_shell.md` | F — Hook pre-commit |
| `deploy/entrypoint.sh` | `08_scripts_shell.md` | C — entrypoint Docker |
| `scripts/seed_demo.py` | `08_scripts_shell.md` | E.3 — Anatomie de seed_demo |
| `scripts/indexer_corpus.py` | `08_scripts_shell.md` | E.4 — Anatomie de indexer_corpus |
| `src/faas/agents/fraude.py` | `07_consignes_aux_agents.md` | C — Décortique de l'agent Fraude |
| `src/faas/agents/analyste.py` | `07_consignes_aux_agents.md` | A, B (exemples) |
| `src/faas/agents/pipeline.py` | `07_consignes_aux_agents.md` | D.2 — Pipeline FaaS |
| `src/faas/agents/validation.py` | `07_consignes_aux_agents.md` | D.2 — ValidationGate |
| `src/faas/agents/schemas.py` | `06_tutoriel_pas_a_pas.md` | 3.4 — Output AvisFraude |
| `making_of/dev_crew/agents.py` | `07_consignes_aux_agents.md` | E — Crew dev (6 agents) |

---

## 📐 Volumes

| Catégorie | Lignes |
|-----------|--------|
| Shell (entrypoint.sh, Makefile, pre-commit) | ~270 |
| Scripts Python (seed_demo, indexer_corpus) | ~250 |
| Agents applicatifs (5 fichiers) | ~570 |
| Crew dev (agents.py) | ~190 |
| **Total** | **~1 280 LOC** |

---

## 🎯 Comment utiliser ce dossier

### Pendant que vous lisez la documentation

Quand `08_scripts_shell.md` dit :

> **Extrait du Makefile, lignes 21-26 :**
> ```make
> .PHONY: help
> help:  ## Affiche cette aide
> ...
> ```

→ Ouvrez `code_extraits/Makefile` dans votre éditeur, allez à la ligne 21,
   et vérifiez que ce que vous lisez correspond bien.

### Quand vous écrivez votre propre agent

Le pattern le plus rapide :

```bash
cp code_extraits/src/faas/agents/fraude.py mon_agent.py
# Puis modifier role/goal/backstory/tools pour votre cas
```

### Quand vous écrivez votre propre script utilitaire

```bash
cp code_extraits/scripts/seed_demo.py scripts/mon_script.py
# Pattern idempotent + sys.exit(main()) déjà en place
```

---

## ⚠️ Important

**Ces fichiers ne sont PAS exécutables tels quels** depuis le pack stagiaire :
- Ils dépendent de `src/faas/...` qui n'existe que dans le repo cloné
- Ils ont besoin du venv et des dépendances (FastAPI, CrewAI, SQLAlchemy…)

**Pour les exécuter** : copier le repo `faas_capital/`, et ces fichiers
y sont déjà présents au bon endroit. Suivez `formation_stagiaires/02_guide_lancement.md`.

---

*Snapshot du repo · 2026-04-28 · à des fins de lecture pédagogique uniquement*
