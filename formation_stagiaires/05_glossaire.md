# Glossaire — IA-SDLC & FaaS Capital

---

## Termes de la méthode AI-SDLC

### Bolt
Unité de travail atomique de la méthode AI-DLC. Un bolt = ~50 minutes de production,
≤ 200 lignes de code générées, une fenêtre de contexte LLM. Chaque bolt produit
un commit signé tagué `bolt-NN-done` et une entrée dans `making_of/bolts/`.

### TDD inversé (Test-Driven Development inversé)
Le Spec-Writer écrit les **tests d'acceptation rouges AVANT que le Codeur n'écrive
le code**. Cela garantit que les tests reflètent l'intent et non l'implémentation.
*Piège à éviter :* faire écrire tests ET code dans le même appel LLM — l'IA
s'arrange pour que les tests passent en hardcodant les réponses.

### ValidationGate
Composant de validation Pydantic placé entre deux agents. L'output de l'agent amont
est validé avant d'être transmis à l'agent aval. Si la validation échoue, l'agent
amont est relancé (max 2-3 itérations). Aucun output non validé ne circule.

### ADR (Architecture Decision Record)
Document concis qui enregistre une décision architecturale significative.
Format : Contexte / Décision / Conséquences / Statut / Date.
Dans FaaS Capital : `making_of/decisions/ADR-DEV-NNN_<slug>.md`.

### Making of
Trace de fabrication du projet : append-only, versionné avec le code, auditable.
Contient les ADR, les bolts, les prompts agents, le benchmark AI-DLC.
*Analogie :* le carnet de laboratoire d'un chercheur — on ne réécrit pas l'histoire.

### Mode A (CrewAI réel)
Les 6 agents du crew dev sont exécutés automatiquement via CrewAI, avec le LLM
configuré (Sonnet ou Qwen). Le coût est ~$0.20 par bolt avec Sonnet.

### Mode B (simulé)
L'opérateur joue manuellement les 6 rôles, en respectant la séquence et en
produisant les artefacts dans `making_of/bolts/NN/`. Recommandé pour apprendre.

### AI-DLC Score
Score sur 100 évaluant la qualité de production IA selon 3 dimensions :
Fonctionnel (30%), Cadre (30%), Process (40%). ≥80 = EXCELLENT, ≥60 = BON.

---

## Termes techniques

### CrewAI
Framework Python pour orchestrer des agents LLM. Modes : `Process.sequential`
(les agents se passent le relais dans l'ordre) ou `Process.hierarchical`
(un agent manager délègue aux autres).

### LiteLLM
Proxy unifié qui expose une interface OpenAI-compatible pour n'importe quel LLM
(Anthropic, Ollama, OpenAI, Mistral...). Permet de basculer de Sonnet à Qwen
sans modifier le code applicatif.

### Qdrant
Base de données vectorielle open source. Stocke des embeddings (vecteurs de nombres
flottants) et permet de trouver les vecteurs les plus proches d'une requête.
Utilisé ici pour le RAG : `k=5` chunks les plus pertinents par requête.

### RAG (Retrieval-Augmented Generation)
Technique qui enrichit le prompt d'un LLM avec des documents pertinents récupérés
dynamiquement. Dans FaaS Capital : `RagTool` interroge Qdrant → récupère des chunks
du corpus réglementaire → les injecte dans le contexte de l'agent.

### fastembed
Bibliothèque d'embeddings CPU-optimisée. Modèle BAAI/bge-small-en-v1.5 (24 Mo)
utilisé pour vectoriser les chunks du corpus et les requêtes RAG.

### Chunk
Fragment de document découpé pour indexation RAG. Dans FaaS Capital :
découpé par sous-section `###`. Chaque chunk porte des métadonnées :
`source`, `section`, `chunk_id` (stable), `version_hash`.

### Pydantic v2
Bibliothèque Python de validation de données via les annotations de type.
`model_validator`, `field_validator`, `model_config` sont les conventions v2.
*Interdit :* `class Config`, `@validator` (syntaxe v1 legacy).

### mypy --strict
Mode de vérification de types le plus strict de mypy. Interdit les `Any` implicites,
exige des annotations sur toutes les fonctions. 0 erreur mypy = prérequis absolu.

### ruff
Linter et formateur Python ultra-rapide (Rust). Remplace flake8 + isort + black.
Catégories actives dans FaaS Capital : E, F, W, I, N, SIM, B, UP, etc.

### bandit
Analyseur de sécurité Python statique (SAST). Détecte les vulnérabilités OWASP :
injection SQL, exécution de commandes, secrets hardcodés, etc.

### JWT (JSON Web Token)
Format de token d'authentification. FaaS Capital utilise HS256 (HMAC-SHA256)
avec une clé secrète 32 caractères minimum. Payload : `sub` (user_id), `role`, `tenant_id`.

### HTMX
Bibliothèque JavaScript légère (~14 Ko) qui ajoute des attributs HTML (`hx-get`,
`hx-post`, `hx-swap`) pour faire des requêtes AJAX déclarativement, sans écrire de JS.

### Jinja2
Moteur de templates Python. Utilisé pour le rendu HTML côté serveur (SSR).
Les templates FaaS Capital sont dans `src/faas/frontend/templates/`.

---

## Termes métier FaaS Capital

### Affacturage (factoring)
Cession de créances commerciales (factures) à un tiers financier en échange
d'un paiement immédiat (moins une commission).

### UEMOA
Union Économique et Monétaire Ouest-Africaine. Regroupe 8 pays d'Afrique de l'Ouest
partageant le franc CFA (FCFA) : Bénin, Burkina Faso, Côte d'Ivoire, Guinée-Bissau,
Mali, Niger, Sénégal, Togo.

### BCEAO
Banque Centrale des États de l'Afrique de l'Ouest. Régulateur monétaire de l'UEMOA.
Impose des exigences strictes de traçabilité pour les décisions financières automatisées.

### Ticket
Dossier d'affacturage soumis par un client. Contient les factures, les informations
du débiteur, le montant demandé. Passe par l'analyse IA avant décision partenaire.

### Convention
Contrat cadre entre FaaS Capital et un partenaire financier. Définit les seuils
de financement, les conditions, la limite d'encours.

### Encours
Montant total des créances actuellement avancées à un client et non encore remboursées.
Calculé par `EncoursTool` pour l'agent Analyste.

### AvisFraude
Output typé de l'Agent Fraude. Contient : `decision` (OK / SUSPECT / BLOQUE),
`score_fraude` (0-100), `chunks_cites` (références RAG), `explication`.

### AvisAnalyse
Output typé de l'Agent Analyste. Contient : `recommandation` (FINANCER /
REFUSER / TRANSFERE_ANALYSTE), `score_risque`, `chunks_cites`, `explication`.

### PreDecision
Synthèse finale calculée par `ValidationGate` à partir de `AvisFraude` + `AvisAnalyse`.
Transmise au partenaire financier pour décision finale.

### KYC (Know Your Customer)
Processus de vérification d'identité du client. Dans FaaS Capital : validation
du RCCM (registre du commerce), de l'ancienneté, des documents fournis.

### RCCM
Registre du Commerce et du Crédit Mobilier. Équivalent UEMOA du registre
du commerce français. Identifiant unique d'une entreprise dans la zone UEMOA.

---

*Ce glossaire est extrait de `making_of/dev_crew/garde_fous.md`,
`making_of/stack/decisions_techniques.md` et `corpus_faas/`.*
