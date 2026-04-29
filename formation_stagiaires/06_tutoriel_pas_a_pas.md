# Tutoriel pas à pas — Du zéro au mini-bolt

> **À qui s'adresse ce tutoriel ?**
> À vous si vous n'avez **jamais** écrit d'agent IA, jamais utilisé CrewAI, jamais
> fait de TDD inversé. Suivez les étapes **dans l'ordre**, sans rien sauter.
> Chaque étape vous dit : (a) ce que vous tapez, (b) ce que vous devez voir,
> (c) à quoi ça sert.

---

## 🗺  Plan du tutoriel

| Phase | Durée | Ce que vous saurez faire à la fin |
|-------|-------|-----------------------------------|
| **1. Comprendre** | 15 min | Expliquer ce qu'est un agent, un intent, un bolt |
| **2. Installer & lancer** | 10 min | Avoir la stack qui tourne, CrewAI accessible |
| **3. Observer un agent existant** | 20 min | Lire le code d'un agent et identifier ses I/O |
| **4. Voir le pipeline tourner** | 15 min | Soumettre un ticket et lire la trace IA |
| **5. Écrire votre mini-bolt** | 1h30 | Produire un bolt complet en jouant les 6 rôles |

---

# PHASE 1 — Comprendre (15 min)

## 1.1 — Qu'est-ce qu'un agent IA ?

Un **agent IA** est une combinaison de **3 ingrédients** :

```
┌─────────────────────────────────────────────┐
│              UN AGENT IA                    │
│                                             │
│   1.  Un LLM        (Sonnet, Qwen…)         │
│   2.  Un prompt     ("tu es un détective…") │
│   3.  Des tools     (RAG, calculatrice…)    │
│                                             │
└─────────────────────────────────────────────┘
       ↑                         ↓
    INPUT                     OUTPUT
   (Pydantic)                (Pydantic)
```

**Exemple concret** dans FaaS Capital :

```python
from crewai import Agent, Task

agent_fraude = Agent(
    role="Détective anti-fraude FaaS",
    goal="Détecter si un ticket d'affacturage est suspect",
    backstory="Tu es analyste anti-fraude expérimenté en zone UEMOA",
    tools=[rag_tool],          # peut chercher dans le corpus FaaS
    llm=qwen_llm,              # le modèle qui réfléchit
)

task = Task(
    description="Analyse ce ticket : {ticket}",
    agent=agent_fraude,
    output_pydantic=AvisFraude,  # ← l'agent NE PEUT PAS retourner autre chose
)
```

> **Pourquoi `output_pydantic` ?**
> Sans contrainte, le LLM retourne du texte libre. Avec `output_pydantic`,
> il est **forcé** de retourner un objet structuré que votre code peut
> consommer sans risque. Si le LLM dérape, CrewAI rejette et redemande.

## 1.2 — Qu'est-ce qu'un intent ?

Un **intent** est un fichier Markdown qui décrit **CE QUE l'on veut faire**,
**AVANT** d'écrire la moindre ligne de code.

C'est l'équivalent du "ticket Jira" mais pensé pour un LLM : précis, sans
ambiguïté, avec des critères d'acceptation testables.

**Exemple minimal** :

```markdown
# Intent — bolt 24 — Stats admin

Ajouter un endpoint GET /api/v1/admin/stats qui retourne :
- nb_clients_total          (entier)
- nb_tickets_en_attente     (entier)
- nb_tickets_acceptes       (entier)

Critères d'acceptation :
- 3 tests verts (pytest)
- ruff 0 erreur, mypy 0 erreur
- Authentifié admin uniquement (rôle "administrateur")
- LOC ≤ 80
```

## 1.3 — Qu'est-ce qu'un bolt ?

Un **bolt** est un cycle de production complet de ~50 minutes, ≤ 200 lignes
de code, qui tient dans **une fenêtre de contexte LLM**.

Le bolt traverse **6 étapes** dans cet ordre strict, jamais court-circuité :

```
intent.md ──▶ Architecte  ──▶ plan.json
                                    │
                                    ▼
                               Spec-Writer ──▶ tests/*.py (ROUGES)
                                                    │
                                                    ▼
                                                 Codeur ──▶ src/*.py
                                                              │
                                                              ▼
                                                          Testeur ──▶ test_report.json (VERTS)
                                                                          │
                                                                          ▼
                                                                       Reviewer ──▶ review.md (approved)
                                                                                       │
                                                                                       ▼
                                                                                    Scribe ──▶ notes.md + commit
```

