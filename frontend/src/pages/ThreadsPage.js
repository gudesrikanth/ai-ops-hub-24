import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessagesSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "../lib/api";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { MODULES } from "../lib/constants";

function ThreadRow({ thread, onDelete }) {
  return (
    <div className="flex items-center gap-4 px-4 py-3 hover:bg-accent/40 transition-colors">
      <MessagesSquare className="h-4 w-4 text-muted-foreground shrink-0" />
      <Badge variant="outline" className="font-mono text-[10px] uppercase">{thread.module}</Badge>
      <Link to={`/${thread.module}/${thread.id}`} className="flex-1 truncate text-sm hover:underline">
        {thread.title || "Untitled"}
      </Link>
      <span className="text-xs text-muted-foreground tabnums hidden sm:inline">{(thread.updated_at || "").slice(0,19).replace("T"," ")}</span>
      <Button size="icon" variant="ghost" onClick={() => onDelete(thread.id)} aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
    </div>
  );
}

export default function ThreadsPage() {
  const [items, setItems] = useState([]);
  const [module, setModule] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const url = module === "all" ? "/threads/" : `/threads/?module=${module}`;
      const r = await api.get(url);
      setItems(r.data.items || []);
    } catch (e) {
      console.error("threads load failed", e);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [module]);

  useEffect(() => { load(); }, [load]);

  const filtered = items.filter((i) => !search || (i.title || "").toLowerCase().includes(search.toLowerCase()));

  const remove = async (id) => {
    try {
      await api.delete(`/threads/${id}`);
      toast.success("Thread deleted");
      load();
    } catch (e) {
      console.error("thread delete failed", e);
      toast.error("Delete failed");
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--display)" }}>Threads</h1>
        <p className="text-sm text-muted-foreground mt-1">All your conversations across modules.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Select value={module} onValueChange={setModule}>
          <SelectTrigger className="w-[200px]" data-testid="threads-filter-module"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All modules</SelectItem>
            {MODULES.map((m) => <SelectItem key={m.key} value={m.key}>{m.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input
          data-testid="threads-search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title…"
          className="max-w-sm"
        />
        <span className="text-xs text-muted-foreground tabnums ml-auto">{filtered.length} thread{filtered.length === 1 ? "" : "s"}</span>
      </div>
      <Card className="p-0 border-border/70 overflow-hidden" data-testid="threads-table">
        <div className="divide-y divide-border/70">
          {loading && <div className="p-6 text-sm text-muted-foreground">Loading…</div>}
          {!loading && filtered.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No threads found.</div>}
          {filtered.map((t) => <ThreadRow key={t.id} thread={t} onDelete={remove} />)}
        </div>
      </Card>
    </div>
  );
}
