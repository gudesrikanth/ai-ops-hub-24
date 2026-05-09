"""Qdrant vector store wrapper. Local embedded by default, cloud-ready via env."""
import os
import threading
from functools import lru_cache
from typing import List, Optional

from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, Filter, FieldCondition, MatchValue
from langchain_qdrant import QdrantVectorStore
from langchain_core.documents import Document

from llm import get_embeddings

_VECTOR_DIM = 384  # all-MiniLM-L6-v2
_lock = threading.Lock()


@lru_cache(maxsize=1)
def _client() -> QdrantClient:
    mode = os.getenv("QDRANT_MODE", "local")
    if mode == "cloud" and os.getenv("QDRANT_URL"):
        return QdrantClient(url=os.environ["QDRANT_URL"], api_key=os.getenv("QDRANT_API_KEY"))
    path = os.getenv("QDRANT_PATH", "/app/backend/qdrant_storage")
    os.makedirs(path, exist_ok=True)
    return QdrantClient(path=path)


def get_client() -> QdrantClient:
    return _client()


def ensure_collection(name: str) -> None:
    c = _client()
    with _lock:
        if not c.collection_exists(name):
            c.create_collection(
                collection_name=name,
                vectors_config=VectorParams(size=_VECTOR_DIM, distance=Distance.COSINE),
            )


def get_vectorstore(collection: str = "docs_global") -> QdrantVectorStore:
    ensure_collection(collection)
    return QdrantVectorStore(client=_client(), collection_name=collection, embedding=get_embeddings())


def add_documents(docs: List[Document], collection: str = "docs_global") -> int:
    vs = get_vectorstore(collection)
    vs.add_documents(docs)
    return len(docs)


def similarity_search(query: str, collection: str, k: int = 5,
                      user_filter: Optional[str] = None) -> List[Document]:
    vs = get_vectorstore(collection)
    qfilter = None
    if user_filter:
        qfilter = Filter(must=[FieldCondition(key="metadata.user_id", match=MatchValue(value=user_filter))])
    return vs.similarity_search(query, k=k, filter=qfilter)


def delete_by_doc_id(collection: str, doc_id: str) -> None:
    c = _client()
    if not c.collection_exists(collection):
        return
    c.delete(
        collection_name=collection,
        points_selector=Filter(must=[FieldCondition(key="metadata.doc_id", match=MatchValue(value=doc_id))]),
    )
