import React, { useState } from "react";
import { LogOut, ExternalLink, Database, Cog, Bot, Activity } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Switch } from "../components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { MODELS, DEFAULT_MODEL } from "../lib/constants";
import { toast } from "sonner";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [model, setModel] = useState(localStorage.getItem("aih_default_model") || DEFAULT_MODEL);
  const [tracing, setTracing] = useState(localStorage.getItem("aih_langsmith") !== "false");

  const handleLogout = async () => { await logout(); navigate("/login", { replace: true }); };
  const saveModel = (v) => { setModel(v); localStorage.setItem("aih_default_model", v); toast.success("Default model updated"); };
  const toggleTracing = (v) => { setTracing(v); localStorage.setItem("aih_langsmith", v ? "true" : "false"); toast.success(`LangSmith preference: ${v ? "on" : "off"}`); };

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><Cog className="h-3.5 w-3.5" /> Settings</div>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">Preferences & account</h1>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-5 border-border/70 bg-card">
          <div className="flex items-center gap-2"><Bot className="h-4 w-4 text-emerald-400" /><h2 className="text-sm font-semibold">Model</h2></div>
          <p className="text-xs text-muted-foreground mt-1">Default Groq model used across modules. Override per-request from the page.</p>
          <div className="mt-3">
            <Select value={model} onValueChange={saveModel}>
              <SelectTrigger data-testid="settings-model-select" className="w-full max-w-sm"><SelectValue /></SelectTrigger>
              <SelectContent>{MODELS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </Card>
        <Card className="p-5 border-border/70 bg-card">
          <div className="flex items-center gap-2"><Activity className="h-4 w-4 text-cyan-400" /><h2 className="text-sm font-semibold">Observability</h2></div>
          <p className="text-xs text-muted-foreground mt-1">Show LangSmith link in observability page. Server-side tracing is controlled via env vars.</p>
          <div className="mt-3 flex items-center justify-between rounded-lg border bg-[hsl(var(--surface-1))] p-3">
            <div>
              <div className="text-sm font-medium">Show LangSmith link</div>
              <div className="text-[11px] text-muted-foreground">Open external dashboard from Observability.</div>
            </div>
            <Switch checked={tracing} onCheckedChange={toggleTracing} data-testid="settings-langsmith-tracing-toggle" />
          </div>
        </Card>
        <Card className="p-5 border-border/70 bg-card">
          <div className="flex items-center gap-2"><Database className="h-4 w-4 text-amber-400" /><h2 className="text-sm font-semibold">Vector store</h2></div>
          <p className="text-xs text-muted-foreground mt-1">Qdrant runs in <Badge variant="outline" className="font-mono text-[10px]">local</Badge> mode by default. Switch to cloud via env: <code className="font-mono text-[10px] bg-secondary px-1 rounded">QDRANT_MODE=cloud</code> + <code className="font-mono text-[10px] bg-secondary px-1 rounded">QDRANT_URL</code>.</p>
        </Card>
        <Card className="p-5 border-border/70 bg-card">
          <div className="flex items-center gap-2"><LogOut className="h-4 w-4 text-rose-400" /><h2 className="text-sm font-semibold">Account</h2></div>
          <div className="mt-3 flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={user?.picture || undefined} />
              <AvatarFallback>{(user?.email || "U")[0].toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">{user?.name || "User"}</div>
              <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
            </div>
          </div>
          <Button onClick={handleLogout} variant="destructive" className="mt-4 gap-2" data-testid="settings-signout-button">
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </Card>
      </div>
    </div>
  );
}
