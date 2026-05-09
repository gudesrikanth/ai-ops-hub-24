import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";

export const API_BASE = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

/**
 * Stream Server-Sent Events from a POST endpoint using fetch + ReadableStream.
 * Calls onEvent({event, data}) for each parsed event line.
 * Resolves on completion. Rejects on network/HTTP errors.
 */
export async function streamSSE({ url, body, headers = {}, onEvent, signal }) {
  const fullUrl = url.startsWith("http") ? url : `${API_BASE}${url}`;
  const res = await fetch(fullUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include",
    signal,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${txt}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      if (!raw.trim()) continue;
      let event = "message";
      let dataStr = "";
      raw.split("\n").forEach((line) => {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) dataStr += line.slice(5).trim();
        // Lines starting with ':' are SSE comments / heartbeats; intentionally ignored.
      });
      if (!dataStr) continue;
      let data = dataStr;
      try {
        data = JSON.parse(dataStr);
      } catch (parseErr) {
        // Non-JSON event payload; keep as raw string and warn for debug.
        console.warn("streamSSE: non-JSON event data", { event, dataStr, parseErr });
      }
      onEvent && onEvent({ event, data });
    }
  }
}

export async function uploadFile(url, file, extraFields = {}) {
  const fd = new FormData();
  Object.entries(extraFields).forEach(([k, v]) => fd.append(k, v));
  fd.append("file", file);
  const res = await fetch(`${API_BASE}${url}`, {
    method: "POST",
    body: fd,
    credentials: "include",
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${t}`);
  }
  return res.json();
}

export async function uploadResume(file, jdText, model) {
  const fd = new FormData();
  fd.append("resume", file);
  fd.append("job_description", jdText);
  if (model) fd.append("model", model);
  const res = await fetch(`${API_BASE}/resume/optimize`, {
    method: "POST",
    body: fd,
    credentials: "include",
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${t}`);
  }
  return res.json();
}
