"""Architecture Reviewer – multi-dimensional review of described systems."""
import time
import json
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from langchain_core.prompts import ChatPromptTemplate

from auth import get_current_user, User
from llm import get_llm, resolve_model
from utils import log_request, new_id, now_iso
from db import arch_reviews

router = APIRouter(prefix="/api/architecture", tags=["architecture"])


class ReviewBody(BaseModel):
    description: str
    context: Optional[str] = None
    model: Optional[str] = None


_PROMPT = ChatPromptTemplate.from_messages([
    ("system", (
        "You are a principal software architect. Review the system description and produce a multi-dimensional review.\n"
        "Output ONLY valid JSON with this schema:\n"
        "{{\n"
        "  \"overview\": str,\n"
        "  \"strengths\": [str],\n"
        "  \"risks\": [str],\n"
        "  \"scalability\": {{\"score\": 1-10, \"findings\": [{{\"severity\": \"low|med|high\", \"text\": str}}]}},\n"
        "  \"security\": {{\"score\": 1-10, \"findings\": [{{\"severity\": str, \"text\": str}}]}},\n"
        "  \"reliability\": {{\"score\": 1-10, \"findings\": [{{\"severity\": str, \"text\": str}}]}},\n"
        "  \"cost\": {{\"score\": 1-10, \"findings\": [{{\"severity\": str, \"text\": str}}]}},\n"
        "  \"best_practices\": [{{\"category\": str, \"recommendation\": str}}],\n"
        "  \"recommended_actions\": [str]\n"
        "}}\n"
    )),
    ("user", "System description:\n{desc}\n\nAdditional context:\n{ctx}"),
])


def _safe_json(text: str, default):
    text = (text or "").strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:]
    try:
        return json.loads(text)
    except Exception:
        i, j = text.find("{"), text.rfind("}")
        if i != -1 and j > i:
            try:
                return json.loads(text[i:j + 1])
            except Exception:
                pass
        return default


@router.post("/review")
async def review(body: ReviewBody, user: User = Depends(get_current_user)):
    t0 = time.time()
    model_name = resolve_model(body.model)
    llm = get_llm(model=model_name, temperature=0.2)
    chain = _PROMPT | llm
    r = await chain.ainvoke({"desc": body.description[:6000], "ctx": (body.context or "")[:2000]})
    parsed = _safe_json(r.content, {"overview": r.content, "strengths": [], "risks": []})
    rec = {
        "_id": new_id(),
        "user_id": user.id,
        "description": body.description[:1000],
        "result": parsed,
        "model": model_name,
        "created_at": now_iso(),
    }
    await arch_reviews.insert_one(rec)
    await log_request(user_id=user.id, module="architecture", model=model_name,
                      latency_ms=int((time.time() - t0) * 1000))
    return {"id": rec["_id"], "result": parsed, "model": model_name}


@router.get("/history")
async def history(user: User = Depends(get_current_user)):
    cur = arch_reviews.find({"user_id": user.id}).sort("created_at", -1).limit(20)
    items = []
    async for r in cur:
        items.append({
            "id": r["_id"],
            "summary": (r.get("result") or {}).get("overview", "")[:140],
            "created_at": r.get("created_at"),
        })
    return {"items": items}
