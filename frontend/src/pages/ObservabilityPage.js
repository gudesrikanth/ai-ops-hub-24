import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Activity } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import { api } from "../lib/api";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";

// Stable references for recharts to avoid re-rendering child charts unnecessarily.
const TOOLTIP_STYLE = {
  background: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
};
const BAR_RADIUS = [6, 6, 0, 0];
const AXIS_PROPS = {
  stroke: "hsl(var(--muted-foreground))",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
};
const GRID_STROKE = "hsl(var(--border))";

function Kpi({ label, value, sub }) {
  return (
    <Card className="p-5 border-border/70 bg-card">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-semibold tabnums">{value}</div>
      {sub && <div className="mt-2 text-[11px] text-muted-foreground">{sub}</div>}
    </Card>
  );
}

function RequestsRow({ row }) {
  return (
    <div className="flex items-center gap-4 px-5 py-2 text-sm">
      <Badge variant="outline" className="font-mono text-[10px] uppercase">{row.module}</Badge>
      <span className="text-muted-foreground truncate flex-1 font-mono text-[11px]">{row.model}</span>
      <span className="tabnums text-xs text-muted-foreground">{row.latency_ms ? `${row.latency_ms} ms` : "—"}</span>
      <span className={`text-xs ${row.status === "error" ? "text-rose-400" : "text-emerald-400"}`}>{row.status}</span>
      <span className="text-xs text-muted-foreground hidden sm:inline">{(row.created_at || "").slice(0, 19).replace("T", " ")}</span>
    </div>
  );
}

export default function ObservabilityPage() {
  const [data, setData] = useState(null);
  const [recent, setRecent] = useState([]);

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([
        api.get("/observability/summary"),
        api.get("/observability/recent?limit=20"),
      ]);
      setData(s.data);
      setRecent(r.data.items || []);
    } catch (e) {
      console.error("Observability load failed", e);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const kpis = data?.kpis || {};
  const series = useMemo(() => data?.series_7d || [], [data]);
  const byModule = useMemo(() => data?.by_module || [], [data]);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Activity className="h-3.5 w-3.5" /> Observability</div>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">Metrics & traces</h1>
          <p className="text-sm text-muted-foreground mt-1">Per-user, per-module activity. Open LangSmith for full traces.</p>
        </div>
        {data?.langsmith_url && (
          <Button asChild variant="secondary" className="gap-2" data-testid="observability-langsmith-link">
            <a href={data.langsmith_url} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Open LangSmith</a>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" data-testid="observability-kpi-row">
        <Kpi label="Total requests" value={kpis.total_requests ?? 0} />
        <Kpi label="Last 7 days" value={kpis.requests_7d ?? 0} />
        <Kpi label="Errors" value={kpis.errors ?? 0} />
        <Kpi label="Documents" value={kpis.documents ?? 0} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-5 border-border/70 bg-card" data-testid="observability-requests-chart">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-medium">Requests (7d)</div>
            <Badge variant="outline" className="text-[10px] font-mono">tabular</Badge>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis dataKey="day" {...AXIS_PROPS} />
                <YAxis {...AXIS_PROPS} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="requests" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="errors" stroke="hsl(var(--destructive))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5 border-border/70 bg-card" data-testid="observability-latency-chart">
          <div className="text-sm font-medium mb-3">Avg latency (ms)</div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis dataKey="day" {...AXIS_PROPS} />
                <YAxis {...AXIS_PROPS} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="avg_latency_ms" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-5 border-border/70 bg-card">
        <div className="text-sm font-medium mb-3">By module</div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byModule}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="module" {...AXIS_PROPS} />
              <YAxis {...AXIS_PROPS} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={BAR_RADIUS} />
              <Bar dataKey="errors" fill="hsl(var(--destructive))" radius={BAR_RADIUS} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-0 border-border/70 bg-card overflow-hidden" data-testid="observability-errors-table">
        <div className="px-5 py-3 border-b border-border/70 text-sm font-medium">Recent requests</div>
        <div className="divide-y divide-border/70">
          {recent.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No requests yet.</div>}
          {recent.map((r) => <RequestsRow key={r.id} row={r} />)}
        </div>
      </Card>
    </div>
  );
}
