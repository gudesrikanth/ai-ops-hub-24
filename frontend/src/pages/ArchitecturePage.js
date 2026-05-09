import React, { useState } from "react";
import { Loader2, GitBranch, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Textarea } from "../components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Skeleton } from "../components/ui/skeleton";
import { Progress } from "../components/ui/progress";
import { api } from "../lib/api";
import { MODELS, DEFAULT_MODEL } from "../lib/constants";
import Markdown from "../components/Markdown";

const SEVERITY_CLASSES = {
  high: "text-rose-400 border-rose-400/30 bg-rose-400/10",
  med: "text-amber-400 border-amber-400/30 bg-amber-400/10",
  low: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
  default: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
};
const LOADING_KEYS = ["hd", "l1", "l2", "box"];

function sevColor(s) {
  const v = (s || "").toLowerCase();
  if (v.startsWith("high")) return SEVERITY_CLASSES.high;
  if (v.startsWith("med")) return SEVERITY_CLASSES.med;
  if (v.startsWith("low")) return SEVERITY_CLASSES.low;
  return SEVERITY_CLASSES.default;
}

function Finding({ finding }) {
  return (
    <div className="rounded-lg border bg-[hsl(var(--surface-1))] p-3 flex items-start gap-3">
      <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-full border ${sevColor(finding.severity)}`}>{finding.severity || "info"}</span>
      <div className="text-sm">{finding.text}</div>
    </div>
  );
}

function Findings({ data }) {
  if (!data) return <div className="text-sm text-muted-foreground">—</div>;
  const findings = data.findings || [];
  return (
    <div className="space-y-3">
      {typeof data.score === "number" && (
        <div>
          <div className="flex items-baseline justify-between">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Score</div>
            <div className="text-2xl font-semibold tabnums">{data.score}<span className="text-base text-muted-foreground">/10</span></div>
          </div>
          <Progress value={(data.score || 0) * 10} className="mt-2" />
        </div>
      )}
      <div className="space-y-2">
        {findings.map((f, i) => <Finding key={`f-${(f.text || "").slice(0, 40)}-${i}`} finding={f} />)}
        {findings.length === 0 && <div className="text-sm text-muted-foreground">No findings reported.</div>}
      </div>
    </div>
  );
}

function OverviewTab({ result }) {
  const strengths = result.strengths || [];
  const risks = result.risks || [];
  const actions = result.recommended_actions || [];
  return (
    <div className="space-y-4 mt-4">
      <Markdown>{result.overview || ""}</Markdown>
      <div className="grid sm:grid-cols-2 gap-3">
        <Card className="p-4 border-border/70">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Strengths</div>
          <ul className="text-sm list-disc list-inside space-y-1">
            {strengths.map((s, i) => <li key={`str-${(s || "").slice(0, 40)}-${i}`}>{s}</li>)}
          </ul>
        </Card>
        <Card className="p-4 border-border/70">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Risks</div>
          <ul className="text-sm list-disc list-inside space-y-1">
            {risks.map((s, i) => <li key={`risk-${(s || "").slice(0, 40)}-${i}`}>{s}</li>)}
          </ul>
        </Card>
      </div>
      {actions.length > 0 && (
        <Card className="p-4 border-border/70">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Recommended actions</div>
          <ol className="text-sm list-decimal list-inside space-y-1">
            {actions.map((a, i) => <li key={`act-${(a || "").slice(0, 40)}-${i}`}>{a}</li>)}
          </ol>
        </Card>
      )}
    </div>
  );
}

function BestPracticesTab({ items }) {
  if (!items || items.length === 0) return <div className="text-sm text-muted-foreground">—</div>;
  return (
    <div className="mt-4">
      {items.map((b, i) => (
        <div key={`bp-${b.category || "item"}-${i}`} className="rounded-lg border bg-[hsl(var(--surface-1))] p-3 mb-2">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{b.category}</div>
          <div className="text-sm mt-1">{b.recommendation}</div>
        </div>
      ))}
    </div>
  );
}

export default function ArchitecturePage() {
  const [desc, setDesc] = useState("");
  const [ctx, setCtx] = useState("");
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const review = async () => {
    if (!desc.trim()) { toast.error("Describe the system first"); return; }
    setLoading(true); setResult(null);
    try {
      const r = await api.post("/architecture/review", { description: desc, context: ctx, model });
      setResult(r.data.result);
      toast.success("Review complete");
    } catch (e) {
      console.error("architecture review failed", e);
      toast.error(e.response?.data?.detail || e.message || "Review failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><GitBranch className="h-3.5 w-3.5" /> Architecture Reviewer</div>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">Multi-dimensional system review</h1>
          <p className="text-sm text-muted-foreground mt-1">Describe your architecture; get scalability, security, reliability, cost, and best-practice analysis.</p>
        </div>
        <Select value={model} onValueChange={setModel}>
          <SelectTrigger data-testid="architecture-model-select" className="w-[220px]"><SelectValue /></SelectTrigger>
          <SelectContent>{MODELS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <Card className="p-5 border-border/70 bg-card">
        <div className="text-sm font-medium mb-2">System description</div>
        <Textarea
          data-testid="architecture-input-textarea"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          rows={8}
          placeholder="Describe your system: components, data flows, traffic, dependencies, runtime, hosting, key NFRs…"
          className="resize-none"
        />
        <div className="text-sm font-medium mt-4 mb-2">Additional context (optional)</div>
        <Textarea
          value={ctx}
          onChange={(e) => setCtx(e.target.value)}
          rows={3}
          placeholder="Constraints, current pain points, target SLAs…"
          className="resize-none"
        />
        <div className="mt-4 flex justify-end">
          <Button data-testid="architecture-review-button" onClick={review} disabled={loading} className="gap-2">
            {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Reviewing…</>) : (<><Sparkles className="h-4 w-4" /> Run review</>)}
          </Button>
        </div>
      </Card>

      <Card className="p-5 border-border/70 bg-card min-h-[420px]" data-testid="architecture-results">
        {!result && !loading && <div className="text-center text-muted-foreground py-16">Results will appear here.</div>}
        {loading && (
          <div className="space-y-3">
            {LOADING_KEYS.map((k) => <Skeleton key={k} className={k === "hd" ? "h-6 w-1/3" : k === "box" ? "h-32 w-full" : "h-3 w-full"} />)}
          </div>
        )}
        {result && (
          <Tabs defaultValue="overview">
            <TabsList className="flex-wrap">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="scale">Scalability</TabsTrigger>
              <TabsTrigger value="sec">Security</TabsTrigger>
              <TabsTrigger value="rel">Reliability</TabsTrigger>
              <TabsTrigger value="cost">Cost</TabsTrigger>
              <TabsTrigger value="bp">Best Practices</TabsTrigger>
            </TabsList>
            <TabsContent value="overview"><OverviewTab result={result} /></TabsContent>
            <TabsContent value="scale" className="mt-4"><Findings data={result.scalability} /></TabsContent>
            <TabsContent value="sec" className="mt-4"><Findings data={result.security} /></TabsContent>
            <TabsContent value="rel" className="mt-4"><Findings data={result.reliability} /></TabsContent>
            <TabsContent value="cost" className="mt-4"><Findings data={result.cost} /></TabsContent>
            <TabsContent value="bp"><BestPracticesTab items={result.best_practices} /></TabsContent>
          </Tabs>
        )}
      </Card>
    </div>
  );
}
