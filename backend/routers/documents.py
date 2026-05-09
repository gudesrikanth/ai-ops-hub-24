"""Document Q&A – upload PDFs/DOCX -> Qdrant -> streaming RAG with citations."""
import asyncio
import time
from typing import Optional, List

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

from auth import get_current_user, User
from llm import get_llm, resolve_model
from utils import parse_uploaded_file, sse_event, upsert_thread, add_message, load_history, log_request, new_id, now_iso
from vectorstore import add_documents as vs_add, similarity_search, delete_by_doc_id
from db import documents as docs_coll

router = APIRouter(prefix="/api/documents", tags=["documents"])


def _user_collection(user_id: str) -> str:
    safe = user_id.replace("-", "")[:20]
    return f"docs_{safe}"


@router.post("/upload")
async def upload(
    user: User = Depends(get_current_user),
    file: UploadFile = File(...),
):
    text = await parse_uploaded_file(file)
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from uploaded file")

    doc_id = new_id()
    splitter = RecursiveCharacterTextSplitter(chunk_size=900, chunk_overlap=120)
    chunks = splitter.split_text(text)
    docs: List[Document] = []
    for i, c in enumerate(chunks):
        docs.append(Document(
            page_content=c,
            metadata={
                "doc_id": doc_id,
                "user_id": user.id,
                "file_name": file.filename,
                "chunk": i,
            },
        ))
    n = vs_add(docs, collection=_user_collection(user.id))
    rec = {
        "_id": doc_id,
        "user_id": user.id,
        "file_name": file.filename,
        "chunks": n,
        "chars": len(text),
        "created_at": now_iso(),
        "status": "indexed",
    }
    await docs_coll.insert_one(rec)
    await log_request(user_id=user.id, module="documents", model="embeddings", status="ok", extra={"chunks": n})
    return {"id": doc_id, "file_name": file.filename, "chunks": n, "chars": len(text)}


@router.get("/list")
async def list_docs(user: User = Depends(get_current_user)):
    cur = docs_coll.find({"user_id": user.id}).sort("created_at", -1).limit(100)
    items = []
    async for d in cur:
        items.append({
            "id": d["_id"],
            "file_name": d.get("file_name"),
            "chunks": d.get("chunks", 0),
            "chars": d.get("chars", 0),
            "created_at": d.get("created_at"),
            "status": d.get("status", "indexed"),
        })
    return {"items": items}


@router.delete("/{doc_id}")
async def delete_doc(doc_id: str, user: User = Depends(get_current_user)):
    rec = await docs_coll.find_one({"_id": doc_id, "user_id": user.id})
    if not rec:
        raise HTTPException(status_code=404, detail="Not found")
    delete_by_doc_id(_user_collection(user.id), doc_id)
    await docs_coll.delete_one({"_id": doc_id})
    return {"ok": True}


class AskBody(BaseModel):
    question: str
    thread_id: Optional[str] = None
    model: Optional[str] = None
    top_k: int = 4


_RAG_PROMPT = ChatPromptTemplate.from_messages([
    ("system",
     "You are a precise assistant that answers ONLY using the provided context. "
     "If the context is insufficient, say so. Cite chunks like [1], [2] referencing the numbered sources."),
    ("user", "Context:\n{context}\n\nQuestion: {question}\n\nAnswer with citations:"),
])


@router.post("/ask")
async def ask(body: AskBody, user: User = Depends(get_current_user)):
    model_name = resolve_model(body.model)
    thread_id = await upsert_thread(
        user_id=user.id, module="documents", thread_id=body.thread_id,
        title=body.question[:60] if not body.thread_id else None,
    )
    await add_message(thread_id=thread_id, user_id=user.id, role="user",
                     content=body.question, module="documents")

    # Retrieve
    coll = _user_collection(user.id)
    try:
        hits = similarity_search(body.question, collection=coll, k=body.top_k)
    except Exception:
        hits = []

    # Build context
    context_lines = []
    citations = []
    for i, d in enumerate(hits, start=1):
        meta = d.metadata or {}
        context_lines.append(f"[{i}] {d.page_content}")
        citations.append({
            "index": i,
            "doc_id": meta.get("doc_id"),
            "file_name": meta.get("file_name"),
            "chunk": meta.get("chunk"),
            "text": d.page_content[:400],
        })
    context_text = "\n\n".join(context_lines) or "No documents indexed yet."

    llm = get_llm(model=model_name, temperature=0.1, streaming=True)
    chain = _RAG_PROMPT | llm

    async def gen():
        t0 = time.time()
        full = []
        try:
            yield sse_event({"thread_id": thread_id, "model": model_name, "citations": citations}, event="meta")
            async for chunk in chain.astream({"context": context_text, "question": body.question}):
                if chunk.content:
                    full.append(chunk.content)
                    yield sse_event({"delta": chunk.content}, event="token")
            text = "".join(full)
            await add_message(thread_id=thread_id, user_id=user.id, role="assistant",
                              content=text, module="documents",
                              meta={"model": model_name, "citations": citations})
            await log_request(user_id=user.id, module="documents", model=model_name,
                              latency_ms=int((time.time() - t0) * 1000), thread_id=thread_id)
            yield sse_event({"thread_id": thread_id}, event="done")
        except Exception as e:
            yield sse_event({"error": str(e)}, event="error")
            await log_request(user_id=user.id, module="documents", model=model_name, status="error",
                              error=str(e), thread_id=thread_id)

    return StreamingResponse(gen(), media_type="text/event-stream", headers={
        "Cache-Control": "no-cache",
        "X-Accel-Buffering": "no",
        "Connection": "keep-alive",
    })
