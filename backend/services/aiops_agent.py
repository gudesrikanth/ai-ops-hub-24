"""AI Ops agent helpers – tools, system prompt, and SSE event extraction.

Kept here so the FastAPI router stays thin.
"""
import json
from typing import Any, Iterable, List

from langchain_core.messages import AIMessage, ToolMessage
from langchain_core.tools import tool


@tool
def log_analyzer(logs: str) -> str:
    """Analyze a block of application/server logs.

    Pass the raw log text. Returns extracted error patterns, frequent issues,
    and timestamps of interest as a JSON string.
    """
    if not logs or len(logs) < 5:
        return "No logs provided."
    lines = logs.splitlines()
    errors = [ln for ln in lines if any(t in ln.upper() for t in ("ERROR", "FATAL", "EXCEPTION"))]
    warns = [ln for ln in lines if "WARN" in ln.upper()]
    summary = {
        "total_lines": len(lines),
        "errors": len(errors),
        "warnings": len(warns),
        "sample_errors": errors[:5],
        "sample_warnings": warns[:3],
    }
    return json.dumps(summary, indent=2)


@tool
def runbook_generator(incident_summary: str, system: str) -> str:
    """Generate a step-by-step incident response runbook.

    Args:
        incident_summary: short description of the incident.
        system: target system, e.g. ``kubernetes``, ``mongodb``, ``fastapi``.
    """
    return json.dumps(
        {
            "incident": incident_summary[:200],
            "system": system,
            "steps": [
                "Acknowledge alert and create incident channel",
                f"Run health checks for {system} (kubectl get pods / mongosh ping / curl /health)",
                "Check recent deploys and rollbacks if needed",
                "Inspect logs around timestamp window",
                "Identify scope (single host vs cluster-wide)",
                "Apply mitigation: scale up, restart faulty pods, failover replica",
                "Verify fix with synthetic tests",
                "Open postmortem ticket",
            ],
        },
        indent=2,
    )


_INFRA_RULES = {
    "k8s": [
        "Set resource requests/limits",
        "Use HPA + cluster autoscaler",
        "Liveness/Readiness probes everywhere",
    ],
    "db": [
        "Connection pooling",
        "Read replicas for hot reads",
        "Backups + PITR tested",
    ],
    "obs": [
        "Logs structured JSON",
        "Metrics with cardinality discipline",
        "Distributed tracing on edge",
    ],
    "sec": [
        "Least privilege IAM",
        "Secrets in vault, rotated",
        "mTLS between services",
    ],
}

_INFRA_ALIASES = {
    "k8s": ("k8s", "kubernetes"),
    "db": ("db", "database"),
    "obs": ("obs", "observ"),
    "sec": ("sec", "secur"),
}


def _match_infra_categories(question: str) -> List[str]:
    q = (question or "").lower()
    matched: List[str] = []
    for key, aliases in _INFRA_ALIASES.items():
        if any(a in q for a in aliases):
            matched.append(key)
    return matched


@tool
def infra_advisor(question: str) -> str:
    """Provide infrastructure best-practice advice for cloud/k8s/db/observability.

    Pass a focused question and receive a JSON list of recommendations.
    """
    matched = _match_infra_categories(question)
    if matched:
        recs: List[str] = []
        for key in matched:
            recs.extend(_INFRA_RULES[key])
    else:
        recs = sum(_INFRA_RULES.values(), [])
    return json.dumps({"question": question, "recommendations": recs[:8]}, indent=2)


SYSTEM_PROMPT: str = (
    "You are an expert AI Ops / SRE assistant. You triage incidents and design runbooks.\n"
    "You have these tools:\n"
    "- log_analyzer(logs): summarize logs and find errors\n"
    "- runbook_generator(incident_summary, system): produce stepwise runbooks\n"
    "- infra_advisor(question): get best-practice advice\n"
    "Use tools when helpful. Always finish with a clear, actionable answer using markdown."
)

TOOLS = [log_analyzer, runbook_generator, infra_advisor]


def extract_tool_calls(message: AIMessage) -> List[dict]:
    """Return a list of {id,name,args} dicts for any tool calls on an AIMessage."""
    tool_calls = getattr(message, "tool_calls", None) or []
    return [
        {"id": tc.get("id"), "name": tc.get("name"), "args": tc.get("args")}
        for tc in tool_calls
    ]


def extract_tool_result(message: ToolMessage) -> dict:
    """Return a serialisable {tool_call_id,name,output} dict for a ToolMessage."""
    output = message.content if isinstance(message.content, str) else str(message.content)
    return {
        "tool_call_id": getattr(message, "tool_call_id", None),
        "name": getattr(message, "name", None),
        "output": output[:4000],
    }


def iter_step_messages(step: Any) -> Iterable[tuple[str, Any]]:
    """Yield (node_name, message) pairs from a single LangGraph stream-update event."""
    if not isinstance(step, dict):
        return []
    pairs: List[tuple[str, Any]] = []
    for node, payload in step.items():
        if not isinstance(payload, dict):
            continue
        for msg in payload.get("messages", []) or []:
            pairs.append((node, msg))
    return pairs
