import React, { useState } from "react";
import { Loader2, FileSearch, Sparkles, Target } from "lucide-react";
import { toast } from "sonner";
import Dropzone from "../components/Dropzone";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Textarea } from "../components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Progress } from "../components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Skeleton } from "../components/ui/skeleton";
import { uploadResume } from "../lib/api";
import { MODELS, DEFAULT_MODEL } from "../lib/constants";

const SCORE_DIMS = [
  { key: "keywords", label: "Keywords" },
  { key: "experience_match", label: "Experience" },
  { key: "skills_match", label: "Skills" },
  { key: "role_match", label: "Role" },
];
const LOADING_SKELETON_KEYS = ["hd", "l1", "l2", "sec1", "sec2"];
const SCORE_TIERS = { high: 75, mid: 50 };
const KEYWORD_VARIANT_CLASSES = {
  matched: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
  missing: "bg-rose-400/10 text-rose-400 border-rose-400/20",
  weak: "bg-amber-400/10 text-amber-400 border-amber-400/20",
};

function scoreColor(n) {
  if (n >= SCORE_TIERS.high) return "text-emerald-400";
  if (n >= SCORE_TIERS.mid) return "text-amber-400";
  return "text-rose-400";
}

function KeywordSection({ title, items, variant }) {
  return (
    <div>
      <div className="text-xs font-medium mb-2 text-muted-foreground">{title} <span className="tabnums">({items.length})</span></div>
      <div className="flex flex-wrap gap-1.5">
        {items.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
        {items.map((kw) => (
          <span key={`${variant}-${kw}`} className={`text-xs px-2 py-1 rounded-full border ${KEYWORD_VARIANT_CLASSES[variant]}`}>{kw}</span>
        ))}
      </div>
    </div>
  );
}

function Suggestion({ index, suggestion }) {
  return (
    <Card className="p-4 border-border/70">
      <div className="text-[11px] uppercase text-muted-foreground tracking-wider">Suggestion {index + 1}</div>
      {suggestion.original && <div className="text-xs mt-1 text-muted-foreground line-clamp-2">From: {suggestion.original}</div>}
      <div className="mt-2 text-sm font-medium"><span className="text-emerald-400 mr-2">→</span>{suggestion.improved}</div>
      {suggestion.why && <div className="mt-1 text-xs text-muted-foreground">Why: {suggestion.why}</div>}
    </Card>
  );
}

function makeSuggestionKey(s, i) {
  // Create a stable key using the improved text (short hash) + index fallback
  const sig = (s.improved || "").slice(0, 40);
  return sig ? `${i}-${sig}` : `s-${i}`;
}

function ScoreOverview({ result, score }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-baseline justify-between">
          <div className="text-xs text-muted-foreground uppercase tracking-wider">Overall ATS match</div>
          <div className={`text-3xl font-semibold tabnums ${scoreColor(score ?? 0)}`}>{score ?? "—"}<span className="text-base text-muted-foreground">/100</span></div>
        </div>
        <Progress value={score ?? 0} className="mt-2" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {SCORE_DIMS.map((dim) => (
          <div key={dim.key} className="rounded-lg border bg-[hsl(var(--surface-1))] p-3">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{dim.label}</div>
            <div className="mt-1 text-lg font-semibold tabnums">{result.score?.[dim.key] ?? "—"}</div>
          </div>
        ))}
      </div>
      {result.score?.summary && (
        <div className="rounded-lg border bg-[hsl(var(--surface-1))] p-4 text-sm">
          <div className="text-xs text-muted-foreground mb-1">Summary</div>
          {result.score.summary}
        </div>
      )}
    </div>
  );
}

