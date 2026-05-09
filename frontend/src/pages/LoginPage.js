import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight, Terminal } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { MODULES } from "../lib/constants";

// Stable motion variants (avoid recreating object refs each render)
const HEADLINE_INITIAL = { opacity: 0, y: 8 };
const HEADLINE_ANIMATE = { opacity: 1, y: 0 };
const HEADLINE_TRANSITION = { duration: 0.4 };

const BG_GRADIENT_STYLE = {
  backgroundImage:
    "radial-gradient(60% 50% at 20% 0%, hsl(var(--primary)/0.35), transparent 60%), radial-gradient(40% 40% at 80% 30%, hsl(var(--chart-2)/0.25), transparent 60%)",
};

function GoogleIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16.1 18.9 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.3 0 10.2-2 13.9-5.4l-6.4-5.4C29.4 35 26.8 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.7l6.4 5.4C39 35.3 44 30.2 44 24c0-1.2-.1-2.4-.4-3.5z"/>
    </svg>
  );
}

function ModuleHighlights() {
  return (
    <div className="grid grid-cols-2 gap-3 max-w-md">
      {MODULES.map((m) => {
        const Icon = m.icon;
        return (
          <div key={m.key} className="flex items-start gap-2.5 rounded-lg border bg-card/40 p-3">
            <Icon className={`h-4 w-4 mt-0.5 ${m.color}`} />
            <div className="flex flex-col">
              <span className="text-xs font-medium">{m.title}</span>
              <span className="text-[10px] text-muted-foreground line-clamp-1">{m.short}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function LoginPage() {
  const { user, loading, devLogin, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [devEmail, setDevEmail] = useState("");

  useEffect(() => {
    if (!loading && user) navigate("/dashboard", { replace: true });
  }, [user, loading, navigate]);

  const handleDevLogin = async (e) => {
    e?.preventDefault?.();
    setSubmitting(true);
    try {
      await devLogin(devEmail || "dev@aiopshub.local", "");
      toast.success("Signed in (dev)");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("dev login failed", err);
      toast.error("Dev login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-dvh grid lg:grid-cols-2">
      <div className="hidden lg:flex relative bg-[hsl(var(--surface-1))] border-r border-border/70 grain overflow-hidden">
        <div className="absolute inset-0 opacity-[0.18] pointer-events-none" style={BG_GRADIENT_STYLE} />
        <div className="relative z-10 p-12 flex flex-col gap-10 w-full">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-semibold" style={{ fontFamily: "var(--display)" }}>AI Ops Hub</span>
              <span className="text-[11px] text-muted-foreground">LangChain • LangGraph • Groq</span>
            </div>
          </div>

          <motion.div initial={HEADLINE_INITIAL} animate={HEADLINE_ANIMATE} transition={HEADLINE_TRANSITION} className="max-w-md">
            <h1 className="text-4xl xl:text-5xl font-semibold tracking-tight" style={{ fontFamily: "var(--display)" }}>
              Five AI tools.<br/>One developer hub.
            </h1>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Optimize resumes, review code, audit architecture, query documents, and triage incidents — all powered by
              <span className="text-foreground font-medium"> LangChain </span> and
              <span className="text-foreground font-medium"> LangGraph </span>
              with streaming responses, persistent memory, and full observability.
            </p>
          </motion.div>

          <ModuleHighlights />

          <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
            <Terminal className="h-3.5 w-3.5" /> Built on Groq + Qdrant + LangSmith
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <Card className="w-full max-w-md p-8 border-border/70 bg-card shadow-[0_18px_60px_rgba(0,0,0,0.45)]">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold">AI Ops Hub</span>
          </div>
          <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--display)" }}>Welcome back</h2>
          <p className="text-sm text-muted-foreground mt-1">Sign in to access your AI hub.</p>

          <Button
            data-testid="login-google-button"
            onClick={googleLogin}
            disabled={submitting}
            className="mt-6 w-full justify-center gap-2 h-11"
            variant="default"
          >
            <GoogleIcon className="h-4 w-4" /> Continue with Google
          </Button>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border/70" />
            or for testing
            <div className="h-px flex-1 bg-border/70" />
          </div>

          <form onSubmit={handleDevLogin} className="space-y-3">
            <Input
              data-testid="dev-login-email"
              type="email"
              placeholder="dev@aiopshub.local"
              value={devEmail}
              onChange={(e) => setDevEmail(e.target.value)}
              autoComplete="email"
            />
            <Button
              type="submit"
              data-testid="login-dev-bypass-button"
              variant="secondary"
              className="w-full h-11 gap-2"
              disabled={submitting}
            >
              {submitting ? "Signing in…" : "Continue with Dev Login"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-[11px] text-muted-foreground leading-relaxed">
            Dev login is enabled for testing only and creates a local user. Disable in production via
            <code className="mx-1 px-1 py-0.5 rounded bg-secondary text-[10px]">ALLOW_DEV_LOGIN=false</code>.
          </p>
        </Card>
      </div>
    </div>
  );
}
