# Template de bolt — squelette à copier pour l'atelier

> Comment l'utiliser pendant l'atelier (15h45–17h30)

---

## Étape 1 — Copier le template à votre nom

Choisir un numéro libre (≥ 24, après les 24 bolts existants) et un slug court :

```bash
# Exemple : bolt 24, vous travaillez sur "stats admin"
cp -r formation_stagiaires/starter/bolt_template making_of/bolts/24_admin_stats
```

## Étape 2 — Renseigner les 3 fichiers, dans cet ordre

| Ordre | Fichier | Rôle | Qui ? |
|-------|---------|------|-------|
| 1 | `intent.md` | Décrire CE QUE le bolt doit faire | vous = Architecte |
| 2 | `plan.json` | Cartographier le code à produire | vous = Architecte |
| 3 | `tests/` | Tests rouges AVANT le code | vous = Spec-Writer |
| 4 | `src/...` | Code minimal | vous = Codeur |
| 5 | `test_report.json` | Résultats lint+tests | vous = Testeur |
| 6 | `review.md` | Verdict review statique | vous = Reviewer |
| 7 | `notes.md` | Bilan + mise à jour `bolts/README.md` | vous = Scribe |

## Étape 3 — Valider

```bash
# Tout doit être à 0 erreur, et les tests verts
docker compose exec api ruff check src/ tests/
docker compose exec api mypy src/ --strict
docker compose exec api bandit -r src/ -ll
docker compose exec api pytest tests/unit/test_<votre-bolt>.py -v
```

## Étape 4 — Commit + tag (optionnel)

```bash
git add making_of/bolts/24_admin_stats src/ tests/
git commit -m "bolt-24-done: <description>"
git tag bolt-24-done
```

---

## Règle d'or de l'atelier

**Pas de code avant tests rouges.** Si vous écrivez `src/...` avant
d'avoir des tests qui échouent dans `tests/`, vous court-circuitez le
TDD inversé — exactement le piège pédagogique évité par cette méthode.