export default function ResumePage() {
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState("");
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const analyze = async () => {
    if (!file) { toast.error("Please upload a resume first"); return; }
    if (!jd.trim()) { toast.error("Please paste the job description"); return; }
    setLoading(true); setResult(null);
    try {
      const data = await uploadResume(file, jd, model);
      setResult(data.result);
      toast.success("Resume analyzed");
    } catch (e) {
      console.error("resume analyze failed", e);
      toast.error(e.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const score = result?.score?.overall ?? null;
  const suggestions = result?.suggestions || [];

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><FileSearch className="h-3.5 w-3.5" /> Resume Optimizer</div>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">ATS analyzer & rewriter</h1>
          <p className="text-sm text-muted-foreground mt-1">Upload your resume, paste the JD, and get a multi-step LangGraph evaluation.</p>
        </div>
        <Select value={model} onValueChange={setModel}>
          <SelectTrigger data-testid="resume-model-select" className="w-[220px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODELS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-5 border-border/70 bg-card">
          <div className="text-sm font-medium mb-3">1. Upload resume</div>
          <Dropzone onFile={setFile} testId="resume-upload-dropzone" hint="PDF or DOCX recommended" />
          <div className="mt-5 text-sm font-medium mb-2">2. Paste job description</div>
          <Textarea
            data-testid="resume-job-description-textarea"
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            placeholder="Paste the JD here…"
            rows={10}
            className="resize-none"
          />
          <div className="mt-4 flex items-center justify-between">
            <div className="text-xs text-muted-foreground">Multi-step graph: extract → score → keywords → rewrite</div>
            <Button data-testid="resume-analyze-button" onClick={analyze} disabled={loading} className="gap-2">
              {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Analyzing…</>) : (<><Sparkles className="h-4 w-4" /> Analyze resume</>)}
            </Button>
          </div>
        </Card>

        <Card className="p-5 border-border/70 bg-card min-h-[420px]" data-testid="resume-results-panel">
          {!result && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-16">
              <div className="grid h-12 w-12 place-items-center rounded-lg bg-secondary mb-3"><Target className="h-5 w-5" /></div>
              <div className="text-sm font-medium text-foreground">Results will appear here</div>
              <div className="text-xs mt-1">ATS score • Missing keywords • Rewrite suggestions</div>
            </div>
          )}

          {loading && (
            <div className="space-y-3">
              {LOADING_SKELETON_KEYS.map((k) => <Skeleton key={k} className={k === "hd" ? "h-6 w-1/3" : k.startsWith("sec") ? "h-24 w-full" : "h-3 w-full"} />)}
            </div>
          )}

          {result && (
            <Tabs defaultValue="overview">
              <TabsList className="mb-4">
                <TabsTrigger value="overview" data-testid="resume-tab-overview">ATS Score</TabsTrigger>
                <TabsTrigger value="keywords" data-testid="resume-tab-keywords">Keywords</TabsTrigger>
                <TabsTrigger value="rewrites" data-testid="resume-tab-rewrites">Rewrites</TabsTrigger>
                <TabsTrigger value="extracted" data-testid="resume-tab-extracted">Extracted</TabsTrigger>
              </TabsList>

              <TabsContent value="overview"><ScoreOverview result={result} score={score} /></TabsContent>

              <TabsContent value="keywords" className="space-y-4">
                <KeywordSection title="Matched" items={result.keywords?.matched || []} variant="matched" />
                <KeywordSection title="Missing" items={result.keywords?.missing || []} variant="missing" />
                <KeywordSection title="Weak" items={result.keywords?.weak || []} variant="weak" />
              </TabsContent>

              <TabsContent value="rewrites" className="space-y-3">
                {suggestions.length === 0 && <div className="text-sm text-muted-foreground">No suggestions returned.</div>}
                {suggestions.map((s, i) => <Suggestion key={makeSuggestionKey(s, i)} index={i} suggestion={s} />)}
              </TabsContent>

              <TabsContent value="extracted" className="space-y-3">
                <pre className="text-xs bg-[hsl(var(--surface-2))] border rounded-lg p-3 overflow-auto max-h-[420px]">{JSON.stringify(result.extracted || {}, null, 2)}</pre>
              </TabsContent>
            </Tabs>
          )}
        </Card>
      </div>
    </div>
  );
}
