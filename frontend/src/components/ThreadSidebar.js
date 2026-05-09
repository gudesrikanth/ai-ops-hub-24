import React from "react";
import { Plus, Trash2, MessagesSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";

/**
 * Sidebar that lists threads and supports new-thread + delete.
 */
export default function ThreadSidebar({ threads, threadId, basePath, onNew, onRemove, testIdPrefix = "thread", footer = null }) {
  const navigate = useNavigate();
  return (
    <aside className="border-r border-border/70 bg-[hsl(var(--surface-1))] hidden lg:flex flex-col">
      <div className="flex items-center justify-between px-3 py-3 border-b border-border/70">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Threads</div>
        <Button
          data-testid={`${testIdPrefix}-new-thread`}
          size="icon"
          variant="ghost"
          onClick={onNew}
          aria-label="New thread"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-auto p-2" data-testid={`${testIdPrefix}-list`}>
        {threads.length === 0 && <div className="text-xs text-muted-foreground p-2">No threads yet.</div>}
        {threads.map((t) => (
          <ThreadRow
            key={t.id}
            thread={t}
            active={t.id === threadId}
            onClick={() => navigate(`${basePath}/${t.id}`)}
            onRemove={() => onRemove(t.id)}
          />
        ))}
      </div>
      {footer}
    </aside>
  );
}

function ThreadRow({ thread, active, onClick, onRemove }) {
  const handleRemove = (e) => { e.stopPropagation(); onRemove(); };
  return (
    <div
      className={`group flex items-center gap-2 rounded-md px-2 py-2 text-sm cursor-pointer hover:bg-accent ${active ? "bg-accent" : ""}`}
      onClick={onClick}
    >
      <MessagesSquare className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <span className="truncate flex-1">{thread.title || "Untitled"}</span>
      <button
        onClick={handleRemove}
        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-secondary rounded"
        aria-label="Delete"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}
