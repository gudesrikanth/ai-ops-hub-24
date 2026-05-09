"""Threads & messages CRUD per user across modules."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from auth import get_current_user, User
from db import threads, messages

router = APIRouter(prefix="/api/threads", tags=["threads"])


@router.get("/")
async def list_threads(user: User = Depends(get_current_user), module: Optional[str] = None,
                       limit: int = 50):
    q = {"user_id": user.id}
    if module:
        q["module"] = module
    cur = threads.find(q).sort("updated_at", -1).limit(limit)
    items = []
    async for t in cur:
        items.append({
            "id": t["_id"],
            "module": t.get("module"),
            "title": t.get("title", "Untitled"),
            "created_at": t.get("created_at"),
            "updated_at": t.get("updated_at"),
        })
    return {"items": items}


@router.get("/{thread_id}")
async def get_thread(thread_id: str, user: User = Depends(get_current_user)):
    t = await threads.find_one({"_id": thread_id, "user_id": user.id})
    if not t:
        raise HTTPException(status_code=404, detail="Thread not found")
    cur = messages.find({"thread_id": thread_id}).sort("created_at", 1)
    msgs = []
    async for m in cur:
        msgs.append({
            "id": m["_id"],
            "role": m.get("role"),
            "content": m.get("content"),
            "created_at": m.get("created_at"),
            "meta": m.get("meta", {}),
        })
    return {
        "id": t["_id"],
        "module": t.get("module"),
        "title": t.get("title"),
        "created_at": t.get("created_at"),
        "updated_at": t.get("updated_at"),
        "messages": msgs,
    }


@router.delete("/{thread_id}")
async def delete_thread(thread_id: str, user: User = Depends(get_current_user)):
    res = await threads.delete_one({"_id": thread_id, "user_id": user.id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Thread not found")
    await messages.delete_many({"thread_id": thread_id})
    return {"ok": True}
