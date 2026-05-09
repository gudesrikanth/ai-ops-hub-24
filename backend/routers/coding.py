"""AI Coding Assistant – streaming chat with conversational memory."""
import asyncio
import time
from typing import Optional, List

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage

from auth import get_current_user, User
from llm import get_llm, resolve_model
from utils import upsert_thread, add_message, load_history, log_request, sse_event

router = APIRouter(prefix="/api/coding", tags=["coding"])


SYSTEM_PROMPT = (
    "You are an elite AI coding assistant. You help engineers review, refactor, debug, and write code.\n"
    "- Always be concise and direct.\n"
    "- Prefer modern idioms and best practices.\n"
    "- When showing code, use proper markdown fenced blocks with language tags.\n"
    "- Cite line numbers when reviewing pasted code.\n"
    "- If the user pastes code, analyze it carefully before responding."
)


class CodingChatBody(BaseModel):
    message: str
    code: Optional[str] = None
    language: Optional[str] = None
    thread_id: Optional[str] = None
    model: Optional[str] = None


@router.post("/chat")
async def chat_stream(body: CodingChatBody, user: User = Depends(get_current_user)):
    model_name = resolve_model(body.model)
    thread_id = await upsert_thread(
        user_id=user.id, module="coding", thread_id=body.thread_id,
        title=(body.message[:60] if not body.thread_id else None),
    )
    user_content = body.message
    if body.code:
        lang = body.language or ""
        user_content += f"\n\n```{lang}\n{body.code}\n```"

    history = await load_history(thread_id, limit=20)
    msgs: List = [SystemMessage(content=SYSTEM_PROMPT)]
    for h in history:
        if h["role"] == "user":
            msgs.append(HumanMessage(content=h["content"]))
        else:
            msgs.append(AIMessage(content=h["content"]))
    msgs.append(HumanMessage(content=user_content))
    await add_message(thread_id=thread_id, user_id=user.id, role="user",
                     content=user_content, module="coding")

    llm = get_llm(model=model_name, temperature=0.2, streaming=True)

    async def gen():
        t0 = time.time()
        full = []
        try:
            yield sse_event({"thread_id": thread_id, "model": model_name}, event="meta")
            async for chunk in llm.astream(msgs):
                if chunk.content:
                    full.append(chunk.content)
                    yield sse_event({"delta": chunk.content}, event="token")
            text = "".join(full)
            await add_message(thread_id=thread_id, user_id=user.id, role="assistant",
                              content=text, module="coding", meta={"model": model_name})
            await log_request(user_id=user.id, module="coding", model=model_name,
                              latency_ms=int((time.time() - t0) * 1000), thread_id=thread_id)
            yield sse_event({"thread_id": thread_id}, event="done")
        except Exception as e:
            yield sse_event({"error": str(e)}, event="error")
            await log_request(user_id=user.id, module="coding", model=model_name, status="error",
                              error=str(e), thread_id=thread_id)

    return StreamingResponse(gen(), media_type="text/event-stream", headers={
        "Cache-Control": "no-cache",
        "X-Accel-Buffering": "no",
        "Connection": "keep-alive",
    })
