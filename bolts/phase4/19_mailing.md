# Bolt 19 — Mailing
**Phase:** Frontends  
**Status:** ⚪ Not Started

## Objectif
Mettre en place le système de notifications par email.

## Tâches
- [ ] Templates d'emails (Jinja2)
- [ ] Queue de mail asynchrone (Celery/RQ)
- [ ] Configuration SMTP
- [ ] Tests d'envoi
- [ ] Gestion des logs d'envoi

## Dépendances
- **06 Ticket/Facture**
- **04 Audit Log**

## Livrables
- `src/mailing/` module
- Templates emails
- Queue worker
- Configuration SMTP
