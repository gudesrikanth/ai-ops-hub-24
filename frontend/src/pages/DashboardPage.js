import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import { MODULES } from "../lib/constants";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { useAuth } from "../lib/auth";

const SKELETON_KEYS = ["r1", "r2", "r3", "r4"];

function Kpi({ label, value, accent }) {
  return (
    <Card className="p-5 border-border/70 bg-card">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-semibold tabnums">{value}</div>
      {accent && <div className="mt-2 text-[11px] text-muted-foreground">{accent}</div>}
    </Card>
  );
}

function ModuleTile({ module, index }) {
  const Icon = module.icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, delay: index * 0.04 }}
    >
      <Link to={module.path} data-testid={`dashboard-tile-${module.key}`} className="block group">
        <Card className="relative p-5 border-border/70 hover:border-border transition-colors duration-150 hover:bg-[hsl(var(--surface-1))] overflow-hidden">
          <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between">
            <div className={`grid h-10 w-10 place-items-center rounded-lg bg-secondary ${module.color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-[opacity,transform] duration-150" />
          </div>
          <div className="mt-4">
            <div className="text-sm font-semibold">{module.title}</div>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{module.short}</p>
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}

function RecentActivityRow({ row }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
      <div className="flex items-center gap-3 min-w-0">
        <Badge variant="outline" className="font-mono text-[10px] uppercase">{row.module}</Badge>
        <span className="text-muted-foreground truncate">{row.model}</span>
      </div>
      <div className="flex items-center gap-3 text-xs tabnums text-muted-foreground">
        <span>{row.latency_ms ? `${row.latency_ms} ms` : "—"}</span>
        <span className={row.status === "error" ? "text-red-400" : "text-emerald-400"}>{row.status}</span>
        <span className="hidden sm:inline">{(row.created_at || "").slice(0, 19).replace("T", " ")}</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([
        api.get("/observability/summary"),
        api.get("/observability/recent?limit=8"),
      ]);
      setSummary(s.data);
      setRecent(r.data.items || []);
    } catch (e) {
      console.error("Dashboard load failed", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const kpis = summary?.kpis || { total_requests: 0, requests_7d: 0, errors: 0, threads: 0, documents: 0 };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight" style={{ fontFamily: "var(--display)" }}>
          Welcome{user?.name ? `, ${user.name.split(" ")[0]}` : ""}.
        </h1>
        <p className="text-sm text-muted-foreground">Pick a module to start — your activity & traces appear in observability.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label="Total requests" value={kpis.total_requests} accent={`${kpis.requests_7d} in last 7d`} />
        <Kpi label="Threads" value={kpis.threads} accent="All modules" />
        <Kpi label="Documents" value={kpis.documents} accent="Indexed in Qdrant" />
        <Kpi label="Errors" value={kpis.errors} accent="All-time" />
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">Modules</h2>
          <span className="text-xs text-muted-foreground">5 ready</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES.map((m, i) => <ModuleTile key={m.key} module={m} index={i} />)}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">Recent activity</h2>
          <Link to="/observability" className="text-xs text-muted-foreground hover:text-foreground">View all</Link>
        </div>
        <Card className="border-border/70 bg-card">
          <div className="divide-y divide-border/70">
            {loading && (
              <div className="p-4 space-y-3">
                {SKELETON_KEYS.map((k) => <Skeleton key={k} className="h-8 w-full" />)}
              </div>
            )}
            {!loading && recent.length === 0 && (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No activity yet. Try a module above to get started.
              </div>
            )}
            {!loading && recent.map((r) => <RecentActivityRow key={r.id} row={r} />)}
          </div>
        </Card>
      </div>
    </div>
  );
}
