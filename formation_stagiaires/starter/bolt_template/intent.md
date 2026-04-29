# Intent — Bolt NN — <slug>

> Remplacer NN par le numéro et `<slug>` par un slug court (ex: `24_admin_stats`).
> Append-only une fois le bolt achevé.

## 1. Contexte

Pourquoi ce bolt existe-t-il ? Quel besoin métier ou technique adresse-t-il ?

(2-4 phrases)

## 2. Périmètre fonctionnel

Ce que le bolt **doit** produire :

- ...
- ...
- ...

Ce qu'il **ne fait pas** (hors-périmètre, à reporter à un autre bolt) :

- ...

## 3. Contraintes techniques

- Stack : <les composants de la stack utilisés>
- Pas de nouvelle dépendance Python sans justification
- LOC totales estimées : ≤ 200
- Tests requis : unit (oui/non) · intégration (oui/non)

## 4. Critères d'acceptation

Le bolt est terminé quand :

- [ ] Les tests d'acceptation (cf. `tests_rouges.md`) passent au vert
- [ ] `ruff check` retourne 0 erreur
- [ ] `mypy --strict` retourne 0 erreur
- [ ] `bandit -ll` retourne 0 alerte HIGH
- [ ] `notes.md` est rédigé
- [ ] L'index `making_of/bolts/README.md` est mis à jour

## 5. Liens

- Bolts dont celui-ci dépend : <lister par numéro>
- ADR à citer (si applicable) : <ADR-DEV-NNN>
- Spec ou corpus à respecter : <chemins>
