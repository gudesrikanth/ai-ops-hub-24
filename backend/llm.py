"""LLM and embeddings factories (Groq + HuggingFace)."""
import os
from functools import lru_cache
from typing import Optional

from langchain_groq import ChatGroq
from langchain_huggingface import HuggingFaceEmbeddings

GROQ_DEFAULT = os.getenv("GROQ_MODEL_DEFAULT", "llama-3.3-70b-versatile")
GROQ_FAST = os.getenv("GROQ_MODEL_FAST", "llama-3.1-8b-instant")


def get_llm(model: Optional[str] = None, temperature: float = 0.2, streaming: bool = True) -> ChatGroq:
    """Return a ChatGroq instance."""
    return ChatGroq(
        model=model or GROQ_DEFAULT,
        temperature=temperature,
        groq_api_key=os.getenv("GROQ_API_KEY"),
        streaming=streaming,
    )


def resolve_model(name: Optional[str]) -> str:
    if not name:
        return GROQ_DEFAULT
    if name in ("fast", "small", "8b"):
        return GROQ_FAST
    if name in ("default", "large", "70b"):
        return GROQ_DEFAULT
    return name


@lru_cache(maxsize=1)
def get_embeddings() -> HuggingFaceEmbeddings:
    return HuggingFaceEmbeddings(
        model_name=os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"),
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True},
    )
