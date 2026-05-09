"""LangSmith observability bootstrap. Imports must run before any LangChain modules."""
import os


def setup_langsmith() -> bool:
    """Wire LangSmith env vars if API key is present.

    Returns True if tracing is enabled, False otherwise.
    """
    api_key = os.getenv("LANGCHAIN_API_KEY") or os.getenv("LANGSMITH_API_KEY")
    if not api_key:
        return False
    project = os.getenv("LANGCHAIN_PROJECT") or os.getenv("LANGSMITH_PROJECT") or "ai-ops-hub"
    endpoint = os.getenv("LANGCHAIN_ENDPOINT", "https://api.smith.langchain.com")

    os.environ["LANGCHAIN_TRACING_V2"] = "true"
    os.environ["LANGCHAIN_API_KEY"] = api_key
    os.environ["LANGCHAIN_PROJECT"] = project
    os.environ["LANGCHAIN_ENDPOINT"] = endpoint
    # newer SDKs prefer LANGSMITH_*
    os.environ["LANGSMITH_TRACING"] = "true"
    os.environ["LANGSMITH_API_KEY"] = api_key
    os.environ["LANGSMITH_PROJECT"] = project
    os.environ["LANGSMITH_ENDPOINT"] = endpoint
    return True


def langsmith_dashboard_url() -> str:
    project = os.getenv("LANGCHAIN_PROJECT", "ai-ops-hub")
    return f"https://smith.langchain.com/o/-/projects/p/{project}"
