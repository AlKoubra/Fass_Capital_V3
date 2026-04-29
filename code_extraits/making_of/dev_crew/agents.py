"""Construction des 6 agents CrewAI du crew dev FaaS Capital."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from crewai import LLM, Agent


class _AnthropicCompatLLM(LLM):
    """LLM CrewAI patché pour compat Anthropic Sonnet 4.6 / Opus 4.7.

    Le bug : Anthropic 2026 rejette un dernier message ``role=assistant``
    (prefill). CrewAI en mode ReAct envoie parfois ce format. On force
    le dernier message à être user en mergeant le prefill assistant
    dans un message user de continuation.
    """

    def call(self, messages: list[dict[str, str]], callbacks: list[Any] = []) -> str:  # noqa: B006
        if messages and messages[-1].get("role") == "assistant":
            tail = messages[-1].get("content", "")
            messages = messages[:-1] + [
                {"role": "user", "content": f"(Continuation) {tail}".strip()}
            ]
        return super().call(messages, callbacks)
from making_of.dev_crew.tools.exec_ops import (
    GitDiffTool,
    GitLogTool,
    RunBanditTool,
    RunMypyTool,
    RunPipAuditTool,
    RunPytestCollectTool,
    RunPytestTool,
    RunRuffTool,
)
from making_of.dev_crew.tools.file_ops import (
    WHITELIST_CODEUR,
    WHITELIST_SCRIBE,
    WHITELIST_SPEC_WRITER,
    ListFilesTool,
    ReadFileTool,
    make_write_file_tool,
)

DEV_CREW_DIR = Path(__file__).resolve().parent
PROMPTS_DIR = DEV_CREW_DIR


def _load_prompt(agent_name: str) -> str:
    p = PROMPTS_DIR / f"{agent_name}.prompt.md"
    return p.read_text(encoding="utf-8")


def _build_llm() -> LLM:
    """LLM partagé — Ollama/Qwen par défaut, Anthropic si modèle claude-*."""
    model = os.getenv("LLM_MODEL_DEV_CREW", "ollama/qwen2.5-coder:7b")

    if model.startswith("ollama/"):
        base_url = os.getenv("OLLAMA_URL", "http://localhost:11434")
        return LLM(model=model, base_url=base_url, temperature=0.2)

    # Anthropic : patch prefill + clé obligatoire
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        raise RuntimeError(
            "ANTHROPIC_API_KEY manquante. Renseigner .env ou utiliser "
            "LLM_MODEL_DEV_CREW=ollama/qwen2.5-coder:7b"
        )
    return _AnthropicCompatLLM(model=model, api_key=api_key, temperature=0.2)


def build_architecte(llm: LLM | None = None) -> Agent:
    return Agent(
        role="Architecte du crew dev FaaS Capital",
        goal=(
            "Concevoir un plan d'implémentation typé pour le bolt courant, "
            "respectant la stack pinnée et les invariants du projet."
        ),
        backstory=_load_prompt("architecte"),
        tools=[ReadFileTool(), ListFilesTool(), GitLogTool()],
        llm=llm or _build_llm(),
        allow_delegation=False,
        verbose=True,
        max_iter=10,
    )


def build_spec_writer(llm: LLM | None = None) -> Agent:
    return Agent(
        role="Spec-Writer du crew dev — TDD inversé strict",
        goal="Écrire les tests pytest rouges qui spécifient le bolt courant.",
        backstory=_load_prompt("spec_writer"),
        tools=[
            ReadFileTool(),
            ListFilesTool(),
            make_write_file_tool(WHITELIST_SPEC_WRITER, "spec_writer"),
            RunPytestCollectTool(),
        ],
        llm=llm or _build_llm(),
        allow_delegation=False,
        verbose=True,
        max_iter=10,
    )


def build_codeur(llm: LLM | None = None) -> Agent:
    return Agent(
        role="Codeur du crew dev — code minimal pour tests verts",
        goal=(
            "Écrire le code applicatif strictement nécessaire pour faire passer "
            "les tests rouges, sans toucher aux tests."
        ),
        backstory=_load_prompt("codeur"),
        tools=[
            ReadFileTool(),
            ListFilesTool(),
            make_write_file_tool(WHITELIST_CODEUR, "codeur"),
            GitDiffTool(),
        ],
        llm=llm or _build_llm(),
        allow_delegation=False,
        verbose=True,
        max_iter=15,
    )


def build_testeur(llm: LLM | None = None) -> Agent:
    return Agent(
        role="Testeur du crew dev — exécute pytest, ruff, mypy, bandit, pip-audit",
        goal=(
            "Vérifier que le bolt satisfait tous les invariants qualité. "
            "Diagnostiquer sans corriger."
        ),
        backstory=_load_prompt("testeur"),
        tools=[
            ReadFileTool(),
            ListFilesTool(),
            RunPytestTool(),
            RunRuffTool(),
            RunMypyTool(),
            RunBanditTool(),
            RunPipAuditTool(),
        ],
        llm=llm or _build_llm(),
        allow_delegation=False,
        verbose=True,
        max_iter=10,
    )


def build_reviewer(llm: LLM | None = None) -> Agent:
    return Agent(
        role="Reviewer du crew dev — code review statique post-tests-verts",
        goal=(
            "Identifier les écarts à la stack pinnée, les anti-patterns, les risques "
            "sécurité non couverts par bandit. Émettre un verdict typé."
        ),
        backstory=_load_prompt("reviewer"),
        tools=[ReadFileTool(), ListFilesTool(), GitDiffTool()],
        llm=llm or _build_llm(),
        allow_delegation=False,
        verbose=True,
        max_iter=8,
    )


def build_scribe(llm: LLM | None = None) -> Agent:
    return Agent(
        role="Scribe du crew dev — documente le bolt achevé",
        goal=(
            "Produire la trace pédagogique et auditeur-friendly du bolt achevé : "
            "notes, prompts, benchmark, pour_les_developpeurs."
        ),
        backstory=_load_prompt("scribe"),
        tools=[
            ReadFileTool(),
            ListFilesTool(),
            make_write_file_tool(WHITELIST_SCRIBE, "scribe"),
            GitLogTool(),
        ],
        llm=llm or _build_llm(),
        allow_delegation=False,
        verbose=True,
        max_iter=8,
    )
