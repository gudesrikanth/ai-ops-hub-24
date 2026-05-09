import React, { useEffect, useRef } from "react";
import { Quote } from "lucide-react";
import Markdown from "./Markdown";

/**
 * Renders a list of chat messages with streaming caret + optional citation pills.
 * Auto-scrolls to bottom on new messages.
 */
export default function MessageList({ messages, streaming, emptyState, onCitationClick, testId }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming]);

  return (
    <div className="flex-1 overflow-auto px-4 py-4" ref={scrollRef} data-testid={testId}>
      {messages.length === 0 && emptyState}
      <div className="space-y-4 max-w-3xl mx-auto">
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} onCitationClick={onCitationClick} />
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message, onCitationClick }) {
  const isUser = message.role === "user";
  const citations = message.meta?.citations || [];
  return (
    <div className={`rounded-xl border p-4 ${isUser ? "bg-accent/40" : "bg-[hsl(var(--surface-1))]"}`}>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">{message.role}</div>
      <Markdown>{message.content || (message._streaming ? "…" : "")}</Markdown>
      {message._streaming && <span className="stream-caret" />}
      {!isUser && citations.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {citations.map((c) => (
            <button
              key={`${message.id}-cit-${c.index}`}
              onClick={() => onCitationClick && onCitationClick(citations)}
              className="inline-flex items-center gap-1 rounded-full border bg-secondary px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <Quote className="h-3 w-3" /> [{c.index}] {c.file_name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
