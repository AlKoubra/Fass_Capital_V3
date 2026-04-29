# 07 — Consignes aux agents : le vrai code Python

> **Objet** : comprendre exactement, **dans le code**, comment on dit à un
> agent CrewAI ce qu'il doit faire, et comment on enchaîne deux agents.
>
> **Pré-requis** : avoir lu `06_tutoriel_pas_a_pas.md` au moins jusqu'à
> la phase 3.

---

## Plan

| Partie | Sujet |
|--------|-------|
| **A** | Anatomie d'un `Agent` CrewAI — ses 8 paramètres, un par un |
| **B** | Anatomie d'une `Task` — comment on donne la consigne |
| **C** | Décortique de l'agent Fraude — ligne par ligne |
| **D** | Comment chaîner deux agents — 2 approches, celle de FaaS expliquée |
| **E** | Le crew dev (6 agents qui produisent le code) — `Process.sequential` |
| **F** | Check-list pour écrire VOTRE agent |

---

# A — Anatomie d'un `Agent` CrewAI

Tout agent CrewAI se construit avec **8 paramètres** dont 4 sont essentiels.
Voici un agent minimal :

```python
from crewai import Agent, LLM

agent = Agent(
    role="Détective anti-fraude",          # 1. QUI il est (titre court)
    goal="Détecter les tickets suspects",   # 2. CE QU'il doit accomplir
    backstory="Tu es un analyste...",       # 3. CONTEXTE long (instructions système)
    tools=[rag_tool],                       # 4. OUTILS (fonctions Python qu'il peut appeler)
    llm=llm,                                # 5. MOTEUR (Sonnet, Qwen…)
    allow_delegation=False,                 # 6. peut-il déléguer ? (False en V1)
    verbose=False,                          # 7. logs détaillés ? (True en debug)
    max_iter=5,                             # 8. nombre max de tours ReAct
)
```

## A.1 — `role`, `goal`, `backstory` : les 3 niveaux de prompt

CrewAI assemble les 3 paramètres en **un seul prompt système** envoyé au LLM.
Voici comment penser chacun :

```
┌──────────────────────────────────────────────────────────────────┐
│  role     : 1 phrase courte qui le définit                       │
│             → "Détective anti-fraude FaaS Capital"               │
│                                                                  │
│  goal     : 1-2 phrases — son objectif mesurable                 │
│             → "Détecter les signaux de fraude documentés sur     │
│                un ticket d'affacturage"                          │
│                                                                  │
│  backstory: 5-15 lignes — son contexte métier, ses règles,       │
│             ses contraintes. C'est le VRAI contenu du prompt.    │
│             → "Tu es l'agent FaaS UEMOA. Tu consultes Qdrant.    │
│                Tu réponds en JSON validé. Si risque ÉLEVÉ tu      │
│                court-circuites…"                                 │
└──────────────────────────────────────────────────────────────────┘
```

**Cas concret — extrait de `src/faas/agents/fraude.py` ligne 12-20 :**

```python
_FRAUDE_BACKSTORY = """
Tu es l'agent de Détection de Fraude de FaaS Capital, plateforme d'affacturage UEMOA.
Ta mission: analyser chaque ticket à la recherche de signaux de fraude documentés.
Tu consultes OBLIGATOIREMENT la doctrine de fraude dans Qdrant avant de conclure.
Tu produis un avis structuré avec: niveau_risque (FAIBLE/MOYEN/ELEVE), signaux_detectes,
confiance, chunks_cites, motif.
Si le risque est ELEVE, ton avis court-circuite l'agent Analyste.
Tu réponds TOUJOURS en JSON valide correspondant au schéma AvisFraude.
"""

agent = Agent(
    role="Agent Détection de Fraude FaaS Capital",
    goal="Détecter les signaux de fraude sur un ticket d'affacturage selon la doctrine FaaS",
    backstory=_FRAUDE_BACKSTORY,   # ← le contenu ci-dessus
    ...
)
```

**3 règles d'or pour rédiger le backstory** :

1. **Tutoyer** l'agent et utiliser le présent ("Tu consultes…", pas "L'agent doit consulter…")
2. **Lister les contraintes en majuscules** quand elles sont absolues ("OBLIGATOIREMENT", "TOUJOURS")
3. **Décrire l'output attendu** dans le backstory ET dans la Task (redondance volontaire — les LLM oublient vite)

