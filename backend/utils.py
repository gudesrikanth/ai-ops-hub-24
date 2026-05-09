"""Common utilities: SSE streaming helpers, file parsing, request logging."""
import asyncio
import json
import os
import time
import uuid
from datetime import datetime, timezone
from typing import AsyncIterator, Dict, Any, Optional, List

from fastapi import UploadFile
from pypdf import PdfReader
from docx import Document as DocxDocument

from db import requests_log, threads, messages


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


def sse_event(data: Any, event: Optional[str] = None) -> bytes:
    payload = json.dumps(data, default=str)
    out = ""
    if event:
        out += f"event: {event}\n"
    out += f"data: {payload}\n\n"
    return out.encode("utf-8")


async def heartbeat(interval: float = 15.0) -> AsyncIterator[bytes]:
    while True:
        await asyncio.sleep(interval)
        yield b": ping\n\n"


async def parse_uploaded_file(file: UploadFile) -> str:
    """Return the plain text contents of an uploaded PDF/DOCX/TXT/MD file."""
    suffix = (os.path.splitext(file.filename or "")[1] or "").lower()
    raw = await file.read()
    if suffix == ".pdf":
        from io import BytesIO
        reader = PdfReader(BytesIO(raw))
        return "\n".join((p.extract_text() or "") for p in reader.pages)
    if suffix in (".docx",):
        from io import BytesIO
        doc = DocxDocument(BytesIO(raw))
        return "\n".join(p.text for p in doc.paragraphs)
    if suffix in (".txt", ".md", ".log", ".json", ".yaml", ".yml", "."):
        try:
            return raw.decode("utf-8", errors="ignore")
        except Exception:
            return raw.decode("latin-1", errors="ignore")
    # default: try utf-8
    return raw.decode("utf-8", errors="ignore")


async def log_request(*, user_id: str, module: str, model: str, status: str = "ok",
                     latency_ms: int = 0, tokens: int = 0, error: Optional[str] = None,
                     thread_id: Optional[str] = None, extra: Optional[dict] = None) -> None:
    doc = {
        "_id": new_id(),
        "user_id": user_id,
        "module": module,
        "model": model,
        "status": status,
        "latency_ms": latency_ms,
        "tokens": tokens,
        "error": error,
        "thread_id": thread_id,
        "created_at": now_iso(),
        "extra": extra or {},
    }
    try:
        await requests_log.insert_one(doc)
    except Exception:
        pass


async def upsert_thread(*, user_id: str, module: str, thread_id: Optional[str] = None,
                       title: Optional[str] = None) -> str:
    tid = thread_id or new_id()
    iso = now_iso()
    existing = await threads.find_one({"_id": tid})
    if existing:
        await threads.update_one({"_id": tid}, {"$set": {"updated_at": iso, "title": title or existing.get("title", "")}})
    else:
        await threads.insert_one({
            "_id": tid,
            "user_id": user_id,
            "module": module,
            "title": title or "New conversation",
            "created_at": iso,
            "updated_at": iso,
        })
    return tid


async def add_message(*, thread_id: str, user_id: str, role: str, content: str,
                     module: str, meta: Optional[dict] = None) -> str:
    mid = new_id()
    iso = now_iso()
    await messages.insert_one({
        "_id": mid,
        "thread_id": thread_id,
        "user_id": user_id,
        "module": module,
        "role": role,
        "content": content,
        "meta": meta or {},
        "created_at": iso,
    })
    await threads.update_one({"_id": thread_id}, {"$set": {"updated_at": iso}})
    return mid


async def load_history(thread_id: str, limit: int = 30) -> List[dict]:
    cursor = messages.find({"thread_id": thread_id}).sort("created_at", 1).limit(limit)
    out = []
    async for m in cursor:
        out.append({"role": m["role"], "content": m["content"], "created_at": m["created_at"]})
    return out