## 1.4 — Inputs et outputs de chacun des 6 agents

C'est **la table la plus importante du tutoriel.** Imprimez-la, gardez-la sous les yeux.

> 👉 **Si vous voulez voir le CODE PYTHON exact** qui paramètre les agents
> et les chaîne, lisez en parallèle `07_consignes_aux_agents.md`. Il
> décortique `fraude.py` et `pipeline.py` ligne par ligne avec annotations.

| # | Agent | INPUT (lit) | OUTPUT (écrit) | Format de l'output |
|---|-------|-------------|-----------------|---------------------|
| 1 | **Architecte** | `intent.md`, ADR, spec | `plan.json` | JSON validé Pydantic |
| 2 | **Spec-Writer** | `plan.json` | `tests/test_<bolt>.py` | Code Python pytest, **rouge** |
| 3 | **Codeur** | `plan.json` + `tests/` | `src/faas/.../mon_code.py` | Code Python qui rend les tests **verts** |
| 4 | **Testeur** | code + tests | `test_report.json` | JSON avec verdict ruff/mypy/bandit/pytest |
| 5 | **Reviewer** | tout l'output | `review.md` | Markdown avec verdict `approved` ou `changes_requested` |
| 6 | **Scribe** | tout l'output | `notes.md` + maj `bolts/README.md` | Markdown |

> **Règle absolue** : un agent **ne lit JAMAIS** ce qui est en aval de lui dans la chaîne.
> Le Codeur ne lit pas `tests/` AVANT que le Spec-Writer les ait écrits.
> C'est ce qui garantit le TDD inversé (tests **avant** code).

---

# PHASE 2 — Installer & lancer (10 min)

## 2.1 — Vérifier que la stack tourne

```bash
docker compose ps
```

**Ce que vous devez voir :**

```
NAME                       STATUS
faas_capital-api-1         Up (healthy)
faas_capital-postgres-1    Up (healthy)
faas_capital-qdrant-1      Up
```

**Si l'un manque ou n'est pas `Up` :**

```bash
cd faas_capital                       # aller dans le repo
cp .env.example .env                  # créer la config
docker compose up -d postgres qdrant api
docker compose logs -f api            # suivre le démarrage
```

Attendre environ 45 secondes — vous devez voir `Application startup complete`.

## 2.2 — Vérifier que CrewAI est installé

```bash
docker compose exec api python -c "import crewai; print('CrewAI version:', crewai.__version__)"
```

**Ce que vous devez voir :**

```
CrewAI version: 0.86.0
```

> **Et si je veux installer CrewAI sur ma machine locale ?**
> Vous n'avez PAS besoin de l'installer pour ce tutoriel — tout passe par
> Docker. Mais si vous voulez expérimenter localement :
> ```bash
> uv venv .venv && source .venv/bin/activate
> uv pip install -e ".[dev]"
> # tout est dans pyproject.toml : crewai==0.86.0, fastapi, pytest, ruff, mypy…
> ```

## 2.3 — Test final : tout répond

```bash
curl -sS http://localhost:8000/health
```

**Output attendu :**

```json
{"status":"ok","version":"0.1.0","env":"development"}
```

Si vous voyez ça, **vous êtes prêt**. Passez à la phase 3.

---

# PHASE 3 — Observer un agent existant (20 min)