## A.2 — `tools` : les fonctions Python que l'agent peut appeler

Un tool CrewAI est une **classe Python** qui hérite de `BaseTool`. L'agent
peut décider de l'invoquer pendant son raisonnement, à la manière d'un
human qui appellerait une fonction utilitaire.

**Exemple de tool dans FaaS — `src/faas/agents/tools/rag_tool.py`** (extrait simplifié) :

```python
from crewai.tools import BaseTool
from pydantic import BaseModel, Field

class RagToolInput(BaseModel):
    query: str = Field(description="Question à poser au corpus")
    k: int = Field(default=5, ge=1, le=10)

class RagTool(BaseTool):                       # ← hérite de BaseTool
    name: str = "RagTool"                      # ← nom visible par le LLM
    description: str = (                       # ← le LLM lit cette description
        "Cherche dans le corpus FaaS les chunks pertinents pour la requête. "
        "Retourne la liste des chunks avec leur score de similarité."
    )
    args_schema: type[BaseModel] = RagToolInput

    def __init__(self, collection: str):       # ← param d'init (pas exposé au LLM)
        super().__init__()
        self._collection = collection

    def _run(self, query: str, k: int = 5) -> str:
        # Appel Qdrant + formatage JSON
        chunks = qdrant_search(self._collection, query, k)
        return json.dumps([{"id": c.id, "text": c.text, "score": c.score} for c in chunks])
```

L'agent recevra dans son prompt système une description du tool et pourra
décider de l'appeler avec un input typé. Si le typage échoue, CrewAI
redemande à l'agent.

**Comment passer un tool à un agent** :

```python
agent = Agent(
    role="...",
    tools=[
        RagTool(collection="doctrine_fraude"),   # tool 1
        HistoriqueClientTool(),                  # tool 2
    ],
    ...
)
```

## A.3 — `llm` : le moteur

```python
from crewai import LLM

# Voie cloud (Anthropic Sonnet)
llm = LLM(
    model="claude-sonnet-4-5-20250929",
    api_key=settings.anthropic_api_key,
    temperature=0.1,        # ← bas = déterministe, haut = créatif
)

# Voie locale (Ollama)
llm = LLM(
    model="ollama/qwen2.5-coder:7b",
    base_url="http://localhost:11434",
    temperature=0.1,
)
```

> **`temperature=0.1`** est utilisé pour les décisions (l'agent doit être
> reproductible). Pour de la génération créative (ex: rédiger une lettre),
> on monte à 0.7.

## A.4 — `allow_delegation`, `verbose`, `max_iter`

```python
allow_delegation=False,   # l'agent NE peut PAS appeler un autre agent
verbose=False,            # ne log pas chaque pensée intermédiaire
max_iter=5,               # max 5 cycles "thought → action → observation"
```

> **Pourquoi `allow_delegation=False` en V1 ?**
> En mode `Process.sequential`, on veut un contrôle strict de l'enchaînement.
> La délégation ouvre la porte aux boucles infinies et complexifie la trace
> Langfuse. À activer seulement avec `Process.hierarchical` (V2+).

---

# B — Anatomie d'une `Task`

La `Task` est **la consigne ponctuelle** que vous donnez à l'agent pour
**ce dossier-ci** (ce ticket, ce client, ce bolt). C'est le complément
contextuel du `backstory`.

```python
from crewai import Task

task = Task(
    description="...",          # 1. CE QUE l'agent doit faire AVEC les données du dossier
    expected_output="...",      # 2. FORMAT précis du résultat
    agent=agent,                # 3. Agent qui exécute
    # output_pydantic=AvisFraude,  # 4. (optionnel) schéma typé du résultat
    # context=[task_precedente],   # 5. (optionnel) résultats des tasks précédentes
)
```

## B.1 — `description` : injecter le contexte du dossier

C'est ici qu'on **injecte les données concrètes** : le ticket à analyser,
le client, les règles métier spécifiques.

**Pattern FaaS — extrait de `fraude.py` ligne 48-67 :**

