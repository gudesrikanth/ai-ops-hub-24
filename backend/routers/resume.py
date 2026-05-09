"""Resume Optimizer router. Multi-step LangGraph flow."""
import time
import json
from typing import Optional, TypedDict, Annotated, List
from operator import add

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from langchain_core.messages import HumanMessage, SystemMessage, BaseMessage
from langchain_core.prompts import ChatPromptTemplate
from langgraph.graph import StateGraph, START, END

from auth import get_current_user, User
from llm import get_llm, resolve_model
from utils import parse_uploaded_file, log_request, new_id, now_iso
from db import resumes

router = APIRouter(prefix="/api/resume", tags=["resume"])


class ResumeState(TypedDict):
    resume_text: str
    jd_text: str
    extracted: dict
    score: dict
    keywords: dict
    suggestions: list
    final: dict


_extract_prompt = ChatPromptTemplate.from_messages([
    ("system", "Extract structured information from a resume. Return ONLY valid JSON, no commentary."),
    ("user", "Resume:\n{resume}\n\nJD:\n{jd}\n\nReturn JSON with keys: candidate_name, current_role, years_experience, top_skills (list), tools (list), education (list)."),
])

_score_prompt = ChatPromptTemplate.from_messages([
    ("system", "You are an ATS scoring engine. Score the resume against the JD on dimensions and return ONLY valid JSON."),
    ("user", "Resume:\n{resume}\n\nJD:\n{jd}\n\nReturn JSON: {{\"overall\": int 0-100, \"keywords\": int, \"experience_match\": int, \"skills_match\": int, \"role_match\": int, \"summary\": str}}."),
])

_keywords_prompt = ChatPromptTemplate.from_messages([
    ("system", "Find missing/weak keywords. Return ONLY valid JSON."),
    ("user", "Resume:\n{resume}\n\nJD:\n{jd}\n\nReturn JSON: {{\"matched\": [str], \"missing\": [str], \"weak\": [str]}}. Each list <=15 items."),
])

_rewrite_prompt = ChatPromptTemplate.from_messages([
    ("system", "You produce 5-7 actionable bullet rewrite suggestions to improve resume match to JD. Return ONLY valid JSON list."),
    ("user", "Resume:\n{resume}\n\nJD:\n{jd}\n\nReturn JSON: [{{\"original\": str (or empty), \"improved\": str, \"why\": str}}, ...]."),
])


def _safe_json(text: str, default):
    text = (text or "").strip()
    # Strip code fences
    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:]
    try:
        return json.loads(text)
    except Exception:
        # try to find first { .. last } or [ .. ]
        for o, c in (("{", "}"), ("[", "]")):
            i = text.find(o)
            j = text.rfind(c)
            if i != -1 and j != -1 and j > i:
                try:
                    return json.loads(text[i:j + 1])
                except Exception:
                    continue
        return default


def _build_graph(model_name: str):
    llm = get_llm(model=model_name, temperature=0.1)

    async def extract_node(state: ResumeState) -> dict:
        chain = _extract_prompt | llm
        r = await chain.ainvoke({"resume": state["resume_text"][:8000], "jd": state["jd_text"][:4000]})
        return {"extracted": _safe_json(r.content, {})}

    async def score_node(state: ResumeState) -> dict:
        chain = _score_prompt | llm
        r = await chain.ainvoke({"resume": state["resume_text"][:8000], "jd": state["jd_text"][:4000]})
        return {"score": _safe_json(r.content, {"overall": 0})}

    async def keywords_node(state: ResumeState) -> dict:
        chain = _keywords_prompt | llm
        r = await chain.ainvoke({"resume": state["resume_text"][:8000], "jd": state["jd_text"][:4000]})
        return {"keywords": _safe_json(r.content, {"matched": [], "missing": [], "weak": []})}

    async def rewrite_node(state: ResumeState) -> dict:
        chain = _rewrite_prompt | llm
        r = await chain.ainvoke({"resume": state["resume_text"][:8000], "jd": state["jd_text"][:4000]})
        return {"suggestions": _safe_json(r.content, [])}

    async def finalize(state: ResumeState) -> dict:
        return {"final": {
            "extracted": state.get("extracted", {}),
            "score": state.get("score", {}),
            "keywords": state.get("keywords", {}),
            "suggestions": state.get("suggestions", []),
        }}

    g = StateGraph(ResumeState)
    g.add_node("extract", extract_node)
    g.add_node("score", score_node)
    g.add_node("keywords", keywords_node)
    g.add_node("rewrite", rewrite_node)
    g.add_node("finalize", finalize)
    g.add_edge(START, "extract")
    g.add_edge("extract", "score")
    g.add_edge("score", "keywords")
    g.add_edge("keywords", "rewrite")
    g.add_edge("rewrite", "finalize")
    g.add_edge("finalize", END)
    return g.compile()


@router.post("/optimize")
async def optimize_resume(
    user: User = Depends(get_current_user),
    resume: UploadFile = File(...),
    job_description: str = Form(...),
    model: Optional[str] = Form(default=None),
):
    t0 = time.time()
    text = await parse_uploaded_file(resume)
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from uploaded file")
    model_name = resolve_model(model)
    graph = _build_graph(model_name)
    out = await graph.ainvoke({
        "resume_text": text,
        "jd_text": job_description,
        "extracted": {},
        "score": {},
        "keywords": {},
        "suggestions": [],
        "final": {},
    })
    final = out["final"]
    rec = {
        "_id": new_id(),
        "user_id": user.id,
        "file_name": resume.filename,
        "jd_excerpt": job_description[:400],
        "result": final,
        "model": model_name,
        "created_at": now_iso(),
    }
    await resumes.insert_one(rec)
    latency = int((time.time() - t0) * 1000)
    await log_request(user_id=user.id, module="resume", model=model_name, latency_ms=latency)
    return {"id": rec["_id"], "result": final, "file_name": resume.filename, "model": model_name, "latency_ms": latency}


@router.get("/history")
async def history(user: User = Depends(get_current_user)):
    cur = resumes.find({"user_id": user.id}).sort("created_at", -1).limit(20)
    items = []
    async for r in cur:
        items.append({
            "id": r["_id"],
            "file_name": r.get("file_name"),
            "created_at": r.get("created_at"),
            "score": (r.get("result") or {}).get("score", {}).get("overall"),
        })
    return {"items": items}
