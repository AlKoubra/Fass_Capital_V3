# Programme de la journée — Formation FaaS Capital

> 1 jour · ~6 h utiles · alternance présentation / exploration / pratique.
>
> **Vous débutez en agents IA ?** Lisez **`06_tutoriel_pas_a_pas.md`** AVANT
> ou **EN PARALLÈLE** de ce programme. Il déroule chaque concept (qu'est-ce
> qu'un agent ? un intent ? un bolt ?) avec inputs/outputs explicites et
> commandes prêtes à copier.

| Bloc du programme | Tutoriel correspondant |
|-------------------|------------------------|
| 09h00 – 10h30 (matin 1) | Tutoriel **Phases 1, 2** |
| 10h45 – 12h30 (matin 2) | Tutoriel **Phase 3** |
| 14h00 – 15h30 (après-midi 1) | Tutoriel **Phases 3, 4** |
| 15h45 – 17h30 (atelier) | Tutoriel **Phase 5** |

---

## 09h00 – 10h30 — Le projet & la méthode (1h30)

**Objectif :** comprendre ce qu'est FaaS Capital, et comment AI-DLC structure la production.

### Ex 1 — Lancer la stack (15 min)

Suivre `02_guide_lancement.md` jusqu'à l'étape 5 incluse.
Cible : `curl localhost:8000/health` retourne `{"status":"ok"}`.

### Ex 2 — Connexion aux 3 portails (15 min)

```bash
open http://localhost:8000/
```
Se connecter successivement avec les 3 comptes démo (admin, partenaire, client).
Observer ce que chaque rôle peut voir et faire.

| Question à répondre par écrit |
|------------------------------|
| 1. Quelle URL atterrit-on après login admin ? Et client ? |
| 2. Que voit l'admin que le client ne voit pas ? |
| 3. Combien de tickets sont visibles initialement ? Pourquoi ? |

### Ex 3 — Lire un intent et un ADR (20 min)

```bash
cat making_of/bolts/00_squelette/intent.md
cat making_of/decisions/ADR-DEV-005_bolts_sequence.md
cat making_of/decisions/ADR-DEV-007_choix_htmx_vs_react.md
```

| Question | Réponse attendue |
|----------|------------------|
| Quel format suit un ADR ? | Contexte / Décision / Conséquences / Statut / Date |
| Pourquoi 24 bolts plutôt que 1 gros sprint ? | Préserve la fenêtre de contexte LLM, ≤ 200 LOC, commit signable |
| Pourquoi HTMX et pas React ? | -60% LOC, RGAA natif, pas de pipeline npm |

### Ex 4 — Lancer les tests (15 min)

```bash
docker compose exec api pytest tests/ -v --tb=short 2>&1 | tail -30
```

Identifier :
- Combien de tests passent ?
- Combien sont marqués `skip` et pourquoi (cf. tests/integration/test_*_e2e.py) ?
- Quels modules ont la couverture la plus faible ?

### Ex 5 — Discussion (25 min)

Tour de table guidé par le formateur :
- Quel élément AI-DLC vous semble le plus contre-intuitif ?
- Dans votre quotidien, quel agent serait le plus utile (Architecte, Codeur, Reviewer, Scribe…) ?
- Quel garde-fou (gate) gagneriez-vous à introduire dès demain ?

---

## 10h45 – 12h30 — La stack en profondeur (1h45)

**Objectif :** comprendre le rôle de chaque composant et pouvoir le justifier.

### Ex 6 — Cartographier la stack (30 min, en binôme)

Sur une page blanche, dessiner le diagramme suivant à la main :

```
[Browser] → [Frontend HTMX] → [API FastAPI] → ... → [LLM] / [Qdrant] / [Postgres]
```

Annoter chaque flèche avec :
- Le format échangé (HTML, JSON, SQL, vector query…)
- La validation qui s'applique (Pydantic schema, ValidationGate, JWT…)

Comparer avec la slide 8 de la présentation.

### Ex 7 — Visiter chaque couche dans le code (40 min)

Pour chaque couche, lire **un fichier représentatif** et identifier 1 point notable :

| Couche | Fichier à lire | À identifier |
|--------|----------------|--------------|
| Présentation | `src/faas/frontend/templates/admin/clients_list.html` | Comment HTMX charge la liste sans recharger la page |
| API | `src/faas/api/routes/admin.py` | Comment `require_role()` est utilisé |
| Domaine | `src/faas/api/routes/clients.py` (route `pre_enregistrement`) | Validation métier vs validation Pydantic |
| Persistance | `src/faas/domain/models/audit.py` | Le hash chaîné append-only |
| IA & agents | `src/faas/agents/fraude.py` | Comment l'LLM est sélectionné (cloud vs local) |
| RAG | `src/faas/agents/tools/rag_tool.py` | Le filtre par collection et le seuil de similarité |
| Sécurité | `src/faas/api/middleware.py` | Le sliding-window rate-limit |

### Ex 8 — Tester un endpoint authentifié (35 min)

```bash
TOKEN=$(curl -sS -X POST http://localhost:8000/api/v1/auth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "username=admin@faas.local" \
  --data-urlencode "password=admin1234" \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

# Décoder le payload JWT (debug)
echo "$TOKEN" | cut -d'.' -f2 | base64 -d 2>/dev/null | python3 -m json.tool

# Lister clients/tickets
curl -sS http://localhost:8000/api/v1/admin/clients -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
curl -sS http://localhost:8000/api/v1/admin/tickets -H "Authorization: Bearer $TOKEN" | python3 -m json.tool

# Sans token : doit retourner 401
curl -sS http://localhost:8000/api/v1/admin/clients -w "\n%{http_code}\n"
```

| Question | Réponse attendue |
|----------|------------------|
| Que contient le payload JWT ? | sub (user_id), role, tenant_id, exp, iat |
| Que se passe-t-il sans token ? | HTTP 401 + message d'erreur RFC 7807 |
| Que se passe-t-il avec un rôle insuffisant (token client sur /admin) ? | HTTP 403 |

---

## 14h00 – 15h30 — Agents & RAG en pratique (1h30)

**Objectif :** comprendre comment les 2 agents IA produisent une `PreDecision` traçable.

### Ex 9 — Lire le code des agents applicatifs (25 min)

```bash
cat src/faas/agents/fraude.py
cat src/faas/agents/analyste.py
cat src/faas/agents/pipeline.py
cat src/faas/agents/schemas.py
```

| Question | Réponse attendue |
|----------|------------------|
| Quel modèle LLM est utilisé par défaut ? | `LLM_MODEL_APP_AGENTS` env var (Qwen ou Sonnet) |
| Que fait le ValidationGate si l'output est invalide ? | Fallback `verdict=TRANSFERE_ANALYSTE` |
| Comment le court-circuit Fraude→Analyste fonctionne ? | Si AvisFraude.decision == "BLOQUE", on n'appelle pas l'Analyste |

### Ex 10 — Explorer Qdrant (20 min)

```bash
# Lister les collections
curl -sS http://localhost:6333/collections | python3 -m json.tool

# Détails d'une collection
curl -sS http://localhost:6333/collections/seuils_risques | python3 -m json.tool

# Voir un point (chunk) au hasard
curl -sS http://localhost:6333/collections/seuils_risques/points/scroll \
  -H "Content-Type: application/json" \
  -d '{"limit":1, "with_payload":true}' | python3 -m json.tool
```

### Ex 11 — Réindexer le corpus (15 min)

Modifier un fichier corpus :
```bash
echo "
### Nouvelle règle (test formation)

Ce chunk est ajouté pour valider la réindexation idempotente.
" >> corpus_faas/seuils_risques.md
```

Réindexer :
```bash
docker compose exec api python -m scripts.indexer_corpus
```

Vérifier que le nouveau chunk est bien indexé :
```bash
curl -sS http://localhost:6333/collections/seuils_risques | python3 -c "
import sys,json
d = json.load(sys.stdin)
print('Points indexés :', d['result']['points_count'])
"
```

### Ex 12 — Soumettre un ticket et voir l'analyse (30 min)

Via l'UI `/client/dashboard` après login client, soumettre un ticket de démo
et observer côté admin la pré-décision agent IA et les chunks RAG cités.

---

## 15h45 – 17h30 — Atelier : produire un mini-bolt (1h45)

**Objectif :** vivre le cycle TDD inversé en jouant les 6 rôles, à la main.

### Ex 13 — Choisir un mini-bolt (10 min, en binôme)

Choisir parmi :
- **A.** Ajouter un endpoint `GET /api/v1/admin/stats` qui retourne `{clients_total, tickets_en_attente, tickets_acceptes}`
- **B.** Ajouter un champ `secteur_activite` au modèle Client + migration Alembic + validation Pydantic
- **C.** Ajouter un nouvel outil `TauxDeChangeOATool` à l'Agent Analyste (cf. exemple existants)

### Ex 14 — Architecte (15 min)

Créer `making_of/bolts/XX_votre_bolt/intent.md` puis `plan.json` :
- `files_to_create` / `files_to_modify` / `files_to_protect`
- `pydantic_schemas` (s'il y en a)
- `db_migrations` (s'il y en a)
- `risks`, `estimated_loc <= 200`, `rationale`

### Ex 15 — Spec-Writer (20 min)

Écrire 3 tests rouges dans `tests/unit/test_<bolt>.py`. Vérifier :
```bash
docker compose exec api pytest tests/unit/test_<bolt>.py -v
# Attendu : 3 FAILED (ou ERROR) — c'est normal, le code n'existe pas encore
```

### Ex 16 — Codeur (30 min)

Implémenter le minimum pour faire passer les 3 tests.

```bash
docker compose exec api pytest tests/unit/test_<bolt>.py -v
# Objectif : 3 PASSED
```

### Ex 17 — Testeur + Reviewer (15 min)

```bash
docker compose exec api ruff check src/ tests/
docker compose exec api mypy src/ --strict
docker compose exec api bandit -r src/ -ll
```

Tout doit être à 0 erreur. Sinon : corriger sans court-circuiter.

### Ex 18 — Scribe + restitution (15 min)

Créer `making_of/bolts/XX/notes.md` :
- Ce qui a bien fonctionné
- Ce qui a été difficile
- Une décision structurante prise pendant le bolt (à éventuellement remonter en ADR)

Restitution debout (5 min par binôme) : présenter votre bolt et un point d'apprentissage.

---

## Annexe — Critères d'évaluation

Chaque mini-bolt est noté sur 3 dimensions AI-DLC :

| Dimension | Critère | Points |
|-----------|---------|--------|
| **Fonctionnel** | Le code fait ce que l'intent décrit | 0–10 |
| **Cadre** | ruff 0, mypy 0, bandit 0 HIGH, tests verts | 0–10 |
| **Process** | TDD inversé respecté, making_of/ complet, commits propres | 0–10 |

≥ 24/30 → Excellent · ≥ 18/30 → Bon · < 18/30 → À consolider.

---

*Référence complète : `making_of/audit/audit_3d_complet.md`.*