```python
context_json = fraude_input.model_dump_json(indent=2)   # 1. sérialiser le contexte

task = Task(
    description=f"""
Analyse ce ticket pour détecter des signaux de fraude selon la doctrine FaaS.

CONTEXTE DU TICKET:
{context_json}                                          # 2. injecter le JSON

Instructions:
1. Consulte d'abord la doctrine_fraude dans Qdrant avec RagTool
2. Analyse les signaux: montant rond, RCCM récent, multiplication tickets, incohérence
3. Retourne UNIQUEMENT un JSON valide avec ce schéma:
{{
  "niveau_risque": "FAIBLE"|"MOYEN"|"ELEVE",
  "signaux_detectes": [{{"signal_id": "...", "libelle": "...", "poids": "FAIBLE"|"MOYEN"|"ELEVE"}}],
  "confiance": 0.0-1.0,
  "chunks_cites": ["chunk_id1", ...],
  "motif": "explication en français (30-500 chars)"
}}
""",
    expected_output="JSON valide correspondant au schéma AvisFraude",
    agent=agent,
)
```

**3 règles d'or pour rédiger une `description`** :

1. **Section CONTEXTE en haut** : injecter les données via `model_dump_json()`
2. **Section Instructions numérotées** : « 1. Faire ceci, 2. Faire cela, 3. Retourner ainsi »
3. **Schéma de sortie en bas** : redonner le JSON attendu, même si déjà dans le backstory

## B.2 — `expected_output` : le format

