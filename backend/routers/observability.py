"""Observability – in-app stats + LangSmith link."""
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends

from auth import get_current_user, User
from db import requests_log, threads, documents
from observability import langsmith_dashboard_url

router = APIRouter(prefix="/api/observability", tags=["observability"])


@router.get("/summary")
async def summary(user: User = Depends(get_current_user)):
    # Counters
    now = datetime.now(timezone.utc)
    since = (now - timedelta(days=7)).isoformat()

    total_requests = await requests_log.count_documents({"user_id": user.id})
    requests_7d = await requests_log.count_documents({"user_id": user.id, "created_at": {"$gte": since}})
    error_count = await requests_log.count_documents({"user_id": user.id, "status": "error"})
    threads_total = await threads.count_documents({"user_id": user.id})
    docs_total = await documents.count_documents({"user_id": user.id})

    # Per-module breakdown
    pipeline = [
        {"$match": {"user_id": user.id}},
        {"$group": {"_id": "$module", "count": {"$sum": 1},
                     "avg_latency": {"$avg": "$latency_ms"},
                     "errors": {"$sum": {"$cond": [{"$eq": ["$status", "error"]}, 1, 0]}}}},
        {"$sort": {"count": -1}},
    ]
    by_module = []
    async for r in requests_log.aggregate(pipeline):
        by_module.append({
            "module": r["_id"],
            "count": r["count"],
            "avg_latency_ms": int(r.get("avg_latency") or 0),
            "errors": r.get("errors", 0),
        })

    # Time series (last 7 days bucketed by date)
    cur = requests_log.find({"user_id": user.id, "created_at": {"$gte": since}}).sort("created_at", 1)
    by_day_map = {}
    async for d in cur:
        day = (d.get("created_at") or "")[:10]
        rec = by_day_map.setdefault(day, {"day": day, "count": 0, "latency_sum": 0, "latency_n": 0, "errors": 0})
        rec["count"] += 1
        if d.get("latency_ms"):
            rec["latency_sum"] += d["latency_ms"]
            rec["latency_n"] += 1
        if d.get("status") == "error":
            rec["errors"] += 1
    series = []
    for day in sorted(by_day_map.keys()):
        r = by_day_map[day]
        avg = int(r["latency_sum"] / r["latency_n"]) if r["latency_n"] else 0
        series.append({"day": r["day"], "requests": r["count"], "avg_latency_ms": avg, "errors": r["errors"]})

    return {
        "kpis": {
            "total_requests": total_requests,
            "requests_7d": requests_7d,
            "errors": error_count,
            "threads": threads_total,
            "documents": docs_total,
        },
        "by_module": by_module,
        "series_7d": series,
        "langsmith_url": langsmith_dashboard_url(),
    }


@router.get("/recent")
async def recent(user: User = Depends(get_current_user), limit: int = 20):
    cur = requests_log.find({"user_id": user.id}).sort("created_at", -1).limit(limit)
    items = []
    async for r in cur:
        items.append({
            "id": r["_id"],
            "module": r.get("module"),
            "model": r.get("model"),
            "status": r.get("status"),
            "latency_ms": r.get("latency_ms"),
            "error": r.get("error"),
            "created_at": r.get("created_at"),
        })
    return {"items": items}