L'agent Fraude est l'agent applicatif (= l'agent qui tourne en production)
le plus simple. Nous allons le lire ligne par ligne.

## 3.1 — Ouvrir le code

```bash
# Dans VS Code ou votre éditeur
code src/faas/agents/fraude.py
```

Ou en terminal :

```bash
cat src/faas/agents/fraude.py
```

## 3.2 — Identifier le LLM utilisé

Cherchez la fonction `_build_fraude_llm()`. Elle ressemble à :

```python
def _build_fraude_llm() -> LLM:
    settings = get_settings()
    if settings.llm_model_app_agents.startswith("claude"):
        return LLM(model=settings.llm_model_app_agents,
                   api_key=settings.anthropic_api_key)
    return LLM(model=settings.llm_model_app_agents,
               base_url=settings.ollama_url)
```

**À retenir :**
- Si la variable d'env `LLM_MODEL_APP_AGENTS=claude-...` → cloud Anthropic
- Si elle vaut `ollama/qwen2.5-coder:7b` → local via Ollama
- Le code est **identique** dans les 2 cas grâce à LiteLLM

## 3.3 — Identifier les INPUTS de l'agent

Cherchez la fonction `run_fraude_agent(...)` dans le même fichier.
Ses paramètres sont les inputs :

```python
def run_fraude_agent(
    ticket: TicketSnapshot,           # ← le ticket à analyser
    facture: FactureSnapshot,         # ← la facture cédée
    convention: ConventionSnapshot,   # ← le contrat partenaire
    historique: HistoriqueSnapshot,   # ← les tickets passés du client
) -> AvisFraude: ...
```

**Schéma INPUT** :

```
┌─ run_fraude_agent ─────────────────────┐
│                                        │
│  Ticket    : id, montant, devise…      │
│  Facture   : numéro, débiteur…         │
│  Convention: limites du partenaire     │
│  Historique: tickets passés du client  │
│                                        │
└────────────────────────────────────────┘
        │
        ▼
   [Agent Fraude]
        │
        ▼
   AvisFraude (output)
```

## 3.4 — Identifier l'OUTPUT

Ouvrez `src/faas/agents/schemas.py` et cherchez `class AvisFraude` :

```python
class AvisFraude(BaseModel):
    decision: Literal["OK", "SUSPECT", "BLOQUE"]
    score_fraude: float = Field(ge=0.0, le=1.0)
    motifs: list[str]
    chunks_cites: list[str]
    explication: str
```

**Schéma OUTPUT** :

```
AvisFraude
├─ decision    : "OK" | "SUSPECT" | "BLOQUE"
├─ score_fraude: 0.0 → 1.0
├─ motifs      : ["raison 1", "raison 2"]
├─ chunks_cites: ["doctrine_fraude#regle-1", …]
└─ explication : "Texte libre justifiant la décision"
```

> **Pourquoi `chunks_cites` ?**
> Exigence BCEAO : on doit pouvoir prouver **quel chunk** du corpus a
> fondé la décision. Si l'agent ne cite pas, le ValidationGate le rejette.

## 3.5 — Voir l'agent tourner pour de vrai (optionnel)

Si vous avez Anthropic configuré OU Ollama qui tourne avec Qwen :

```bash
docker compose exec api python -c "
from src.faas.agents.fraude import run_fraude_agent
from src.faas.agents.schemas import TicketSnapshot, FactureSnapshot, ConventionSnapshot, HistoriqueSnapshot
from decimal import Decimal
from uuid import uuid4

avis = run_fraude_agent(
    ticket=TicketSnapshot(id=uuid4(), client_id=uuid4(), montant_demande=Decimal('500000')),
    facture=FactureSnapshot(numero_facture='F-001', montant=Decimal('600000'), debiteur='Sonatel'),
    convention=ConventionSnapshot(partenaire='BSO', limite_encours=Decimal('10000000')),
    historique=HistoriqueSnapshot(nb_tickets_acceptes=5, nb_tickets_refuses=0),
)
print(avis.model_dump_json(indent=2))
"
```

Compter ~30 secondes (cloud) ou ~3 minutes (Qwen local). Vous obtiendrez
un JSON `AvisFraude` rempli par le LLM.

---

# PHASE 4 — Voir le pipeline tourner (15 min)

## 4.1 — Se connecter en client

1. Ouvrir [http://localhost:8000/](http://localhost:8000/)
2. Cliquer sur "Comptes de démo" pour voir les credentials
3. Saisir : `client@faas.local` / `client1234`
4. → vous arrivez sur `/client/dashboard`

## 4.2 — Soumettre un ticket de test

1. Cliquer sur "Nouveau ticket"
2. Remplir le formulaire (montants au hasard)
3. Soumettre

**Ce qui se passe en coulisses** (le pipeline) :

```
[Vous]
   │  POST /api/v1/tickets
   ▼
[FastAPI route]
   │  validate Pydantic
   ▼
[run_predecision_pipeline()]
   │
   ├──▶ Agent Fraude    (~30s)
   │      │
   │      └─▶ AvisFraude
   │
   ├──▶ Agent Analyste  (~30s)         (sauf si AvisFraude.decision == "BLOQUE")
   │      │
   │      └─▶ AvisAnalyse
   │
   └──▶ ValidationGate
          │
          └─▶ PreDecision (verdict final)
```

## 4.3 — Lire la trace dans les logs

```bash
docker compose logs api --tail=50 | grep -E "fraude|analyste|predecision"
```

Vous devez voir des lignes comme :

```
[agent_fraude] start ticket=abc...
[agent_fraude] end decision=OK score=0.15
[agent_analyste] start
[agent_analyste] end recommandation=FINANCER
[predecision] verdict=ACCEPTE_SOUS_RESERVE
```

## 4.4 — Bascule en partenaire pour voir le résultat

1. Se déconnecter (lien "Déconnexion")
2. Login : `partenaire@faas.local` / `partenaire1234`
3. → dashboard partenaire avec le ticket en attente
4. Cliquer dessus → voir la PreDecision et les **chunks RAG cités**

---

# PHASE 5 — Écrire votre mini-bolt (1h30)

C'est l'atelier. Vous allez **jouer les 6 rôles** vous-même.

## 5.1 — Choisir un sujet

| Sujet | Difficulté | Durée estimée |
|-------|------------|---------------|
| **A.** Endpoint `GET /api/v1/admin/stats` retournant 3 compteurs | ⭐ Facile | 1h |
| **B.** Champ `secteur_activite` sur le modèle Client + migration | ⭐⭐ Moyen | 1h15 |
| **C.** Nouvel outil agent `TauxDeChangeOATool` (FCFA/EUR mocké) | ⭐⭐⭐ Difficile | 1h30 |

> Nous allons dérouler le **sujet A** comme exemple. Si vous prenez B ou C,
> les étapes sont identiques, seul le contenu change.

## 5.2 — Préparer votre dossier de bolt

```bash
cp -r formation_stagiaires/starter/bolt_template making_of/bolts/24_admin_stats
ls making_of/bolts/24_admin_stats/
```

Vous devez voir :
```
README.md  intent.md  plan.json  tests_rouges.md  test_report.json  review.md  notes.md
```

## 5.3 — Étape 1 : ARCHITECTE → écrire `intent.md`

**Ce que fait l'Architecte** : décrire CE qu'on veut, sans dire COMMENT.

Ouvrir `making_of/bolts/24_admin_stats/intent.md` et remplacer son contenu par :

```markdown
# Intent — Bolt 24 — Stats admin

## 1. Contexte

Le dashboard admin doit afficher 3 compteurs synthétiques pour
permettre à l'opérateur de mesurer la charge de la journée.

## 2. Périmètre fonctionnel

- Endpoint `GET /api/v1/admin/stats`
- Retourne JSON : `{nb_clients_total, nb_tickets_en_attente, nb_tickets_acceptes}`
- Authentifié admin uniquement (rôle "administrateur")

## 3. Contraintes

- LOC ≤ 80
- Pas de nouvelle dépendance Python
- Tests unit obligatoires

## 4. Critères d'acceptation

- [ ] 3 tests verts
- [ ] ruff 0 erreur · mypy --strict 0 erreur · bandit 0 HIGH
- [ ] Endpoint répond 401 sans token, 403 avec token client, 200 avec token admin
```

## 5.4 — Étape 2 : ARCHITECTE → écrire `plan.json`

**Ce que fait l'Architecte (suite)** : cartographier le code à produire.

Remplacer le contenu de `plan.json` par :

```json
{
  "bolt_id": "24_admin_stats",
  "intent_ref": "making_of/bolts/24_admin_stats/intent.md",

  "files_to_create": [
    {
      "path": "tests/unit/test_admin_stats.py",
      "purpose": "3 tests : sans token, mauvais rôle, admin OK",
      "key_symbols": ["test_stats_sans_token_401", "test_stats_role_client_403", "test_stats_admin_ok"]
    }
  ],

  "files_to_modify": [
    {
      "path": "src/faas/api/routes/admin.py",
      "purpose": "Ajouter route GET /stats avec require_role('administrateur')",
      "key_symbols": ["admin_stats"]
    },
    {
      "path": "src/faas/api/schemas.py",
      "purpose": "Ajouter AdminStatsResponse Pydantic",
      "key_symbols": ["AdminStatsResponse"]
    }
  ],

  "files_to_protect": [
    "corpus_faas/", "making_of/decisions/", "tests/benchmark/"
  ],

  "pydantic_schemas": [
    {
      "name": "AdminStatsResponse",
      "fields": ["nb_clients_total: int", "nb_tickets_en_attente: int", "nb_tickets_acceptes: int"],
      "constraints": ["tous: ge=0"]
    }
  ],

  "db_migrations": [],
  "dependencies_added": [],
  "risks": ["Aucun risque structurel — endpoint en lecture seule, pas d'effet de bord"],
  "test_strategy": {"unit": true, "integration": false, "e2e": false},
  "estimated_loc": 50,
  "rationale": "Endpoint d'agrégation simple. require_role déjà disponible (cf. src/faas/auth/dependencies.py). Compteurs via select(func.count()) SQLAlchemy. Pas de cache nécessaire — les stats sont peu fréquemment lues."
}
```

## 5.5 — Étape 3 : SPEC-WRITER → écrire les tests rouges

**Règle d'or** : on écrit les tests **AVANT** le code. C'est non-négociable.

Créer le fichier `tests/unit/test_admin_stats.py` avec ce contenu **EXACT** :

```python
"""Tests Bolt 24 — endpoint admin stats."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from src.faas.api.main import app


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)


def test_stats_sans_token_401(client: TestClient) -> None:
    """Sans Authorization header, l'endpoint retourne 401."""
    resp = client.get("/api/v1/admin/stats")
    assert resp.status_code == 401


def test_stats_role_client_403(client: TestClient, client_jwt: str) -> None:
    """Un token client (pas admin) retourne 403."""
    resp = client.get("/api/v1/admin/stats",
                      headers={"Authorization": f"Bearer {client_jwt}"})
    assert resp.status_code == 403


def test_stats_admin_ok(client: TestClient, admin_jwt: str) -> None:
    """Un token admin retourne 200 + les 3 compteurs."""
    resp = client.get("/api/v1/admin/stats",
                      headers={"Authorization": f"Bearer {admin_jwt}"})
    assert resp.status_code == 200
    body = resp.json()
    assert "nb_clients_total" in body
    assert "nb_tickets_en_attente" in body
    assert "nb_tickets_acceptes" in body
    assert all(isinstance(body[k], int) and body[k] >= 0 for k in body)
```

> **Note** : les fixtures `admin_jwt` et `client_jwt` doivent exister dans `tests/conftest.py`.
> Si elles n'existent pas, on les ajoutera à l'étape 4. C'est volontaire :
> les tests décrivent le contrat, le code (et les fixtures) suivent.

**Vérifier que les tests sont bien ROUGES** :

```bash
docker compose exec api pytest tests/unit/test_admin_stats.py -v
```

**Output attendu** : **3 FAILED** (ou 3 ERROR). C'est NORMAL et SOUHAITÉ.
Si vous obtenez PASSED, c'est que les tests sont mal écrits.

## 5.6 — Étape 4 : CODEUR → écrire le code minimal

Maintenant, et **seulement maintenant**, on écrit le code applicatif.

### 4.a — Ajouter le schéma Pydantic

Dans `src/faas/api/schemas.py`, ajouter à la fin :

```python
class AdminStatsResponse(BaseModel):
    """Réponse de l'endpoint admin stats (Bolt 24)."""

    model_config = {"frozen": True}

    nb_clients_total: int = Field(ge=0)
    nb_tickets_en_attente: int = Field(ge=0)
    nb_tickets_acceptes: int = Field(ge=0)
```

### 4.b — Ajouter la route dans `src/faas/api/routes/admin.py`

À la fin du fichier, après les autres routes :

```python
from src.faas.api.schemas import AdminStatsResponse
from sqlalchemy import func


@router.get("/stats", response_model=AdminStatsResponse)
def admin_stats(
    session: Annotated[Session, Depends(get_session)],
    current_user: Annotated[dict[str, str], Depends(require_role("administrateur"))],
) -> AdminStatsResponse:
    """Compteurs synthétiques pour le dashboard admin (Bolt 24)."""
    # Statuts réels du domaine (cf. src/faas/api/routes/{tickets,admin,partenaire}.py) :
    #   EN_PRE_DECISION → ASSIGNE → ACCEPTE_PARTENAIRE | REFUSE_PARTENAIRE | REJETE_ADMIN
    nb_clients = session.scalar(select(func.count()).select_from(Client)) or 0
    nb_en_attente = session.scalar(
        select(func.count()).select_from(Ticket).where(
            Ticket.statut.in_(["EN_PRE_DECISION", "ASSIGNE"])
        )
    ) or 0
    nb_acceptes = session.scalar(
        select(func.count()).select_from(Ticket).where(
            Ticket.statut == "ACCEPTE_PARTENAIRE"
        )
    ) or 0
    return AdminStatsResponse(
        nb_clients_total=nb_clients,
        nb_tickets_en_attente=nb_en_attente,
        nb_tickets_acceptes=nb_acceptes,
    )
```

### 4.c — Ajouter les fixtures JWT dans `tests/conftest.py`

Si pas déjà présentes :

```python
import pytest
from src.faas.auth.tokens import create_access_token
from uuid import uuid4

@pytest.fixture
def admin_jwt() -> str:
    return create_access_token(uuid4(), "administrateur", uuid4())

@pytest.fixture
def client_jwt() -> str:
    return create_access_token(uuid4(), "client", uuid4())
```

### 4.d — Vérifier que les tests sont VERTS

```bash
docker compose exec api pytest tests/unit/test_admin_stats.py -v
```

**Output attendu** : **3 PASSED**.

## 5.7 — Étape 5 : TESTEUR → faire passer les 4 gates

```bash
docker compose exec api ruff check src/ tests/
docker compose exec api mypy src/ --strict
docker compose exec api bandit -r src/ -ll
docker compose exec api pytest tests/ -v --tb=short
```

**Sortie attendue pour chacun** :
- `ruff` : `All checks passed!`
- `mypy` : `Success: no issues found`
- `bandit` : `No issues identified.`
- `pytest` : `121 passed` (les 118 originaux + vos 3 nouveaux)

**Si une gate échoue** : on **corrige**, on ne court-circuite **jamais**.
Les erreurs de typage `mypy` sont les plus fréquentes — relisez les
annotations.

## 5.8 — Étape 6 : REVIEWER → cocher la checklist

Ouvrir `making_of/bolts/24_admin_stats/review.md`. La checklist y est déjà
prête. Cocher chaque case que vous avez vérifiée. Conclure :

```markdown
**Statut :** approved

**Métriques :**
- LOC produites : 35 (estimées 50, écart -30%)
- Itérations Codeur ↔ Testeur : 1 (du premier coup)
- Itérations Codeur ↔ Reviewer : 0
```

## 5.9 — Étape 7 : SCRIBE → notes + commit

Ouvrir `making_of/bolts/24_admin_stats/notes.md` et remplir au moins :
- Résumé en 1 paragraphe
- Ce qui a été facile
- Ce qui a été difficile
- Une phrase de conseil au prochain stagiaire

Mettre à jour `making_of/bolts/README.md` (section "Bolts post-formation") :

```markdown
| 24 | `24_admin_stats` | done | 2026-04-28 | <stagiaire> | Endpoint stats admin |
```

Commiter :

```bash
git add making_of/bolts/24_admin_stats src/faas/api/routes/admin.py \
        src/faas/api/schemas.py tests/unit/test_admin_stats.py \
        tests/conftest.py making_of/bolts/README.md
git commit -m "bolt-24-done: endpoint /api/v1/admin/stats avec 3 compteurs"
git tag bolt-24-done
```

🎉 **Bolt terminé.**

---

# Annexe — Que faire si ça plante ?

| Erreur | Cause probable | Solution |
|--------|----------------|----------|
| `ModuleNotFoundError: crewai` | venv pas activé / pas dans le container | `docker compose exec api python -c "import crewai"` |
| `pytest tests/... not found` | tests pas dans le container | `docker compose build api` (l'image récente inclut tests/) |
| `ruff: command not found` | image pas à jour | Idem rebuild |
| `403 sur /api/v1/admin/stats` | rôle JWT pas administrateur | Vérifier le payload : `echo $TOKEN | cut -d'.' -f2 | base64 -d` |
| `mypy: error: ... has type Any` | annotation manquante | Ajouter `-> SomeType` aux fonctions |
| `bandit: B608` | f-string dans une SQL query | Remplacer par paramètres SQLAlchemy |
| Le LLM met 5 min à répondre | Qwen local sur CPU lent | Normal — patience ou bascule cloud Anthropic |

---

# Récapitulatif — la séquence béotien-friendly

```
1. Lire ce tutoriel jusqu'à la fin (15 min)
2. Lancer la stack : docker compose up -d postgres qdrant api
3. Vérifier : curl localhost:8000/health
4. Lire src/faas/agents/fraude.py
5. Soumettre un ticket via /client/login
6. Choisir un mini-bolt (sujet A facile)
7. cp -r formation_stagiaires/starter/bolt_template making_of/bolts/24_<slug>
8. Remplir intent.md → plan.json → tests rouges → code → gates → review → notes
9. git commit -m "bolt-24-done: ..."
```

**Si vous bloquez plus de 10 minutes sur un point, demandez au formateur.**
La règle est : on n'avance pas en sautant une étape, on **comprend** chaque étape.
