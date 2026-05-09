import React, { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { ChevronsLeft, ChevronsRight, Menu, LogOut, User as UserIcon, Sparkles } from "lucide-react";
import { useAuth } from "../lib/auth";
import { NAV_PRIMARY, NAV_SECONDARY } from "../lib/constants";
import { Button } from "./ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "./ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "./ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";

function NavItem({ item, collapsed }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      data-testid={`nav-${item.key}`}
      className={({ isActive }) =>
        `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-[background-color,color] duration-150 ${
          isActive
            ? "bg-accent text-foreground"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
        }`
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="truncate">{item.title}</span>}
    </NavLink>
  );
}

function NavBody({ collapsed }) {
  return (
    <nav className="flex h-full flex-col gap-1">
      <div className={`px-3 ${collapsed ? "sr-only" : ""}`}>
        <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70 mt-2 mb-1">
          Workspace
        </div>
      </div>
      <div className="flex flex-col gap-0.5">
        {NAV_PRIMARY.map((item) => (
          <NavItem key={item.key} item={item} collapsed={collapsed} />
        ))}
      </div>
      <div className="my-3 h-px bg-border/70 mx-3" />
      <div className={`px-3 ${collapsed ? "sr-only" : ""}`}>
        <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-1">
          System
        </div>
      </div>
      <div className="flex flex-col gap-0.5">
        {NAV_SECONDARY.map((item) => (
          <NavItem key={item.key} item={item} collapsed={collapsed} />
        ))}
      </div>
      <div className="mt-auto px-3 pb-3 pt-4">
        {!collapsed && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgb(52,211,153)]" />
            Backend connected
          </div>
        )}
      </div>
    </nav>
  );
}

function Brand({ collapsed }) {
  return (
    <div className={`flex items-center gap-2.5 px-4 py-4 border-b border-border/70 ${collapsed ? "justify-center px-2" : ""}`}>
      <div className="relative grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Sparkles className="h-4 w-4" />
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold" style={{ fontFamily: "var(--display)" }}>AI Ops Hub</span>
          <span className="text-[11px] text-muted-foreground">LangChain • LangGraph</span>
        </div>
      )}
    </div>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-dvh">
      {/* Desktop layout */}
      <div className="hidden md:grid h-dvh" style={{ gridTemplateColumns: `${collapsed ? "72px" : "272px"} 1fr` }}>
        <aside
          data-testid="app-left-rail"
          className="border-r border-border/70 bg-[hsl(var(--surface-1))] flex flex-col"
        >
          <Brand collapsed={collapsed} />
          <div className="flex-1 overflow-y-auto py-2">
            <NavBody collapsed={collapsed} />
          </div>
          <div className="border-t border-border/70 p-2 flex items-center justify-between">
            {!collapsed && (
              <div className="flex items-center gap-2 px-2 truncate">
                <Avatar className="h-7 w-7">
                  <AvatarImage src={user?.picture || undefined} alt={user?.email} />
                  <AvatarFallback>{(user?.email || "U")[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col leading-tight truncate">
                  <span className="text-xs font-medium truncate max-w-[140px]">{user?.name || user?.email}</span>
                  <span className="text-[10px] text-muted-foreground truncate max-w-[140px]">{user?.email}</span>
                </div>
              </div>
            )}
            <Button
              data-testid="sidebar-collapse-toggle"
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar"
            >
              {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            </Button>
          </div>
        </aside>
        <main className="flex flex-col min-w-0">
          <TopBar user={user} onLogout={handleLogout} />
          <div className="flex-1 min-h-0 overflow-y-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile layout */}
      <div className="md:hidden flex h-dvh flex-col">
        <header className="flex items-center justify-between border-b border-border/70 bg-[hsl(var(--surface-1))] px-3 py-2">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" data-testid="mobile-menu-button">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-[hsl(var(--surface-1))]">
              <Brand collapsed={false} />
              <div className="py-2">
                <NavBody collapsed={false} />
              </div>
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <div className="relative grid h-7 w-7 place-items-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <span className="text-sm font-semibold">AI Ops Hub</span>
          </div>
          <UserMenuButton user={user} onLogout={handleLogout} />
        </header>
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function TopBar({ user, onLogout }) {
  return (
    <div className="flex h-14 items-center justify-between border-b border-border/70 bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/50 px-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">v1.0</Badge>
        <span className="hidden sm:inline">An open-source LangChain & LangGraph hub for engineers.</span>
      </div>
      <UserMenuButton user={user} onLogout={onLogout} />
    </div>
  );
}

function UserMenuButton({ user, onLogout }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2" data-testid="user-menu">
          <Avatar className="h-6 w-6">
            <AvatarImage src={user?.picture || undefined} alt={user?.email} />
            <AvatarFallback>{(user?.email || "U")[0].toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="hidden sm:inline text-xs">{user?.name || user?.email}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="text-xs font-medium truncate">{user?.name || "Account"}</span>
          <span className="text-[10px] text-muted-foreground truncate">{user?.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onLogout} data-testid="user-menu-logout">
          <LogOut className="h-4 w-4 mr-2" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
