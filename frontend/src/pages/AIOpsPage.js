import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { ServerCog, Wrench, Terminal } from "lucide-react";
import { Card } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { MODELS, DEFAULT_MODEL } from "../lib/constants";
import useStreamingChat from "../hooks/useStreamingChat";
import MessageList from "../components/MessageList";
import ChatComposer from "../components/ChatComposer";
import ThreadSidebar from "../components/ThreadSidebar";

function AIOpsHeader({ model, onModelChange }) {
  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-border/70">
      <div className="flex items-center gap-2">
        <ServerCog className="h-4 w-4 text-rose-400" />
        <h1 className="text-sm font-semibold">AI Ops Assistant</h1>
        <Badge variant="outline" className="font-mono text-[10px]">LangGraph agent</Badge>
      </div>
      <Select value={model} onValueChange={onModelChange}>
        <SelectTrigger data-testid="aiops-model-select" className="w-[220px] h-8"><SelectValue /></SelectTrigger>
        <SelectContent>
          {MODELS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </header>
  );
}

function AIOpsEmpty() {
  return (
    <div className="max-w-2xl mx-auto text-center text-muted-foreground py-16">
      <div className="grid h-12 w-12 mx-auto place-items-center rounded-lg bg-secondary mb-3">
        <Terminal className="h-5 w-5" />
      </div>
      <h2 className="text-base font-medium text-foreground">Triage incidents with tool-using agent</h2>
      <p className="text-xs mt-1">Paste logs, ask for runbooks, or get infra best practices.</p>
    </div>
  );
}

function ToolTraceItem({ event }) {
  const isCall = event.type === "call";
  const json = isCall ? JSON.stringify(event.args || {}, null, 2) : (event.output || "").slice(0, 1000);
  return (
    <Card className="p-3 border-border/70">
      <div className="flex items-center gap-2 mb-1">
        <Wrench className="h-3.5 w-3.5 text-amber-400" />
        <span className="text-xs font-semibold">{event.name || (isCall ? "tool_call" : "tool_result")}</span>
        <Badge variant="outline" className="text-[10px] ml-auto">{event.type}</Badge>
      </div>
      <pre className="mt-1 text-[11px] font-mono bg-[hsl(var(--surface-2))] border rounded p-2 overflow-auto max-h-44">{json}</pre>
    </Card>
  );
}

function ToolTracePanel({ trace }) {
  return (
    <aside className="hidden xl:flex flex-col border-l border-border/70 bg-[hsl(var(--surface-1))]" data-testid="aiops-tool-trace-panel">
      <div className="px-3 py-3 border-b border-border/70">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Tool trace</div>
        <div className="text-[11px] text-muted-foreground mt-0.5">{trace.length} events</div>
      </div>
      <div className="flex-1 overflow-auto p-3 space-y-3">
        {trace.length === 0 && <div className="text-xs text-muted-foreground">No tool calls yet.</div>}
        {trace.map((event) => (
          <ToolTraceItem key={event.id} event={event} />
        ))}
      </div>
    </aside>
  );
}

function AIOpsSidebarFooter() {
  return (
    <div className="border-t border-border/70 p-3 text-[11px] text-muted-foreground">
      Tools: <span className="font-mono">log_analyzer</span>, <span className="font-mono">runbook_generator</span>, <span className="font-mono">infra_advisor</span>
    </div>
  );
}

export default function AIOpsPage() {
  const { threadId: paramThread } = useParams();
  const [input, setInput] = useState("");
  const [model, setModel] = useState(DEFAULT_MODEL);

  const chat = useStreamingChat({
    module: "aiops",
    paramThread,
    basePath: "/aiops",
    streamUrl: "/aiops/chat",
  });

  const handleSend = () => {
    if (!input.trim()) return;
    const q = input;
    setInput("");
    chat.send({
      userContent: q,
      body: { message: q, thread_id: chat.threadId, model },
    });
  };

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-[260px_1fr] xl:grid-cols-[260px_1fr_360px]">
      <ThreadSidebar
        threads={chat.threads}
        threadId={chat.threadId}
        basePath="/aiops"
        onNew={chat.newThread}
        onRemove={chat.removeThread}
        testIdPrefix="aiops"
        footer={<AIOpsSidebarFooter />}
      />

      <section className="flex flex-col min-w-0">
        <AIOpsHeader model={model} onModelChange={setModel} />
        <MessageList
          messages={chat.messages}
          streaming={chat.streaming}
          emptyState={<AIOpsEmpty />}
          testId="aiops-chat-transcript"
        />
        <ChatComposer
          value={input}
          onChange={setInput}
          onSend={handleSend}
          onStop={chat.stop}
          streaming={chat.streaming}
          placeholder="Describe your incident or paste logs…"
          testIdPrefix="aiops-chat-composer"
        />
      </section>

      <ToolTracePanel trace={chat.trace} />
    </div>
  );
}
