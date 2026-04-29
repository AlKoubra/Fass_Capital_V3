# Formation IA-SDLC — FaaS Capital
## Dossier stagiaire — Lisez ce fichier en premier

Bienvenue dans la formation. Ce dossier contient tout ce qu'il vous faut
pour comprendre et lancer le projet FaaS Capital pendant la journée.

---

## Ce dossier contient

| Fichier | Contenu |
|---------|---------|
| `00_LISEZ_MOI_EN_PREMIER.md` | Ce fichier |
| `01_contexte_projet.md` | Ce qu'est FaaS Capital, pourquoi ce projet |
| `02_guide_lancement.md` | Prérequis + démarrage pas à pas |
| `03_aide_memoire_commandes.md` | Toutes les commandes utiles (cheatsheet) |
| `04_programme_de_la_journee.md` | Programme heure par heure de la journée |
| `05_glossaire.md` | Vocabulaire IA-SDLC et FaaS Capital |
| `06_tutoriel_pas_a_pas.md` | **🎯 Tutoriel pour débutant complet** — du zéro au mini-bolt |
| `07_consignes_aux_agents.md` | **🔧 Code Python expliqué** — paramétrer et chaîner les agents |
| `08_scripts_shell.md` | **⚙️ Shell expliqué** — Makefile, entrypoint Docker, pre-commit |
| `starter/` | **Pack de démarrage** : `setup_check.sh`, template de bolt, config VS Code |

La présentation de la formation est dans `../FaaS_Capital_Making_Of.pptx`.

> 👉 **À faire la veille :** lire `starter/README.md` et exécuter
> `bash starter/setup_check.sh --pull` (~10-15 min) pour pré-télécharger
> les images Docker et arriver prêt le jour J.

---

## La question centrale de la formation

> *Comment un LLM peut-il produire du code de production de qualité,
> de façon traçable, auditale, et répétable ?*

La réponse tient en 4 mots : **méthode + agents + gates + bolts**.

Vous allez observer et reproduire cette méthode sur un vrai cas métier :
l'affacturage as-a-service en UEMOA.

---

## Quel ordre de lecture ?

| Si vous êtes… | Lisez d'abord | Puis |
|---------------|---------------|------|
| **Débutant complet** (jamais touché à un agent IA) | `06_tutoriel_pas_a_pas.md` | `07_consignes_aux_agents.md` puis `08_scripts_shell.md` |
| **Développeur Python expérimenté** | `07_consignes_aux_agents.md` (le code direct) | `08_scripts_shell.md` puis exos |
| **DevOps / SRE** | `08_scripts_shell.md` (Makefile + entrypoint) | `02_guide_lancement.md` puis `07` |
| **Architecte / sponsor** | `01_contexte_projet.md` puis la PPTX | `making_of/decisions/ADR-DEV-*.md` |

---

## Ce que vous DEVEZ avoir avant la formation

- [ ] Docker Desktop installé et démarré (`docker --version` ≥ 24.0)
- [ ] `docker compose version` ≥ 2.20
- [ ] git configuré avec votre email
- [ ] Une clé Anthropic **OU** 8 Go de RAM libre pour Ollama
- [ ] 15 Go de disque libre minimum
- [ ] `make --version` disponible (macOS : `xcode-select --install`)

Si vous manquez quelque chose, référez-vous à `02_guide_lancement.md` § Résolution de problèmes.

---

## Règle d'or

**On ne contourne pas les gates.** Si `ruff`, `mypy` ou `pytest` échouent,
on corrige — on ne commente pas le code pour faire taire l'erreur.
C'est exactement ce qu'un agent IA bien configuré ferait.
