# AI Ops Hub — Updated Development Plan

## 1) Objectives
- ✅ **(Completed)** Prove the **core AI workflow** end-to-end: Groq LLM + local embeddings + Qdrant retrieval + LangGraph orchestration + streaming + LangSmith tracing.
- ✅ **(Completed)** Build a v1 **AI Ops Hub** web app (FastAPI + React) with 5 modules: **Resume**, **Coding**, **Architecture**, **Docs Q&A (RAG)**, **AI Ops (tools/agent)**.
- ✅ **(Completed)** Add **Google OAuth** + **dev-login bypass**, per-user threads/history, and ensure all runs are traceable in **LangSmith**.
- ⏭️ **(Next / Optional)** Hardening & polish: stricter multi-user isolation (vector store + agent state), production auth/cookie settings, better citations, optional architecture image upload/vision.

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation; do not proceed until all tests pass)
**Status:** ✅ COMPLETE

**Goal:** validate the hardest integrations before building the app.

1. **Web research (best practices / gotchas)**
   - Groq + LangChain streaming patterns.
   - LangGraph state and checkpointing + per-thread state.
   - Qdrant local vs cloud config.
   - LangSmith tracing env setup + project naming.

2. **Create `/app/tests/test_core.py`** (single runnable script)
   - ✅ Groq invoke + streaming
   - ✅ HuggingFace embeddings: `sentence-transformers/all-MiniLM-L6-v2`
   - ✅ Qdrant local embedded: upsert + similarity search
   - ✅ LangGraph multi-node graph + checkpointer/memory
   - ✅ LangGraph ReAct-style tool agent
   - ✅ LangSmith config sanity
   - ✅ PDF parsing via `pypdf`
   - ✅ End-to-end RAG: PDF → chunk → embed → Qdrant → retrieve → Groq answer

3. **Run and fix until green**
   - ✅ Confirmed all tests pass in one run.

**Phase 1 user stories (verified)**
1. ✅ Run one script and confirm Groq streaming works.
2. ✅ Embed and store docs in Qdrant and retrieve.
3. ✅ Execute a LangGraph flow end-to-end with state.
4. ✅ Parse a PDF and use it as RAG input.
5. ✅ See traces appearing in LangSmith (no auth errors).

---

### Phase 2 — V1 App Development (Full hub)
**Status:** ✅ COMPLETE

**Goal:** build the working hub quickly around the proven core; keep minimal surface area.

#### 2.1 Backend implementation (`/app/backend`)
**Delivered (files/modules):**
- ✅ `server.py` — FastAPI lifespan, LangSmith bootstrap, CORS, Session middleware, router registration
- ✅ `auth.py` — Google OAuth (Authlib) + JWT cookie session + `/api/auth/dev-login` bypass + `/api/auth/me` + logout
- ✅ `db.py` — Motor client + collections + indexes
- ✅ `llm.py` — Groq model factory (70B default + 8B fast) + local HuggingFace embeddings
- ✅ `vectorstore.py` — Qdrant local embedded mode, cloud env-toggle ready
- ✅ `observability.py` — LangSmith env wiring + dashboard URL helper
- ✅ `utils.py` — SSE helpers, file parsing (PDF/DOCX/TXT), thread/message persistence helpers
- ✅ Routers:
  - `routers/resume.py`
  - `routers/coding.py`
  - `routers/architecture.py`
  - `routers/documents.py`
  - `routers/aiops.py`
  - `routers/threads.py`
  - `routers/observability.py`

**Key backend behaviors (verified):**
- ✅ SSE streaming endpoints emit `meta`, `token`, `done` events (and for AI Ops: `tool_call`, `tool_result`).
- ✅ All module endpoints require auth cookie; dev-login supports testing.
- ✅ Observability events stored in Mongo; LangSmith tracing enabled (backend reports `langsmith=true`).

#### 2.2 Module coverage (v1)
1. ✅ **Resume Optimizer**
   - Upload PDF/DOCX + paste JD → ATS score + keyword analysis + rewrite suggestions.
   - Implemented as a **LangGraph 5-node flow**: extract → score → keywords → rewrite → finalize.
2. ✅ **AI Coding Assistant**
   - SSE streaming chat + optional code context panel.
   - Thread persistence in Mongo.
3. ✅ **Architecture Reviewer**
   - Text-based description review → multi-tab structured JSON output.
4. ✅ **Document Q&A (RAG)**
   - Upload → chunk → embed → index to Qdrant.
   - Query → retrieve → generate streamed answer + citations; right-hand citations inspector in UI.
5. ✅ **AI Ops Assistant**
   - ReAct-style agent with tools: `log_analyzer`, `runbook_generator`, `infra_advisor`.
   - Tool call/results streamed to UI tool-trace panel.

