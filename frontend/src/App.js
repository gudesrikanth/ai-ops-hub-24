import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Toaster } from "sonner";

import "./App.css";
import { AuthProvider, useAuth } from "./lib/auth";
import AppShell from "./components/AppShell";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import ResumePage from "./pages/ResumePage";
import CodingPage from "./pages/CodingPage";
import ArchitecturePage from "./pages/ArchitecturePage";
import DocumentsPage from "./pages/DocumentsPage";
import AIOpsPage from "./pages/AIOpsPage";
import ThreadsPage from "./pages/ThreadsPage";
import ObservabilityPage from "./pages/ObservabilityPage";
import SettingsPage from "./pages/SettingsPage";

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          Loading session…
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}

function AppRoutes() {
  // Force dark theme by default
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/resume" element={<ResumePage />} />
        <Route path="/coding" element={<CodingPage />} />
        <Route path="/coding/:threadId" element={<CodingPage />} />
        <Route path="/architecture" element={<ArchitecturePage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/documents/:threadId" element={<DocumentsPage />} />
        <Route path="/aiops" element={<AIOpsPage />} />
        <Route path="/aiops/:threadId" element={<AIOpsPage />} />
        <Route path="/threads" element={<ThreadsPage />} />
        <Route path="/observability" element={<ObservabilityPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="App min-h-dvh bg-background text-foreground">
          <AppRoutes />
          <Toaster position="bottom-right" richColors closeButton />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
