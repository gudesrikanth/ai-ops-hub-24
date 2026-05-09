import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { FileText, Trash2, Plus, MessagesSquare, Quote } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import Dropzone from "../components/Dropzone";
import { api, uploadFile } from "../lib/api";
import { MODELS, DEFAULT_MODEL } from "../lib/constants";
import useStreamingChat from "../hooks/useStreamingChat";
import MessageList from "../components/MessageList";
import ChatComposer from "../components/ChatComposer";

function DocsHeader({ model, onModelChange }) {
  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-border/70">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-sky-400" />
        <h1 className="text-sm font-semibold">Document Q&A</h1>
        <Badge variant="outline" className="font-mono text-[10px]">RAG • Qdrant</Badge>
      </div>
      <Select value={model} onValueChange={onModelChange}>
        <SelectTrigger data-testid="documents-model-select" className="w-[220px] h-8"><SelectValue /></SelectTrigger>
        <SelectContent>
          {MODELS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </header>
  );
}

function DocsEmpty({ hasDocs }) {
  return (
    <div className="max-w-2xl mx-auto text-center text-muted-foreground py-16">
      <div className="grid h-12 w-12 mx-auto place-items-center rounded-lg bg-secondary mb-3">
        <FileText className="h-5 w-5" />
      </div>
      <h2 className="text-base font-medium text-foreground">Ask your documents</h2>
      <p className="text-xs mt-1">{hasDocs ? "Type a question to search across your indexed documents." : "Upload a PDF/DOCX/TXT to get started."}</p>
    </div>
  );
}

function DocLibrary({ docs, threads, threadId, uploading, onUpload, onRemoveDoc, onNewThread, basePath }) {
  const navigate = useNavigate();
  return (
    <aside className="border-r border-border/70 bg-[hsl(var(--surface-1))] hidden lg:flex flex-col">
      <div className="p-3 border-b border-border/70">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Upload</div>
        <Dropzone onFile={onUpload} testId="documents-upload-dropzone" hint="PDF / DOCX / TXT" />
        {uploading && <div className="mt-2 text-xs text-muted-foreground">Indexing…</div>}
      </div>
      <div className="flex-1 overflow-auto" data-testid="documents-library-list">
        <div className="p-3 text-xs uppercase tracking-wider text-muted-foreground">Library ({docs.length})</div>
        <div className="px-2 pb-2 space-y-1">
          {docs.length === 0 && <div className="px-2 text-xs text-muted-foreground">No documents indexed.</div>}
          {docs.map((d) => (
            <div key={d.id} className="group flex items-center gap-2 rounded-md p-2 hover:bg-accent">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate">{d.file_name}</div>
                <div className="text-[10px] text-muted-foreground tabnums">{d.chunks} chunks • {Math.round((d.chars||0)/1000)}k chars</div>
              </div>
              <button onClick={() => onRemoveDoc(d.id)} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-secondary" aria-label="Delete">
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
        <div className="p-3 mt-2 text-xs uppercase tracking-wider text-muted-foreground border-t border-border/70 flex items-center justify-between">
          Threads <Button size="icon" variant="ghost" onClick={onNewThread}><Plus className="h-3.5 w-3.5" /></Button>
        </div>
        <div className="px-2 pb-3 space-y-1">
          {threads.map((t) => (
            <div
              key={t.id}
              className={`flex items-center gap-2 rounded-md p-2 hover:bg-accent cursor-pointer ${t.id === threadId ? "bg-accent" : ""}`}
              onClick={() => navigate(`${basePath}/${t.id}`)}
            >
              <MessagesSquare className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="truncate text-xs">{t.title || "Untitled"}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

function CitationsPanel({ citations }) {
  return (
    <aside className="hidden xl:flex flex-col border-l border-border/70 bg-[hsl(var(--surface-1))]" data-testid="documents-citations-panel">
      <div className="px-3 py-3 border-b border-border/70">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Citations</div>
        <div className="text-[11px] text-muted-foreground mt-0.5">{citations.length} chunks retrieved</div>
      </div>
      <div className="flex-1 overflow-auto p-3 space-y-3">
        {citations.length === 0 && <div className="text-xs text-muted-foreground">No citations yet. Ask a question to retrieve sources.</div>}
        {citations.map((c) => (
          <Card key={`cit-${c.index}-${c.doc_id}`} className="p-3 border-border/70">
            <div className="flex items-center justify-between mb-1">
              <Badge variant="outline" className="font-mono text-[10px]">[{c.index}]</Badge>
              <span className="text-[10px] text-muted-foreground">chunk {c.chunk}</span>
            </div>
            <div className="text-xs font-medium truncate">{c.file_name}</div>
            <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed line-clamp-6">{c.text}</p>
          </Card>
        ))}
      </div>
    </aside>
  );
}

export default function DocumentsPage() {
  const { threadId: paramThread } = useParams();
  const [docs, setDocs] = useState([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [uploading, setUploading] = useState(false);
  const [activeCitations, setActiveCitations] = useState([]);

  const chat = useStreamingChat({
    module: "documents",
    paramThread,
    basePath: "/documents",
    streamUrl: "/documents/ask",
  });

  // Sync citations from latest meta
  useEffect(() => {
    if (chat.meta?.citations) setActiveCitations(chat.meta.citations);
  }, [chat.meta]);

  const loadDocs = useCallback(async () => {
    try {
      const r = await api.get("/documents/list");
      setDocs(r.data.items || []);
    } catch (e) {
      console.error("loadDocs failed", e);
      setDocs([]);
    }
  }, []);

  useEffect(() => { loadDocs(); }, [loadDocs]);

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const data = await uploadFile("/documents/upload", file);
      toast.success(`Indexed ${data.file_name} (${data.chunks} chunks)`);
      loadDocs();
    } catch (e) {
      console.error("upload failed", e);
      toast.error(e.message || "Upload failed");
    } finally { setUploading(false); }
  };

  const removeDoc = async (id) => {
    try {
      await api.delete(`/documents/${id}`);
      toast.success("Document removed");
      loadDocs();
    } catch (e) {
      console.error("removeDoc failed", e);
      toast.error("Delete failed");
    }
  };

  const handleAsk = () => {
    if (!input.trim()) return;
    if (docs.length === 0) { toast.error("Upload a document first"); return; }
    const q = input;
    setInput("");
    setActiveCitations([]);
    chat.send({
      userContent: q,
      body: { question: q, thread_id: chat.threadId, model, top_k: 4 },
    });
  };

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-[280px_1fr] xl:grid-cols-[280px_1fr_360px]">
      <DocLibrary
        docs={docs}
        threads={chat.threads}
        threadId={chat.threadId}
        uploading={uploading}
        onUpload={handleUpload}
        onRemoveDoc={removeDoc}
        onNewThread={chat.newThread}
        basePath="/documents"
      />
      <section className="flex flex-col min-w-0">
        <DocsHeader model={model} onModelChange={setModel} />
        <MessageList
          messages={chat.messages}
          streaming={chat.streaming}
          emptyState={<DocsEmpty hasDocs={docs.length > 0} />}
          onCitationClick={setActiveCitations}
          testId="documents-chat-transcript"
        />
        <ChatComposer
          value={input}
          onChange={setInput}
          onSend={handleAsk}
          onStop={chat.stop}
          streaming={chat.streaming}
          placeholder="Ask about your documents…"
          testIdPrefix="documents-chat-composer"
        />
      </section>
      <CitationsPanel citations={activeCitations} />
    </div>
  );
}
