import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, streamSSE } from "../lib/api";

/**
 * Shared streaming chat hook used by Coding, Documents, and AIOps pages.
 * Handles: thread lifecycle, SSE token streaming, tool-call traces, abort, history load.
 */
export default function useStreamingChat({ module, paramThread, basePath, streamUrl, buildBody }) {
  const navigate = useNavigate();
  const [threads, setThreads] = useState([]);
  const [threadId, setThreadId] = useState(paramThread || null);
  const [messages, setMessages] = useState([]);
  const [trace, setTrace] = useState([]);
  const [meta, setMeta] = useState({});
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef(null);
  const idRef = useRef(0);

  const newId = () => `${Date.now()}-${++idRef.current}`;

  const loadThreads = useCallback(async () => {
    try {
      const r = await api.get(`/threads/?module=${module}`);
      setThreads(r.data.items || []);
    } catch (e) {
      console.error("loadThreads failed", e);
    }
  }, [module]);

  const lastLoadedRef = useRef(null);

  const loadThread = useCallback(async (tid) => {
    // Skip reload if we just streamed/loaded this thread to preserve trace + scroll
    if (lastLoadedRef.current === tid) return;
    lastLoadedRef.current = tid || null;
    if (!tid) {
      setMessages([]);
      setTrace([]);
      setMeta({});
      return;
    }
    try {
      const r = await api.get(`/threads/${tid}`);
      const msgs = (r.data.messages || []).map((m) => ({ ...m, id: m.id || newId() }));
      setMessages(msgs);
      const last = msgs.filter((m) => m.role === "assistant").pop();
      setMeta({ citations: last?.meta?.citations || [] });
      setTrace([]);
    } catch (e) {
      console.error("loadThread failed", e);
      setMessages([]);
    }
  }, []);

  // Initial load of threads
  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  // Sync param -> state
  useEffect(() => {
    setThreadId(paramThread || null);
    loadThread(paramThread);
  }, [paramThread, loadThread]);

  const newThread = useCallback(() => {
    lastLoadedRef.current = null;
    setThreadId(null);
    setMessages([]);
    setTrace([]);
    setMeta({});
    navigate(basePath, { replace: true });
  }, [navigate, basePath]);

  const removeThread = useCallback(async (tid) => {
    try {
      await api.delete(`/threads/${tid}`);
      loadThreads();
      if (tid === threadId) newThread();
    } catch (e) {
      console.error("removeThread failed", e);
      toast.error("Delete failed");
    }
  }, [loadThreads, newThread, threadId]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const send = useCallback(async ({ userContent, body }) => {
    const userMsg = { id: newId(), role: "user", content: userContent };
    const assistantMsg = { id: newId(), role: "assistant", content: "", _streaming: true };
    setMessages((m) => [...m, userMsg, assistantMsg]);
    setTrace([]);
    setStreaming(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      let buffer = "";
      let finalThread = threadId;
      let lastCitations = [];
      await streamSSE({
        url: streamUrl,
        body: buildBody ? buildBody(body) : body,
        signal: ctrl.signal,
        onEvent: ({ event, data }) => {
          if (event === "meta") {
            finalThread = data.thread_id || finalThread;
            if (data.citations) {
              lastCitations = data.citations;
              setMeta({ citations: data.citations, model: data.model });
            } else {
              setMeta({ model: data.model });
            }
          } else if (event === "tool_call") {
            setTrace((t) => [...t, { id: data.tool_call?.id || newId(), type: "call", ...data.tool_call }]);
          } else if (event === "tool_result") {
            setTrace((t) => [...t, { id: data.tool_result?.tool_call_id ? `r-${data.tool_result.tool_call_id}` : newId(), type: "result", ...data.tool_result }]);
          } else if (event === "token" && data.delta) {
            // Coding/Docs: incremental delta. AIOps: full snapshot per node.
            if (data.node) {
              buffer = data.delta;
            } else {
              buffer += data.delta;
            }
            setMessages((arr) => {
              const copy = [...arr];
              const idx = copy.length - 1;
              copy[idx] = { ...copy[idx], content: buffer, meta: { citations: lastCitations } };
              return copy;
            });
          } else if (event === "done") {
            setMessages((arr) => {
              const copy = [...arr];
              const idx = copy.length - 1;
              copy[idx] = { ...copy[idx], _streaming: false, meta: { citations: lastCitations } };
              return copy;
            });
          } else if (event === "error") {
            toast.error(data.error || "Stream error");
          }
        },
      });
      if (finalThread) {
        // Mark this thread as already loaded so subsequent useEffect from URL change doesn't wipe trace/messages
        lastLoadedRef.current = finalThread;
        setThreadId(finalThread);
        if (!paramThread) navigate(`${basePath}/${finalThread}`, { replace: true });
        loadThreads();
      }
    } catch (e) {
      if (e.name !== "AbortError") {
        console.error("streamSSE failed", e);
        toast.error(e.message || "Stream failed");
      }
    } finally {
      setStreaming(false);
      setMessages((arr) => arr.map((m) => ({ ...m, _streaming: false })));
    }
  }, [streamUrl, buildBody, threadId, paramThread, navigate, basePath, loadThreads]);

  return {
    threads,
    threadId,
    messages,
    trace,
    meta,
    streaming,
    setMessages,
    loadThreads,
    newThread,
    removeThread,
    send,
    stop,
  };
}
