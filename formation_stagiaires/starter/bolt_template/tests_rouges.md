# Tests rouges — Bolt NN — <slug>

> Liste des tests d'acceptation **écrits AVANT le code**.
> Ils doivent ÉCHOUER au démarrage du bolt (puisque le code n'existe pas).

---

## Test 1 — <nom-du-test>

**Ce qui est testé :** une phrase de description.

**Pré-conditions :** données injectées via fixture, configuration Pydantic, etc.

**Action :** appel de la fonction / endpoint sous test.

**Assertion :**
- Le résultat doit être `<X>`
- L'erreur attendue est `<Y>` si le cas est négatif

**Fichier :** `tests/unit/test_<bolt>.py::test_<nom>`

---

## Test 2 — <nom-du-test>

(Même structure)

---

## Test 3 — <nom-du-test>

(Même structure)

---

## Vérification de l'état rouge

Avant d'écrire le code, lancer :

```bash
docker compose exec api pytest tests/unit/test_<bolt>.py -v
```

**Résultat attendu :** 3 FAILED ou 3 ERROR. Si vous obtenez PASSED, c'est
que le test est mal écrit (il ne teste pas ce qu'il prétend).
