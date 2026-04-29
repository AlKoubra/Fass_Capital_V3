# FaaS Capital — Dashboard des 24 Bolts

## Résumé
Total: 24 bolts | ✅ Complétés: 0 | 🔄 En cours: 0 | ⏳ Plannifiés: 24

---

## Phase 1 — Bootstrap (5 bolts)
| # | Nom | Status | Dépendances |
|---|-----|--------|-------------|
| 00 | Squelette | ⚪ | — |
| 01 | Config | ⚪ | 00 |
| 02 | DB Init | ⚪ | 01 |
| 03 | Auth RBAC | ⚪ | 02 |
| 04 | Audit Log | ⚪ | 02, 03 |

---

## Phase 2 — Domaine & RAG (5 bolts)
| # | Nom | Status | Dépendances |
|---|-----|--------|-------------|
| 05 | Client Domain | ⚪ | 02 |
| 06 | Ticket/Facture | ⚪ | 05 |
| 07 | RAG Infra | ⚪ | 01 |
| 08 | Corpus Index | ⚪ | 06, 07 |
| 09 | Schemas Agents | ⚪ | 05, 06 |

---

## Phase 3 — Agents & API (5 bolts)
| # | Nom | Status | Dépendances |
|---|-----|--------|-------------|
| 10 | Tools Agents | ⚪ | 08, 09 |
| 11 | Agent Fraude | ⚪ | 10, 04 |
| 12 | Agent Analyste | ⚪ | 10 |
| 13 | ValidationGate | ⚪ | 11, 12 |
| 14 | API REST | ⚪ | 13, 03 |

---

## Phase 4 — Frontends (5 bolts)
| # | Nom | Status | Dépendances |
|---|-----|--------|-------------|
| 15 | Observabilité | ⚪ | 14 |
| 16 | Front Client | ⚪ | 14 |
| 17 | Front Partenaire | ⚪ | 14 |
| 18 | Front Admin | ⚪ | 14, 15 |
| 19 | Mailing | ⚪ | 06, 04 |

---

## Phase 5 — Industrialisation (4 bolts)
| # | Nom | Status | Dépendances |
|---|-----|--------|-------------|
| 20 | Docker | ⚪ | 18, 15 |
| 21 | CI/CD | ⚪ | 20 |
| 22 | Durcissement | ⚪ | 21 |
| 23 | Starter Péda | ⚪ | Tous |

---

## Légende des Status
- ⚪ Not Started (Blanc)
- 🟡 In Progress (Jaune)
- ✅ Completed (Vert)
- ❌ Blocked (Rouge)

## Chemin Critique
00 → 01 → 02 → 03, 05, 07 → 06 → 08, 09 → 10 → 11, 12 → 13 → 14 → 15, 16, 17, 18 → 19, 20 → 21 → 22 → 23