#### 2.3 Frontend implementation (`/app/frontend`)
**Delivered:**
- ✅ App shell with left rail navigation + mobile Sheet
- ✅ Dark theme by default; tokens + typography in `index.css` (Inter + Space Grotesk + JetBrains Mono)
- ✅ Pages:
  - ✅ `/login` (Google OAuth button + Dev Login)
  - ✅ `/dashboard` (KPIs + 5 module tiles + recent activity)
  - ✅ `/resume`
  - ✅ `/coding` (+ thread route)
  - ✅ `/architecture`
  - ✅ `/documents` (+ thread route)
  - ✅ `/aiops` (+ thread route)
  - ✅ `/threads`
  - ✅ `/observability`
  - ✅ `/settings`
- ✅ Streaming UI polish: token-by-token rendering + caret animation.
- ✅ Shared libraries/components:
  - `lib/api.js` (SSE stream helper + file upload helpers)
  - `lib/auth.js` (session provider)
  - `lib/constants.js` (modules/nav/models)
  - `components/Markdown.js` (react-markdown + GFM)
  - `components/Dropzone.js` (react-dropzone)

#### 2.4 End-to-end testing
**Status:** ✅ COMPLETE
- ✅ Testing agent reported **100% pass**: all backend endpoint checks + all frontend flows.

**Phase 2 user stories (verified)**
1. ✅ User can open dashboard and choose a module.
2. ✅ Upload a document and ask questions with streaming answers + citations.
3. ✅ Paste code and get streaming response with thread persistence.
4. ✅ Upload resume + paste JD → ATS score + rewrite suggestions.
5. ✅ Describe incident/logs → triage + runbook/tool trace via AI Ops agent.

---

### Phase 3 — Add Auth + Hardening (Google OAuth + multi-user)
**Status:** ✅ PARTIALLY COMPLETE (Auth done; hardening optional)

**Goal:** production hardening while keeping v1 behavior stable.

1. ✅ **Auth implementation (`auth.py`)**
   - Google OAuth login/callback via Authlib.
   - JWT cookie session.
   - `/api/auth/me`, `/api/auth/logout`.
   - `/api/auth/dev-login` for testing.

2. 🟡 **Data isolation + permissions (optional hardening)**
   - Current state:
     - ✅ Mongo queries scoped by `user_id`.
     - ✅ Qdrant collections are per-user (collection name derived from user_id).
   - Improvements (optional):
     - Add payload-level filtering as a second isolation layer.
     - Add per-user rate limiting and file size limits.

3. 🟡 **Observability polish (optional)**
   - Current state:
     - ✅ LangSmith tracing enabled globally.
     - ✅ In-app observability summary + recent requests.
   - Improvements (optional):
     - Add request/run IDs and attach LangSmith deep links per request.
     - Log token usage if model/provider returns it.

4. ✅ **Testing agent round**
   - Completed for dev-login flows and all modules.
   - OAuth browser flow not exercised by test agent (expected).

**Phase 3 user stories (status)**
1. ✅ Sign in with Google and stay logged in.
2. ✅ Only see own threads and uploaded documents (Mongo scoped + per-user Qdrant collection).
3. ✅ Resume a previous thread and assistant continues context (stored messages).
4. ✅ Stream responses reliably.
5. ✅ Debug via LangSmith traces + in-app metrics.

---

### Phase 4 — Polish, Cloud Toggle, and Stability
**Status:** ⏭️ OPTIONAL / NEXT (on request)

1. 🟡 **Qdrant Cloud toggle smoke test**
   - The code supports env-toggle; add a dedicated “cloud mode” smoke test when cluster endpoint is available.

2. 🟡 **Improve citations and document metadata**
   - Add page numbers for PDFs and display them in citation pills.
   - Better chunk preview (full text in inspector with search/highlight).

3. 🟡 **Guardrails**
   - Upload limits (size/type), rate limiting, better error surfacing.

4. 🟡 **Architecture image upload (vision) / diagram review**
   - Add optional image upload + vision prompt path (if later supported by chosen model/provider).

**Phase 4 user stories (optional)**
1. Clear errors for invalid uploads/inputs.
2. Citations map cleanly to doc/page.
3. Switch models per request and/or global default.
4. Switch Qdrant local → cloud via env, verified.
5. Stability under repeated chats/uploads.

---

## 3) Next Actions
1. ✅ (Done) Create env config and wire Groq + LangSmith + Qdrant local + OAuth.
2. ✅ (Done) Implement and pass Phase 1 POC.
3. ✅ (Done) Build full backend + frontend hub and run testing agent.
4. ⏭️ (Optional) If you want **Qdrant Cloud**, provide the actual cluster endpoint URL; run cloud smoke test.
5. ⏭️ (Optional) Add per-request LangSmith deep links + page-level citations.

---

## 4) Success Criteria
- ✅ Phase 1: `python /app/tests/test_core.py` passes all checks.
- ✅ Phase 2: UI completes all 5 module workflows with streaming + saved threads; dev-login and Google OAuth available.
- ✅ Phase 2: Testing agent reports 100% pass for backend and frontend flows.
- 🟡 Phase 3/4 (optional): stronger hardening, cloud toggle verification, better citations, optional vision diagram review.
