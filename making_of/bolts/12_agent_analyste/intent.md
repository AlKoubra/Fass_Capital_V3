# Intent — Bolt 12 — agent_analyste

> Append-only une fois le bolt achevé.

## 1. Contexte

Une fois que l'agent Fraude a rendu son avis, FaaS Capital doit évaluer l'éligibilité financière du ticket selon la doctrine interne (conditions d'éligibilité, barème commissions, grille encours, classification des secteurs). Ce bolt implémente l'agent CrewAI Analyste qui produit la pré-décision finale : accepté avec commission estimée, rejeté avec motif réglementaire, transfert analyste humain, ou demande d'informations complémentaires. Il applique également le court-circuit fraude : si `avis_fraude.niveau_risque == "ELEVE"`, il retourne directement `TRANSFERE_ANALYSTE` sans appeler le LLM.

## 2. Périmètre fonctionnel

Ce que le bolt **doit** produire :

- Fonction `run_analyste_agent(analyste_input: AnalysteInput) -> AvisAnalyse` — point d'entrée unique
- Court-circuit fraude ELEVE : retour immédiat `AvisAnalyse(pre_decision="TRANSFERE_ANALYSTE", ...)` sans appel LLM
- Construction d'un `LLM` CrewAI adaptatif (Ollama ou Anthropic Claude)
- `Agent` avec 6 outils : `RagTool` × 4 collections (`conditions_eligibilite`, `grille_encours`, `bareme_commissions`, `liste_secteurs`), `EncoursTool`, `ConventionTool`
- `Task` avec les règles métier encodées : secteurs interdits → REJETE, RCCM < 6 mois → REJETE, CA < 10 MFCFA → REJETE, ticket > 40% CA → REJETE, encours > plafond → REJETE, données manquantes → INFOS_COMPLEMENTAIRES, cas complexe → TRANSFERE_ANALYSTE, sinon → PRE_ACCEPTE + commission
- Parsing JSON LLM + fallback robuste (`TRANSFERE_ANALYSTE`, `confiance=0.2`)

Ce qu'il **ne fait pas** (hors-périmètre) :

- N'orchestre pas le pipeline ni n'enchaîne avec l'agent Fraude (bolt 13)
- Ne définit pas les schémas (bolt 09) ni les outils RAG/Encours/Convention (bolts dédiés)
- Ne calcule pas lui-même la commission (délégué au LLM + barème dans Qdrant)

## 3. Contraintes techniques

- Stack : Python 3.11+, CrewAI, Pydantic v2, Qdrant (via RagTool × 4), outils métier (EncoursTool, ConventionTool)
- Pas de nouvelle dépendance Python
- LOC totales estimées : ≤ 130
- Tests requis : unit (oui — LLM mocké, court-circuit testé) · intégration (non)
- Le court-circuit fraude ELEVE doit être testé sans appel LLM
- `# nosec B110` sur le `except` du fallback (intentionnel)

## 4. Critères d'acceptation

Le bolt est terminé quand :

- [ ] Les tests d'acceptation (cf. `tests_rouges.md`) passent au vert
- [ ] `ruff check` retourne 0 erreur
- [ ] `mypy --strict` retourne 0 erreur
- [ ] `bandit -ll` retourne 0 alerte HIGH
- [ ] `notes.md` est rédigé
- [ ] L'index `making_of/bolts/README.md` est mis à jour

## 5. Liens

- Bolts dont celui-ci dépend : 09 (schemas_pydantic), 11 (agent_fraude pour le contrat `AvisFraude`), bolts outillage RagTool / EncoursTool / ConventionTool
- ADR à citer (si applicable) : —
- Spec ou corpus à respecter : `corpus_faas/conditions_eligibilite/`, `corpus_faas/bareme_commissions/`, `corpus_faas/grille_encours/`, `corpus_faas/liste_secteurs/`
