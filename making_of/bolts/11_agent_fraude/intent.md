# Intent — Bolt 11 — agent_fraude

> Append-only une fois le bolt achevé.

## 1. Contexte

FaaS Capital doit détecter les risques de fraude sur chaque ticket d'affacturage avant toute décision d'éligibilité. Ce bolt implémente l'agent CrewAI de détection de fraude : il consulte la doctrine anti-fraude stockée dans Qdrant, analyse les signaux d'alerte documentés, et produit un `AvisFraude` structuré. Si le risque est ELEVE, l'agent court-circuite l'agent Analyste et force un transfert vers un analyste humain.

## 2. Périmètre fonctionnel

Ce que le bolt **doit** produire :

- Fonction `run_fraude_agent(fraude_input: FraudeInput) -> AvisFraude` — point d'entrée unique
- Construction d'un `LLM` CrewAI adaptatif (Ollama local ou Anthropic Claude selon `settings.llm_model_app_agents`)
- `Agent` CrewAI avec `RagTool(collection="doctrine_fraude")` et `HistoriqueClientTool` ; `max_iter=5`, `allow_delegation=False`, `temperature=0.1`
- `Task` avec prompt structuré demandant l'analyse de 4 signaux : montant rond, RCCM récent, multiplication de tickets, incohérence
- Parsing du JSON LLM via regex `\{[\s\S]*\}` + `AvisFraude.model_validate_json()`
- Fallback robuste si parsing échoue : `AvisFraude` avec `niveau_risque="MOYEN"`, `confiance=0.3`, motif explicite

Ce qu'il **ne fait pas** (hors-périmètre) :

- N'appelle pas l'agent Analyste ni n'orchestre le pipeline (délégué au bolt 13)
- Ne définit pas les schémas Pydantic (bolt 09)
- N'implémente pas `RagTool` ni `HistoriqueClientTool` (bolts dédiés aux outils)

## 3. Contraintes techniques

- Stack : Python 3.11+, CrewAI (`Agent`, `Task`, `Crew`, `Process.sequential`), Pydantic v2, Qdrant (via RagTool)
- Pas de nouvelle dépendance Python (CrewAI déjà dans le projet)
- LOC totales estimées : ≤ 95
- Tests requis : unit (oui — LLM mocké) · intégration (non)
- Le backstory `_FRAUDE_BACKSTORY` impose la réponse JSON uniquement ; ne jamais supprimer cette contrainte
- `# nosec B110` sur le `except` du fallback (intentionnel, documenté)

## 4. Critères d'acceptation

Le bolt est terminé quand :

- [ ] Les tests d'acceptation (cf. `tests_rouges.md`) passent au vert
- [ ] `ruff check` retourne 0 erreur
- [ ] `mypy --strict` retourne 0 erreur
- [ ] `bandit -ll` retourne 0 alerte HIGH
- [ ] `notes.md` est rédigé
- [ ] L'index `making_of/bolts/README.md` est mis à jour

## 5. Liens

- Bolts dont celui-ci dépend : 09 (schemas_pydantic), bolt outillage RagTool, bolt outillage HistoriqueClientTool
- ADR à citer (si applicable) : —
- Spec ou corpus à respecter : `corpus_faas/doctrine_fraude/` (collection Qdrant `doctrine_fraude`)
