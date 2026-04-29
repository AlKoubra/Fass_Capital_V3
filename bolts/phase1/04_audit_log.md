# Bolt 04 — Audit Log
**Phase:** Bootstrap  
**Status:** ⚪ Not Started

## Objectif
Mettre en place un système de journalisation des actions pour l'audit et la conformité.

## Tâches
- [ ] Modèle AuditLog
- [ ] Middleware de capture des actions
- [ ] Stratégies de hachage des données sensibles
- [ ] Endpoints de consultation des logs
- [ ] Politique de rétention des données

## Dépendances
- **02 DB Init**
- **03 Auth RBAC**

## Livrables
- `src/audit/` module
- AuditLog model
- Middleware FastAPI
- Endpoints de consultation
