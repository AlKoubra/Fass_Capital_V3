# Intent — Bolt 09 — schemas_pydantic

> Append-only une fois le bolt achevé.

## 1. Contexte

Le pipeline de pré-décision d'affacturage fait circuler des données entre plusieurs agents IA (Fraude, Analyste) et vers l'API FastAPI. Sans contrats de données strictement typés, chaque agent peut produire des sorties incohérentes ou incomplètes, rendant impossible toute validation automatique. Ce bolt définit l'ensemble des schémas Pydantic v2 qui servent de contrats d'interface entre tous les composants du système.

## 2. Périmètre fonctionnel

Ce que le bolt **doit** produire :

- `FactureSnapshot` — snapshot d'une facture (numéro, montant FCFA > 0, échéance 1-365 j, débiteur, date émission)
- `ClientSnapshot` — snapshot client (UUID, nom, RCCM, CA annuel, secteur, pays, ancienneté RCCM en mois)
- `TicketSnapshot` — ticket d'affacturage regroupant 1+ factures avec montant total > 0
- `HistoriqueSnapshot` — historique 90 jours (nb tickets, montants)
- `ContexteSnapshot` — encours actuel, plafond convention, historique
- `FraudeInput` — input de l'agent Fraude (client + ticket + historique)
- `AnalysteInput` — input de l'agent Analyste (client + ticket + contexte + avis_fraude)
- `SignalFraude` — signal individuel avec poids FAIBLE/MOYEN/ELEVE
- `AvisFraude` — output agent Fraude avec niveau_risque, signaux, confiance, chunks_cites, motif ; validator : ELEVE requiert au moins un signal
- `AvisAnalyse` — output agent Analyste avec pre_decision (4 valeurs), motif, encours_après, commission, confiance, chunks_cites ; validator : PRE_ACCEPTE requiert commission > 0
- `PreDecision` — output final du pipeline (verdict, motif, les deux avis, encours, commission, chunks)

Ce qu'il **ne fait pas** (hors-périmètre) :

- N'implémente aucun agent IA ni logique métier (délégué aux bolts 11, 12, 13)
- Ne définit pas les routes API (délégué à un autre bolt)
- Ne contient pas de migrations de base de données

## 3. Contraintes techniques

- Stack : Python 3.11+, Pydantic v2 (`BaseModel`, `Field`, `model_validator`, `model_rebuild`)
- Pas de nouvelle dépendance Python (Pydantic v2 déjà dans le projet)
- LOC totales estimées : ≤ 130
- Tests requis : unit (oui) · intégration (non)
- `from __future__ import annotations` obligatoire (forward references entre `AnalysteInput` et `AvisFraude`)
- `AnalysteInput.model_rebuild()` en fin de fichier pour résoudre les références circulaires

## 4. Critères d'acceptation

Le bolt est terminé quand :

- [ ] Les tests d'acceptation (cf. `tests_rouges.md`) passent au vert
- [ ] `ruff check` retourne 0 erreur
- [ ] `mypy --strict` retourne 0 erreur
- [ ] `bandit -ll` retourne 0 alerte HIGH
- [ ] `notes.md` est rédigé
- [ ] L'index `making_of/bolts/README.md` est mis à jour

## 5. Liens

- Bolts dont celui-ci dépend : aucun (bolt fondation)
- ADR à citer (si applicable) : —
- Spec ou corpus à respecter : `corpus_faas/` (doctrine fraude, conditions éligibilité, barème commissions)
