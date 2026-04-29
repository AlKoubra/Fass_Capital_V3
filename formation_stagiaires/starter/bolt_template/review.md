# Review — Bolt NN — <slug>

> Code review statique du bolt. À remplir APRÈS que les tests soient verts.

## 1. Conformité à l'intent

- [ ] Tous les éléments de `intent.md` § Périmètre sont implémentés
- [ ] Aucun élément hors-périmètre n'a fui dans le code
- [ ] Les critères d'acceptation sont satisfaits

## 2. Conformité au plan

- [ ] `files_to_create` ↔ ce qui a réellement été créé
- [ ] `files_to_modify` ↔ ce qui a réellement été modifié
- [ ] **Aucun** `files_to_protect` n'a été touché
- [ ] `estimated_loc` ≈ ce qui a été produit (±20%)

## 3. Stack & conventions

- [ ] Python type hints partout (mypy --strict 0 erreur)
- [ ] Pydantic v2 : `model_validator` / `field_validator` / `model_config`
- [ ] **Pas** de `class Config` ni de `@validator` (legacy v1)
- [ ] Imports triés (ruff I001)
- [ ] Pas de `print()` ni de logger non-structuré

## 4. Sécurité

- [ ] Aucun secret hardcodé (clé API, password, token)
- [ ] Aucun SQL non-paramétré
- [ ] `# nosec BNNN` justifié si présent
- [ ] Inputs utilisateur validés via Pydantic avant traitement

## 5. Tests

- [ ] ≥ 3 tests, tous verts
- [ ] Tests unit pour la logique pure
- [ ] Tests intégration si toucher la DB ou l'API
- [ ] LLM mocké dans les tests d'agents (pas d'appel réel)

## 6. Verdict

**Statut :** `approved` | `changes_requested`

**Si `changes_requested`, liste des points à reprendre :**

1. ...
2. ...
3. ...

---

*Reviewer : <votre nom>*
*Date : 2026-04-28*
