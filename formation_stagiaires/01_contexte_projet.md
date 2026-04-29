# FaaS Capital — Contexte du projet

## 1. Le problème métier

En Afrique de l'Ouest (zone UEMOA), les petites et moyennes entreprises
(PME) font face à un problème critique : elles livrent des biens ou des
services mais attendent **60 à 90 jours** avant d'être payées par leurs
clients (grandes entreprises, administrations).

Ce décalage de trésorerie étouffe les PME, les empêche d'investir,
de payer leurs employés, d'acheter des matières premières.

## 2. La solution : l'affacturage

L'**affacturage** (factoring) est un mécanisme financier qui permet à une PME
de céder ses créances (factures) à un partenaire financier, qui avance
immédiatement **80 à 90 %** du montant — contre une commission.

```
PME                FaaS Capital            Partenaire financier
 │                      │                         │
 │─── soumet facture ──▶│                         │
 │                      │─── analyse IA ─────────▶│
 │                      │◀── décision ────────────│
 │◀── 80-90 % avancés ──│                         │
```

## 3. FaaS Capital — la plateforme

FaaS Capital **digitalise et automatise** ce processus via :

- Un **portail client** : pré-enregistrement, soumission de factures
- Des **agents IA** : analyse fraude + solvabilité (automatique, tracé)
- Un **portail partenaire** : consultation des dossiers + décision finale
- Un **back-office admin** : validation des clients, audit complet

La particularité : chaque décision IA est **traçable et citeable** jusqu'au
chunk de corpus réglementaire qui l'a fondée. C'est une exigence BCEAO.

## 4. Pourquoi ce projet pour la formation ?

FaaS Capital est un **fil rouge réel** : pas un toy project. Il possède :

- Un **domaine métier concret** (affacturage, UEMOA, BCEAO)
- Une **stack technique représentative** (FastAPI, PostgreSQL, Qdrant, CrewAI)
- Une **contrainte de qualité industrielle** (mypy strict, 118 tests, bandit)
- Une **architecture agents** à deux niveaux :
  - **Crew dev** : 6 agents qui *produisent le code* (Architecte, Spec-Writer, Codeur, Testeur, Reviewer, Scribe)
  - **Agents applicatifs** : 2 agents qui *analysent les dossiers* en production (Agent Fraude, Agent Analyste)

## 5. Ce que vous allez observer et reproduire

Sur la journée, 4 blocs de ~1h30 :

| Bloc | Contenu |
|------|---------|
| **Matin 1** | Le projet · l'architecture · la méthode AI-DLC · les 6 agents · les 24 bolts |
| **Matin 2** | Stack approfondie : API · Persistance · IA · RAG · Frontend · Sécurité · Industrialisation |
| **Après-midi 1** | Agents applicatifs et RAG en pratique : code, Qdrant, indexation, ValidationGate |
| **Après-midi 2** | Atelier : produire un mini-bolt en jouant les 6 rôles à la main |

## 6. L'architecture en chiffres

| Indicateur | Valeur |
|-----------|--------|
| Lignes de code `src/` | ~4 200 LOC |
| Tests | 118 (unit + intégration) |
| Migrations Alembic | 4 |
| Collections Qdrant | 5 |
| Chunks RAG | 47 |
| Bolts planifiés | 24 |
| Agents du crew dev | 6 |
| Agents applicatifs | 2 |
| ADR de décision | 8 |
| Portails UI | 3 |

## 7. Liens vers les fichiers clés

```
faas_capital/
├── src/faas/                    Code applicatif
│   ├── api/                     FastAPI routes + middleware
│   ├── agents/                  Agent Fraude + Analyste (CrewAI)
│   ├── domain/                  Modèles + services métier
│   ├── frontend/                Templates Jinja2 + HTMX
│   └── infra/                   Qdrant, mailing, observabilité
├── corpus_faas/                 5 fichiers réglementaires (indexés RAG)
├── making_of/                   Trace de production (ADR, bolts, crew dev)
│   ├── decisions/ADR-DEV-*.md   8 décisions architecturales
│   ├── dev_crew/                Code + prompts des 6 agents
│   └── audit/audit_3d_complet.md  Score AI-DLC final
├── tests/                       118 tests
└── docker-compose.yml           Stack complète
```

Pour démarrer : `formation_stagiaires/02_guide_lancement.md`
