import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { Code2 } from "lucide-react";
import { Card } from "../components/ui/card";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { MODELS, DEFAULT_MODEL } from "../lib/constants";
import useStreamingChat from "../hooks/useStreamingChat";
import MessageList from "../components/MessageList";
import ChatComposer from "../components/ChatComposer";
import ThreadSidebar from "../components/ThreadSidebar";

const CODE_LANGUAGES = ["python", "javascript", "typescript", "java", "go", "rust", "sql", "bash", "c", "cpp", "text"];

function CodingHeader({ model, onModelChange }) {
  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-border/70">
      <div className="flex items-center gap-2">
        <Code2 className="h-4 w-4 text-emerald-400" />
        <h1 className="text-sm font-semibold">AI Coding Assistant</h1>
        <Badge variant="outline" className="font-mono text-[10px]">streaming</Badge>
      </div>
      <Select value={model} onValueChange={onModelChange}>
        <SelectTrigger data-testid="coding-model-select" className="w-[220px] h-8">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MODELS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </header>
  );
}

function CodePanel({ code, onCodeChange, language, onLanguageChange }) {
  return (
    <aside className="hidden xl:flex flex-col border-l border-border/70 bg-[hsl(var(--surface-1))]">
      <div className="flex items-center justify-between px-3 py-3 border-b border-border/70">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Code context</div>
        <Select value={language} onValueChange={onLanguageChange}>
          <SelectTrigger className="w-[120px] h-8"><SelectValue /></SelectTrigger>
          <SelectContent>
            {CODE_LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <Textarea
        data-testid="coding-code-input"
        value={code}
        onChange={(e) => onCodeChange(e.target.value)}
        placeholder={`// Paste ${language} code here…`}
        className="flex-1 m-3 font-mono text-xs resize-none rounded-lg bg-[hsl(var(--surface-2))]"
      />
      <div className="px-3 pb-3 text-[11px] text-muted-foreground">
        Tip: Pasted code is included in the next message automatically.
      </div>
    </aside>
  );
}

function CodingEmpty() {
  return (
    <div className="max-w-2xl mx-auto text-center text-muted-foreground py-16">
      <div className="grid h-12 w-12 mx-auto place-items-center rounded-lg bg-secondary mb-3">
        <Code2 className="h-5 w-5" />
      </div>
      <h2 className="text-base font-medium text-foreground">Start a coding conversation</h2>
      <p className="text-xs mt-1">Paste a snippet to the right and ask for review, refactor, debugging, or generation.</p>
    </div>
  );
}

export default function CodingPage() {
  const { threadId: paramThread } = useParams();
  const [input, setInput] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [model, setModel] = useState(DEFAULT_MODEL);

  const chat = useStreamingChat({
    module: "coding",
    paramThread,
    basePath: "/coding",
    streamUrl: "/coding/chat",
  });

  const handleSend = () => {
    if (!input.trim() && !code.trim()) return;
    const userContent = input + (code ? `\n\n\`\`\`${language}\n${code}\n\`\`\`` : "");
    chat.send({
      userContent,
      body: { message: input, code, language, thread_id: chat.threadId, model },
    });
    setInput("");
  };

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-[260px_1fr] xl:grid-cols-[260px_1fr_360px]">
      <ThreadSidebar
        threads={chat.threads}
        threadId={chat.threadId}
        basePath="/coding"
        onNew={chat.newThread}
        onRemove={chat.removeThread}
        testIdPrefix="coding"
      />

      <section className="flex flex-col min-w-0">
        <CodingHeader model={model} onModelChange={setModel} />
        <MessageList
          messages={chat.messages}
          streaming={chat.streaming}
          emptyState={<CodingEmpty />}
          testId="coding-chat-transcript"
        />
        <ChatComposer
          value={input}
          onChange={setInput}
          onSend={handleSend}
          onStop={chat.stop}
          streaming={chat.streaming}
          placeholder="Ask the assistant… (Enter to send, Shift+Enter for newline)"
          testIdPrefix="coding-chat-composer"
        />
      </section>

      <CodePanel code={code} onCodeChange={setCode} language={language} onLanguageChange={setLanguage} />
    </div>
  );
}
