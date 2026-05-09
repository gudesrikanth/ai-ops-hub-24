import { Brain, Bot, Workflow, FileSearch, ServerCog, FileText, Code2, GitBranch, Activity, Settings, MessagesSquare, LayoutDashboard } from "lucide-react";

export const MODULES = [
  {
    key: "resume",
    title: "Resume Optimizer",
    short: "Match resume to JD with ATS scoring & rewrites.",
    icon: FileSearch,
    path: "/resume",
    color: "text-cyan-400",
  },
  {
    key: "coding",
    title: "AI Coding Assistant",
    short: "Review, refactor, debug, generate — with memory.",
    icon: Code2,
    path: "/coding",
    color: "text-emerald-400",
  },
  {
    key: "architecture",
    title: "Architecture Reviewer",
    short: "Multi-dim review: scale, security, reliability, cost.",
    icon: GitBranch,
    path: "/architecture",
    color: "text-amber-400",
  },
  {
    key: "documents",
    title: "Document Q&A",
    short: "Upload PDFs, ask questions, get cited answers.",
    icon: FileText,
    path: "/documents",
    color: "text-sky-400",
  },
  {
    key: "aiops",
    title: "AI Ops Assistant",
    short: "Triage incidents, analyze logs, generate runbooks.",
    icon: ServerCog,
    path: "/aiops",
    color: "text-rose-400",
  },
];

export const NAV_PRIMARY = [
  { key: "dashboard", title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  ...MODULES.map((m) => ({ key: m.key, title: m.title, path: m.path, icon: m.icon })),
];

export const NAV_SECONDARY = [
  { key: "threads", title: "Threads", path: "/threads", icon: MessagesSquare },
  { key: "observability", title: "Observability", path: "/observability", icon: Activity },
  { key: "settings", title: "Settings", path: "/settings", icon: Settings },
];

export const MODELS = [
  { value: "llama-3.3-70b-versatile", label: "Llama 3.3 70B (default)" },
  { value: "llama-3.1-8b-instant", label: "Llama 3.1 8B (fast)" },
];

export const DEFAULT_MODEL = "llama-3.3-70b-versatile";
