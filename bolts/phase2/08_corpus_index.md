# Bolt 08 — Corpus Index
**Phase:** Domaine & RAG  
**Status:** ⚪ Not Started

## Objectif
Indexer les données métier (contrats, guides, FAQ) dans le vector store pour le RAG.

## Tâches
- [ ] Parser les documents métier
- [ ] Générer les embeddings
- [ ] Indexer dans Qdrant
- [ ] Tests de retrieval
- [ ] Gestion des mises à jour

## Dépendances
- **06 Ticket/Facture**
- **07 RAG Infra**

## Livrables
- `src/rag/indexer.py`
- Pipeline d'indexation
- Scripts de chargement initial
