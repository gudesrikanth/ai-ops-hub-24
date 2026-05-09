"""AI Ops Assistant – LangGraph ReAct agent with tools (log analyzer, runbook, infra advisor)."""
import time
from typing import List, Optional

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from pydantic import BaseModel

try:
    from langchain.agents import create_agent  # langchain v1+
except Exception:  # pragma: no cover - fallback for older langgraph
    from langgraph.prebuilt import create_react_agent as create_agent  # type: ignore

from auth import User, get_current_user
from llm import get_llm, resolve_model
from services.aiops_agent import (
    SYSTEM_PROMPT,
    TOOLS,
    extract_tool_calls,
    extract_tool_result,
    iter_step_messages,
)
from utils import (
    add_message,
    load_history,
    log_request,
    sse_event,
    upsert_thread,
)

router = APIRouter(prefix="/api/aiops", tags=["aiops"])


SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "X-Accel-Buffering": "no",
    "Connection": "keep-alive",
}


class AIOpsBody(BaseModel):
    message: str
    thread_id: Optional[str] = None
    model: Optional[str] = None


async def _build_message_history(thread_id: str, current_message: str) -> List:
    history = await load_history(thread_id, limit=10)
    msgs: List = [SystemMessage(content=SYSTEM_PROMPT)]
    # Exclude the most recent user message we already persisted to avoid duplication
    for h in history[:-1]:
        if h["role"] == "user":
            msgs.append(HumanMessage(content=h["content"]))
        else:
            msgs.append(AIMessage(content=h["content"]))
    msgs.append(HumanMessage(content=current_message))
    return msgs


def _build_agent(model_name: str):
    llm = get_llm(model=model_name, temperature=0.2, streaming=False)
    try:
        return create_agent(llm, tools=TOOLS)
    except TypeError:  # pragma: no cover - older API
        from langgraph.prebuilt import create_react_agent
        return create_react_agent(llm, tools=TOOLS)


async def _process_message(node: str, msg, state):
    """Yield SSE events for a single message produced during a graph step.

    `state` is a mutable dict tracking running state (final_text, tool_calls).
    Returns a list of SSE event byte payloads to emit.
    """
    events: List[bytes] = []
    if isinstance(msg, AIMessage):
        for info in extract_tool_calls(msg):
            state["tool_calls"].append(info)
            events.append(sse_event({"node": node, "tool_call": info}, event="tool_call"))
        if msg.content:
            state["final_text"] = msg.content
            events.append(sse_event({"node": node, "delta": msg.content}, event="token"))
    elif isinstance(msg, ToolMessage):
        events.append(sse_event(
            {"node": node, "tool_result": extract_tool_result(msg)},
            event="tool_result",
        ))
    return events


def _stream_generator(*, agent, msgs, user, thread_id: str, model_name: str):
    """Return an async generator that yields SSE bytes for the agent run."""

    async def gen():
        t0 = time.time()
        state = {"final_text": "", "tool_calls": []}
        try:
            yield sse_event({"thread_id": thread_id, "model": model_name}, event="meta")
            async for step in agent.astream({"messages": msgs}, stream_mode="updates"):
                for node, msg in iter_step_messages(step):
                    for ev in await _process_message(node, msg, state):
                        yield ev
            await add_message(
                thread_id=thread_id, user_id=user.id, role="assistant",
                content=state["final_text"] or "", module="aiops",
                meta={"model": model_name, "tool_calls": state["tool_calls"]},
            )
            await log_request(
                user_id=user.id, module="aiops", model=model_name,
                latency_ms=int((time.time() - t0) * 1000), thread_id=thread_id,
                extra={"tool_calls": len(state["tool_calls"])},
            )
            yield sse_event({"thread_id": thread_id}, event="done")
        except Exception as e:  # noqa: BLE001
            yield sse_event({"error": str(e)}, event="error")
            await log_request(
                user_id=user.id, module="aiops", model=model_name, status="error",
                error=str(e), thread_id=thread_id,
            )

    return gen()


@router.post("/chat")
async def aiops_chat(body: AIOpsBody, user: User = Depends(get_current_user)):
    model_name = resolve_model(body.model)
    thread_id = await upsert_thread(
        user_id=user.id,
        module="aiops",
        thread_id=body.thread_id,
        title=body.message[:60] if not body.thread_id else None,
    )
    await add_message(
        thread_id=thread_id, user_id=user.id, role="user",
        content=body.message, module="aiops",
    )
    msgs = await _build_message_history(thread_id, body.message)
    agent = _build_agent(model_name)
    return StreamingResponse(
        _stream_generator(agent=agent, msgs=msgs, user=user, thread_id=thread_id, model_name=model_name),
        media_type="text/event-stream",
        headers=SSE_HEADERS,
    )