Une phrase courte qui dit le format **et seulement le format**. Ne dit pas
le contenu (c'est dans `description`).

```python
expected_output="JSON valide correspondant au schéma AvisFraude"
# OU
expected_output="Un résumé en 3 paragraphes de l'analyse"
# OU
expected_output="Une liste à puces des risques identifiés"
```

## B.3 — `output_pydantic` : forcer un format typé

CrewAI propose de **valider l'output** avec un schéma Pydantic. Si l'agent
retourne autre chose, CrewAI redemande automatiquement.

```python
from src.faas.agents.schemas import AvisFraude

task = Task(
    description="...",
    expected_output="...",
    agent=agent,
    output_pydantic=AvisFraude,   # ← l'output sera un objet AvisFraude validé
)

# Après crew.kickoff() :
result = task.output.pydantic    # ← objet AvisFraude prêt à manipuler
```

**Note : FaaS Capital n'utilise PAS `output_pydantic` directement.** Au
lieu de ça, le code parse le JSON manuellement avec un fallback robuste
(cf. `_parse_avis_fraude` dans `fraude.py`). Pourquoi ? Parce que
`output_pydantic` peut faire boucler le LLM et faire exploser le coût ;
le parsing manuel + fallback est plus prévisible en production.

```python
# ─── Pattern FaaS : parsing manuel avec fallback ────────────────────
def _parse_avis_fraude(raw: str) -> AvisFraude:
    """Extrait et valide l'AvisFraude depuis la sortie LLM."""
    match = re.search(r"\{[\s\S]*\}", raw)
    if match:
        try:
            return AvisFraude.model_validate_json(match.group(0))
        except Exception:  # nosec B110 — fallback intentionnel si JSON invalide
            pass
    # Fallback : si parsing échoue, on retourne TRANSFERE_ANALYSTE
    return AvisFraude(
        niveau_risque="MOYEN",
        signaux_detectes=[],
        confiance=0.3,
        chunks_cites=["doctrine_fraude#regle-aggregation"],
        motif="Impossible d'analyser le ticket correctement, transfert recommandé.",
    )
```

---

# C — Décortique de l'agent Fraude (50 lignes commentées)

Voici l'intégralité de la fonction `run_fraude_agent` annotée :

```python
def run_fraude_agent(fraude_input: FraudeInput) -> AvisFraude:
    """Lance l'agent Fraude et retourne un AvisFraude validé."""

    # ─── 1. Construire le LLM (cloud OU local selon config) ─────────
    llm = _build_fraude_llm()

    # ─── 2. Construire l'agent avec ses 8 paramètres ────────────────
    agent = Agent(
        role="Agent Détection de Fraude FaaS Capital",
        goal="Détecter les signaux de fraude sur un ticket d'affacturage selon la doctrine FaaS",
        backstory=_FRAUDE_BACKSTORY,        # ← prompt système long (15 lignes)

        tools=[                             # ← l'agent peut chercher dans Qdrant et l'historique
            RagTool(collection="doctrine_fraude"),
            HistoriqueClientTool(),
        ],

        llm=llm,                            # ← Sonnet ou Qwen selon LLM_MODEL_APP_AGENTS
        allow_delegation=False,             # ← seul, pas de sous-agent
        verbose=False,                      # ← prod : pas de log verbeux
        max_iter=5,                         # ← max 5 itérations ReAct (sécurité coût)
    )

    # ─── 3. Sérialiser le contexte en JSON (ticket, client, etc.) ──
    context_json = fraude_input.model_dump_json(indent=2)

    # ─── 4. Construire la Task — la consigne contextuelle ───────────
    task = Task(
        description=f"""
Analyse ce ticket pour détecter des signaux de fraude selon la doctrine FaaS.

CONTEXTE DU TICKET:
{context_json}

Instructions:
1. Consulte d'abord la doctrine_fraude dans Qdrant avec RagTool
2. Analyse les signaux: montant rond, RCCM récent, multiplication tickets, incohérence
3. Retourne UNIQUEMENT un JSON valide avec ce schéma:
{{...}}
""",
        expected_output="JSON valide correspondant au schéma AvisFraude",
        agent=agent,
    )

    # ─── 5. Construire le Crew (1 agent, 1 task → c'est minimal) ────
    crew = Crew(
        agents=[agent],
        tasks=[task],
        process=Process.sequential,         # ← une task à la fois, dans l'ordre
        verbose=False,
    )

    # ─── 6. Lancer l'exécution (appel LLM réel ici) ─────────────────
    result = crew.kickoff()

    # ─── 7. Parser le résultat — récupérer le JSON dans le texte ────
    raw = str(result.raw if hasattr(result, "raw") else result)
    return _parse_avis_fraude(raw)          # ← fallback inclus
```

**Récap visuel** :

```
fraude_input (Pydantic)
        │
        ▼ model_dump_json()
   context_json (str)
        │
        ▼ injecté dans description
      Task
        │
        ▼
    Agent ◄── tools (RagTool, HistoriqueClientTool)
        │
        ▼
     Crew(Process.sequential)
        │
        ▼ kickoff() → appel LLM
   result.raw (str)
        │
        ▼ regex + Pydantic.model_validate_json
   AvisFraude (Pydantic typé)
        │
        ▼ (ou fallback si parsing échoue)
   AvisFraude (toujours typé)
```

---

# D — Comment chaîner deux agents

## D.1 — Approche CrewAI native

CrewAI permet de chaîner des Tasks dans un `Crew`. Le résultat de chaque
Task est automatiquement passé à la suivante via `context`.

```python
crew = Crew(
    agents=[agent_fraude, agent_analyste],
    tasks=[task_fraude, task_analyste],         # ← l'ordre compte
    process=Process.sequential,
)

# task_analyste reçoit automatiquement task_fraude.output dans son contexte
crew.kickoff()
```

Pour qu'une Task voit explicitement le résultat d'une autre :

```python
task_fraude = Task(description="...", agent=agent_fraude)
task_analyste = Task(
    description="...",
    agent=agent_analyste,
    context=[task_fraude],   # ← task_fraude.output sera injecté dans le prompt
)
```

## D.2 — Approche FaaS Capital : pipeline Python explicite

**FaaS n'utilise PAS l'approche CrewAI native pour chaîner Fraude → Analyste.**
Voici pourquoi, et comment c'est fait.

**Pourquoi pas l'approche native ?**
- ❌ Pas de **court-circuit conditionnel** (si `niveau_risque=ELEVE`, on saute l'Analyste)
- ❌ Pas de **validation Pydantic stricte** entre les deux agents
- ❌ Pas de **retry granulaire** par agent
- ❌ Trace Langfuse moins lisible (1 conversation pour 2 agents au lieu de 2)

**L'approche FaaS — `src/faas/agents/pipeline.py` ligne 22-58 :**

```python
def run_predecision_pipeline(
    fraude_input: FraudeInput,
    contexte: ContexteSnapshot,
) -> PreDecision:
    """Orchestre Fraude → Analyste et retourne la PreDecision finale."""
    try:
        # ── Phase 1: Agent Fraude ───────────────────────────────────────
        avis_fraude = _run_fraude_with_retry(fraude_input)

        # ── Phase 2: Agent Analyste (si pas court-circuit) ──────────────
        if avis_fraude.niveau_risque == "ELEVE":
            # Court-circuit : on n'appelle PAS l'Analyste
            avis_analyse = _court_circuit_fraude(avis_fraude, fraude_input, contexte)
        else:
            # On appelle l'Analyste avec l'AvisFraude en input
            analyste_input = AnalysteInput(
                client=fraude_input.client,
                ticket=fraude_input.ticket,
                contexte=contexte,
                avis_fraude=avis_fraude,           # ← chaînage explicite
            )
            avis_analyse = _run_analyste_with_retry(analyste_input)

        # ── Phase 3: Composition de la PreDecision finale ───────────────
        return PreDecision(
            verdict=avis_analyse.pre_decision,
            motif=avis_analyse.motif,
            avis_fraude=avis_fraude,
            avis_analyse=avis_analyse,
            chunks_cites=list(set(avis_fraude.chunks_cites + avis_analyse.chunks_cites)),
            ...
        )
    except Exception as exc:
        # Fallback si tout pète : TRANSFERE_ANALYSTE
        return _fallback_predecision(fraude_input, contexte, str(exc))
```

**Et le retry avec validation Pydantic — ligne 60-77 :**

```python
def _run_fraude_with_retry(inp: FraudeInput) -> AvisFraude:
    for attempt in range(MAX_RETRIES + 1):           # 3 essais max
        try:
            avis = run_fraude_agent(inp)             # 1. Appeler l'agent
            vr = validate_avis_fraude(avis, inp.ticket)  # 2. Valider via Gate Pydantic
            if vr.ok:
                return avis                          # 3. OK, on retourne
            logger.warning("Gate Fraude échoué (essai %d): %s", attempt + 1, vr.errors)
        except Exception as exc:
            logger.warning("Agent Fraude exception (essai %d): %s", attempt + 1, exc)

    # Après 3 essais ratés : fallback neutre (pas d'exception levée)
    return AvisFraude(
        niveau_risque="MOYEN",
        signaux_detectes=[],
        confiance=0.3,
        chunks_cites=["doctrine_fraude#regle-aggregation"],
        motif="Analyse non conclusive après plusieurs essais, examen manuel recommandé.",
    )
```

**Le ValidationGate — `src/faas/agents/validation.py`** (extrait conceptuel) :

```python
def validate_avis_fraude(avis: AvisFraude, ticket: TicketSnapshot) -> ValidationResult:
    """Vérifie les invariants métier post-LLM."""
    errors = []
    if not avis.chunks_cites:
        errors.append("L'agent doit citer au moins 1 chunk")
    if avis.niveau_risque == "ELEVE" and not avis.signaux_detectes:
        errors.append("ELEVE sans signaux est incohérent")
    if avis.confiance < 0.0 or avis.confiance > 1.0:
        errors.append("confiance hors [0,1]")
    return ValidationResult(ok=not errors, errors=errors)
```

**Schéma du chaînage FaaS** :

```
fraude_input
     │
     ▼
[run_fraude_agent]  ──┐
     │                │ 3 essais
     ▼                │ + ValidationGate
  AvisFraude  ◄───────┘
     │
     ├─── niveau_risque == "ELEVE" ?
     │           │
     │           OUI → court-circuit → AvisAnalyse=TRANSFERE_ANALYSTE
     │           │
     │           NON
     ▼
[run_analyste_agent] ──┐
     │                  │ 3 essais
     ▼                  │ + ValidationGate
  AvisAnalyse  ◄────────┘
     │
     ▼
  PreDecision (composé des 2 avis + chunks fusionnés)
```

## D.3 — Quand utiliser quelle approche ?

| Cas | Approche recommandée |
|-----|----------------------|
| Pipeline simple, tous les agents tournent dans l'ordre | **CrewAI native** (`Process.sequential` avec liste de tasks) |
| Court-circuit conditionnel | **Pipeline Python explicite** (FaaS-style) |
| Validation stricte entre agents | **Pipeline Python explicite** |
| Retry avec backoff | **Pipeline Python explicite** |
| Plusieurs agents qui doivent collaborer librement | **CrewAI hierarchical** (`Process.hierarchical`) |

> **Heuristique** : commencez avec `Process.sequential` natif. Migrez vers
> le pipeline Python explicite **seulement** quand vous avez un de ces 3
> besoins : court-circuit, validation, retry granulaire.

---

# E — Le crew dev (6 agents en `Process.sequential`)

À la différence des agents applicatifs (Fraude + Analyste), le **crew dev**
qui produit le code utilise **bien** l'approche CrewAI native.

**Pourquoi ?** Parce que les 6 agents tournent **toujours dans le même
ordre**, et qu'on n'a pas de court-circuit conditionnel entre eux (les
boucles correctives sont gérées hors-Crew, dans `orchestrator.py`).

**Le code — `making_of/dev_crew/agents.py` ligne 73-86 :**

```python
def build_architecte(llm: LLM | None = None) -> Agent:
    return Agent(
        role="Architecte du crew dev FaaS Capital",
        goal=(
            "Concevoir un plan d'implémentation typé pour le bolt courant, "
            "respectant la stack pinnée et les invariants du projet."
        ),
        backstory=_load_prompt("architecte"),    # ← lit architecte.prompt.md
        tools=[ReadFileTool(), ListFilesTool(), GitLogTool()],
        llm=llm or _build_llm(),
        allow_delegation=False,
        verbose=True,                            # ← True ici (mode dev)
        max_iter=10,
    )

def build_codeur(llm: LLM | None = None) -> Agent:
    return Agent(
        role="Codeur du crew dev — code minimal pour tests verts",
        goal="Écrire le code applicatif strictement nécessaire pour faire passer les tests rouges...",
        backstory=_load_prompt("codeur"),
        tools=[
            ReadFileTool(),
            ListFilesTool(),
            make_write_file_tool(WHITELIST_CODEUR, "codeur"),  # ← whitelist : ne touche pas tests/
            GitDiffTool(),
        ],
        llm=llm or _build_llm(),
        allow_delegation=False,
        verbose=True,
        max_iter=15,                             # ← plus de tours autorisés (génération longue)
    )

# … idem pour les 4 autres agents
```

**Notez les 3 patterns avancés** :

1. **`backstory=_load_prompt("architecte")`** : le backstory est dans un fichier
   `architecte.prompt.md` séparé. Modifier le prompt = juste éditer le `.md`,
   pas de code Python à toucher.

2. **`tools=[..., make_write_file_tool(WHITELIST_CODEUR, "codeur")]`** : le tool
   d'écriture fichier est **filtré par whitelist**. Le Codeur peut écrire dans
   `src/` mais **ne peut pas** écrire dans `tests/` ou `making_of/decisions/`.
   C'est ce qui garantit le TDD inversé : le Codeur ne peut pas trafiquer les
   tests pour les rendre verts.

3. **`max_iter=15`** pour le Codeur, **`max_iter=10`** pour l'Architecte : le
   Codeur a besoin de plus de tours parce qu'il lit/écrit plus de fichiers.

**L'enchaînement, dans `orchestrator.py`** (extrait conceptuel) :

```python
def execute_bolt(bolt_id: str) -> BoltReport:
    architecte = build_architecte()
    spec_writer = build_spec_writer()
    codeur = build_codeur()
    testeur = build_testeur()
    reviewer = build_reviewer()
    scribe = build_scribe()

    # 6 Tasks chaînées via context (chaque task voit l'output de la précédente)
    task_archi = Task(description=f"Lis intent.md et produis plan.json pour {bolt_id}", agent=architecte)
    task_spec  = Task(description="Lis plan.json et écris les tests rouges",
                     agent=spec_writer, context=[task_archi])
    task_code  = Task(description="Lis plan.json et tests/, écris le code",
                     agent=codeur, context=[task_archi, task_spec])
    task_test  = Task(description="Lance pytest+ruff+mypy+bandit, produis le rapport",
                     agent=testeur, context=[task_code])
    task_review = Task(description="Code review, verdict typé",
                      agent=reviewer, context=[task_archi, task_code, task_test])
    task_scribe = Task(description="Documente le bolt dans making_of/",
                      agent=scribe, context=[task_archi, task_code, task_review])

    crew = Crew(
        agents=[architecte, spec_writer, codeur, testeur, reviewer, scribe],
        tasks=[task_archi, task_spec, task_code, task_test, task_review, task_scribe],
        process=Process.sequential,
        verbose=True,
    )
    return crew.kickoff()
```

> **Comparaison rapide des 2 approches utilisées dans FaaS Capital** :
>
> | | Agents applicatifs (Fraude + Analyste) | Crew dev (6 agents) |
> |---|---|---|
> | Approche | Pipeline Python explicite | `Process.sequential` natif |
> | Court-circuit | Oui (si fraude ELEVE) | Non |
> | Validation entre agents | ValidationGate Pydantic | Implicite via `output_pydantic` |
> | Retry | 3 essais par agent | Géré dans orchestrator |
> | Trace Langfuse | 2 conversations distinctes | 1 conversation, 6 spans |

---

# F — Check-list pour écrire VOTRE agent

Quand vous écrivez un agent FaaS-style, cochez **chacun** de ces points :

## Au niveau de l'`Agent` :

- [ ] **`role`** est précis (titre court, pas générique)
- [ ] **`goal`** est mesurable (pas « comprendre le ticket » mais « produire un AvisFraude avec niveau_risque ∈ {FAIBLE, MOYEN, ELEVE} »)
- [ ] **`backstory`** rappelle :
  - [ ] Le contexte métier (FaaS, UEMOA…)
  - [ ] Les **outils** que l'agent a accès et **quand** les utiliser
  - [ ] Les **règles absolues** (en MAJUSCULES) — « Tu consultes OBLIGATOIREMENT… »
  - [ ] Le **format de sortie** attendu
- [ ] **`tools`** : seulement les minima. Plus de tools = plus de coûts, plus de boucles
- [ ] **`llm`** : `temperature=0.1` pour décisions, `0.7` pour génération créative
- [ ] **`allow_delegation=False`** sauf cas spécifique
- [ ] **`max_iter`** : 5-10 pour décision simple, 15 pour génération de code

## Au niveau de la `Task` :

- [ ] **`description`** contient :
  - [ ] Une section CONTEXTE avec les données injectées via `model_dump_json()`
  - [ ] Des **instructions numérotées** (1., 2., 3.)
  - [ ] Le schéma de sortie attendu (redondant avec le backstory, c'est voulu)
- [ ] **`expected_output`** : 1 phrase courte décrivant le **format**

## Après l'appel :

- [ ] **Parser robuste** : `re.search(r"\{[\s\S]*\}", raw)` puis `model_validate_json`
- [ ] **Fallback explicite** si le parsing échoue (jamais d'exception non gérée)
- [ ] **ValidationGate Pydantic** qui vérifie les invariants métier post-LLM
- [ ] **Retry** avec compteur si le Gate échoue (max 2-3 essais)

## Au niveau du chaînage :

- [ ] Si court-circuit / validation stricte / retry granulaire → **pipeline Python explicite**
- [ ] Sinon → **`Crew(process=Process.sequential)`** suffit
- [ ] Toujours un **fallback global** dans un `try/except` (ex: TRANSFERE_ANALYSTE)

---

## Récapitulatif visuel — votre agent en 1 schéma

```
┌──────────────── ÉCRIRE UN AGENT FAAS-STYLE ───────────────────┐
│                                                                │
│   1. Définir un schéma Pydantic d'INPUT  (ex: FraudeInput)     │
│   2. Définir un schéma Pydantic d'OUTPUT (ex: AvisFraude)      │
│   3. Écrire le BACKSTORY (.prompt.md ou variable Python)        │
│   4. Construire l'AGENT  → role/goal/backstory/tools/llm        │
│   5. Construire la TASK  → description avec contexte injecté    │
│   6. Lancer le CREW      → crew.kickoff()                       │
│   7. Parser l'output    → regex + Pydantic + fallback           │
│   8. Valider via GATE   → invariants métier                     │
│   9. (Si chaînage) Pipeline Python avec retry et court-circuit  │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Pour aller plus loin

- **Le code complet** : `src/faas/agents/{fraude,analyste,pipeline,validation}.py`
- **Le crew dev** : `making_of/dev_crew/{agents,orchestrator}.py`
- **Les prompts** : `making_of/dev_crew/*.prompt.md` (un par agent dev)
- **Doc CrewAI 0.86** : https://docs.crewai.com/

> **Si vous bloquez sur le paramétrage** : copiez `fraude.py`, changez le
> backstory et les tools, puis itérez. C'est le pattern qui marche.
