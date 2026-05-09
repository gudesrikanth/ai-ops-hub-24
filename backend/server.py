"""FastAPI server entrypoint – AI Ops Hub."""
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

from dotenv import load_dotenv

ROOT: Path = Path(__file__).parent
load_dotenv(ROOT / ".env")

# Bootstrap LangSmith BEFORE importing any LangChain modules
from observability import setup_langsmith  # noqa: E402
_LANGSMITH_ON: bool = setup_langsmith()

from fastapi import APIRouter, FastAPI  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from starlette.middleware.sessions import SessionMiddleware  # noqa: E402

from auth import router as auth_router  # noqa: E402
from db import ensure_indexes  # noqa: E402
from routers.aiops import router as aiops_router  # noqa: E402
from routers.architecture import router as arch_router  # noqa: E402
from routers.coding import router as coding_router  # noqa: E402
from routers.documents import router as docs_router  # noqa: E402
from routers.observability import router as observability_router  # noqa: E402
from routers.resume import router as resume_router  # noqa: E402
from routers.threads import router as threads_router  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger: logging.Logger = logging.getLogger("ai-ops-hub")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    try:
        await ensure_indexes()
    except Exception as e:  # noqa: BLE001
        logger.warning("Index creation skipped: %s", e)
    logger.info("AI Ops Hub backend started. LangSmith tracing: %s", _LANGSMITH_ON)
    yield


app: FastAPI = FastAPI(title="AI Ops Hub", version="1.0", lifespan=lifespan)

# Session middleware (required by Authlib OAuth flow)
app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ.get("JWT_SECRET_KEY", "change-me"),
    same_site="lax",
    https_only=False,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.environ.get("CORS_ORIGINS", "*").split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router: APIRouter = APIRouter(prefix="/api")


@api_router.get("/")
async def root() -> dict:
    return {"app": "AI Ops Hub", "status": "ok", "langsmith": _LANGSMITH_ON}


@api_router.get("/health")
async def health() -> dict:
    return {"ok": True}


app.include_router(api_router)
app.include_router(auth_router)
app.include_router(resume_router)
app.include_router(coding_router)
app.include_router(arch_router)
app.include_router(docs_router)
app.include_router(aiops_router)
app.include_router(threads_router)
app.include_router(observability_router)
