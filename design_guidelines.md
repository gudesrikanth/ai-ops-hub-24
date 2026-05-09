{
  "brand": {
    "product_name": "Engineer AI Hub",
    "design_personality": [
      "developer-grade",
      "high-signal / low-noise",
      "dense but breathable",
      "premium dark UI",
      "terminal-adjacent",
      "trustworthy + fast"
    ],
    "north_star": "Make 5 AI modules feel like one cohesive tool: consistent left-rail navigation, consistent thread model, consistent chat/composer patterns, and consistent observability surfaces."
  },

  "design_tokens": {
    "notes": [
      "Use shadcn tokens in index.css (HSL vars). Replace defaults with this palette.",
      "Dark is default. Light theme optional but supported.",
      "No purple for AI chat surfaces. Use teal/cyan accents.",
      "Avoid gradients except subtle hero/empty-state backdrops (<20% viewport)."
    ],

    "css_vars_index_css": {
      "font_import": "@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');",
      "root_light": {
        "--background": "210 40% 98%",
        "--foreground": "222 47% 11%",
        "--card": "0 0% 100%",
        "--card-foreground": "222 47% 11%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "222 47% 11%",
        "--primary": "186 72% 34%",
        "--primary-foreground": "210 40% 98%",
        "--secondary": "210 40% 96%",
        "--secondary-foreground": "222 47% 11%",
        "--muted": "210 40% 96%",
        "--muted-foreground": "215 16% 47%",
        "--accent": "186 72% 92%",
        "--accent-foreground": "222 47% 11%",
        "--destructive": "0 72% 51%",
        "--destructive-foreground": "210 40% 98%",
        "--border": "214 32% 91%",
        "--input": "214 32% 91%",
        "--ring": "186 72% 34%",
        "--radius": "0.75rem",
        "--chart-1": "186 72% 34%",
        "--chart-2": "199 89% 48%",
        "--chart-3": "160 84% 39%",
        "--chart-4": "43 96% 56%",
        "--chart-5": "0 84% 60%"
      },
      "root_dark": {
        "--background": "222 47% 6%",
        "--foreground": "210 40% 98%",
        "--card": "222 47% 9%",
        "--card-foreground": "210 40% 98%",
        "--popover": "222 47% 9%",
        "--popover-foreground": "210 40% 98%",
        "--primary": "186 72% 42%",
        "--primary-foreground": "222 47% 6%",
        "--secondary": "222 35% 14%",
        "--secondary-foreground": "210 40% 98%",
        "--muted": "222 35% 14%",
        "--muted-foreground": "215 20% 70%",
        "--accent": "186 60% 16%",
        "--accent-foreground": "210 40% 98%",
        "--destructive": "0 62% 38%",
        "--destructive-foreground": "210 40% 98%",
        "--border": "222 28% 18%",
        "--input": "222 28% 18%",
        "--ring": "199 89% 48%",
        "--radius": "0.75rem",
        "--chart-1": "186 72% 42%",
        "--chart-2": "199 89% 48%",
        "--chart-3": "160 84% 39%",
        "--chart-4": "43 96% 56%",
        "--chart-5": "0 84% 60%"
      },
      "extra_custom_props": {
        "--surface-1": "222 47% 8%",
        "--surface-2": "222 35% 12%",
        "--surface-3": "222 28% 16%",
        "--shadow-soft": "0 10px 30px rgba(0,0,0,0.35)",
        "--shadow-hard": "0 18px 60px rgba(0,0,0,0.55)",
        "--mono": "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
        "--sans": "'Inter', ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, 'Apple Color Emoji', 'Segoe UI Emoji'",
        "--display": "'Space Grotesk', var(--sans)",
        "--grid-max": "1200px",
        "--rail-w": "272px",
        "--rail-w-collapsed": "72px"
      }
    },

    "tailwind_utility_patterns": {
      "app_shell": "min-h-dvh bg-background text-foreground",
      "page_container": "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8",
      "surface_card": "rounded-xl border bg-card text-card-foreground shadow-[var(--shadow-soft)]",
      "surface_panel": "rounded-xl border bg-[hsl(var(--surface-1))] shadow-[var(--shadow-soft)]",
      "hairline_border": "border-border/70",
      "muted_text": "text-muted-foreground",
      "mono": "font-mono",
      "tabular_nums": "[font-variant-numeric:tabular-nums]",
      "focus_ring": "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    }
  },

  "typography": {
    "font_pairing": {
      "display": "Space Grotesk (500/600/700)",
      "body": "Inter (400/500/600/700)",
      "code": "JetBrains Mono (400/500/600)"
    },
    "scale": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.02em] font-[var(--display)]",
      "h2": "text-base md:text-lg font-medium text-muted-foreground",
      "section_title": "text-lg font-semibold tracking-[-0.01em]",
      "body": "text-sm md:text-base leading-6",
      "small": "text-xs text-muted-foreground",
      "code_block": "text-xs md:text-sm font-mono leading-6"
    },
    "numbers": {
      "rule": "Use tabular numbers for metrics and timestamps.",
      "class": "[font-variant-numeric:tabular-nums]"
    }
  },

  "layout_system": {
    "grid": {
      "desktop": "12-col grid, gap-6",
      "mobile": "single column, gap-4",
      "bento": "Use 2x2 and 3x2 bento cards on dashboard; keep card headers aligned."
    },
    "app_shell": {
      "structure": [
        "Left rail (nav + module switch + threads shortcut)",
        "Top bar (breadcrumbs + global command/search + user menu)",
        "Main content (page-specific)",
        "Optional right inspector (citations/tool traces) on wide screens"
      ],
      "left_rail_behavior": [
        "Desktop: resizable (shadcn Resizable) between 240–320px.",
        "Collapsed mode: icon-only at 72px.",
        "Mobile: rail becomes Sheet/Drawer."
      ]
    },
    "density": {
      "rule": "Dense information, but increase padding: cards p-5, forms gap-3/4, chat composer p-3.",
      "avoid": "Do not center-align whole pages; use left-aligned reading flow."
    }
  },

  "components": {
    "component_path": {
      "navigation": [
        "/app/frontend/src/components/ui/navigation-menu.jsx",
        "/app/frontend/src/components/ui/sheet.jsx",
        "/app/frontend/src/components/ui/breadcrumb.jsx",
        "/app/frontend/src/components/ui/tooltip.jsx",
        "/app/frontend/src/components/ui/command.jsx"
      ],
      "surfaces": [
        "/app/frontend/src/components/ui/card.jsx",
        "/app/frontend/src/components/ui/separator.jsx",
        "/app/frontend/src/components/ui/scroll-area.jsx",
        "/app/frontend/src/components/ui/resizable.jsx"
      ],
      "forms": [
        "/app/frontend/src/components/ui/input.jsx",
        "/app/frontend/src/components/ui/textarea.jsx",
        "/app/frontend/src/components/ui/select.jsx",
        "/app/frontend/src/components/ui/switch.jsx",
        "/app/frontend/src/components/ui/checkbox.jsx",
        "/app/frontend/src/components/ui/progress.jsx"
      ],
      "feedback": [
        "/app/frontend/src/components/ui/sonner.jsx",
        "/app/frontend/src/components/ui/skeleton.jsx",
        "/app/frontend/src/components/ui/alert.jsx",
        "/app/frontend/src/components/ui/badge.jsx"
      ],
      "overlays": [
        "/app/frontend/src/components/ui/dialog.jsx",
        "/app/frontend/src/components/ui/drawer.jsx",
        "/app/frontend/src/components/ui/popover.jsx",
        "/app/frontend/src/components/ui/dropdown-menu.jsx",
        "/app/frontend/src/components/ui/hover-card.jsx"
      ],
      "data_display": [
        "/app/frontend/src/components/ui/tabs.jsx",
        "/app/frontend/src/components/ui/table.jsx",
        "/app/frontend/src/components/ui/accordion.jsx",
        "/app/frontend/src/components/ui/collapsible.jsx"
      ]
    },

    "patterns": {
      "buttons": {
        "style": "Professional / Corporate with subtle glass for secondary",
        "primary": {
          "base": "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm",
          "hover": "hover:brightness-110",
          "active": "active:scale-[0.98]",
          "focus": "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "transition": "transition-[filter,box-shadow,background-color,color,border-color] duration-150"
        },
        "secondary": {
          "base": "inline-flex items-center justify-center gap-2 rounded-lg border bg-secondary px-4 py-2 text-sm font-medium",
          "hover": "hover:bg-secondary/70",
          "active": "active:scale-[0.98]",
          "transition": "transition-[background-color,border-color,filter] duration-150"
        },
        "ghost": {
          "base": "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground/90",
          "hover": "hover:bg-accent hover:text-accent-foreground",
          "transition": "transition-[background-color,color] duration-150"
        }
      },

      "left_rail_nav_item": {
        "class": "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-[background-color,color] duration-150",
        "active": "bg-accent text-foreground",
        "icon": "h-4 w-4 text-muted-foreground group-hover:text-foreground"
      },

      "module_tile": {
        "layout": "Card with icon, title, short description, and quick action.",
        "class": "group relative overflow-hidden rounded-xl border bg-card p-5 shadow-[var(--shadow-soft)]",
        "hover": "hover:border-border/90 hover:bg-[hsl(var(--surface-1))]",
        "micro": "On hover: show subtle top highlight line and raise shadow slightly.",
        "accent_line": "after:absolute after:inset-x-0 after:top-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-[hsl(var(--primary))] after:to-transparent after:opacity-0 group-hover:after:opacity-60 after:transition-opacity"
      },

      "chat_message": {
        "assistant": "rounded-xl border bg-[hsl(var(--surface-1))] p-4",
        "user": "rounded-xl bg-accent p-4",
        "meta": "mt-2 flex items-center gap-2 text-xs text-muted-foreground",
        "code": "prose prose-invert max-w-none prose-pre:bg-black/30 prose-pre:border prose-pre:border-border/60"
      },

      "streaming_cursor": {
        "rule": "While streaming, show a subtle blinking caret at end of assistant message.",
        "class": "inline-block h-4 w-[2px] translate-y-[2px] bg-primary/80 animate-pulse"
      },

      "composer": {
        "container": "sticky bottom-0 border-t bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60",
        "inner": "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-3",
        "row": "flex items-end gap-2",
        "textarea": "min-h-[44px] max-h-[180px] resize-none",
        "hint": "mt-2 text-xs text-muted-foreground"
      },

      "file_dropzone": {
        "class": "relative flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-[hsl(var(--surface-1))] p-6 text-sm text-muted-foreground",
        "hover": "hover:border-primary/60 hover:text-foreground transition-[border-color,color,background-color] duration-150",
        "drag_active": "border-primary bg-accent/30"
      },

      "citation_pill": {
        "class": "inline-flex items-center gap-1 rounded-full border bg-secondary px-2 py-1 text-xs text-muted-foreground hover:text-foreground hover:border-border/90 transition-[color,border-color,background-color] duration-150",
        "badge": "font-mono"
      },

      "tool_call_card": {
        "class": "rounded-xl border bg-[hsl(var(--surface-1))] p-4",
        "header": "flex items-center justify-between",
        "title": "text-sm font-semibold",
        "status_badge": "text-xs",
        "body": "mt-3 space-y-2 text-sm",
        "json": "rounded-lg border bg-black/30 p-3 font-mono text-xs overflow-auto"
      },

      "metric_kpi": {
        "card": "rounded-xl border bg-card p-5",
        "label": "text-xs text-muted-foreground",
        "value": "mt-2 text-2xl font-semibold [font-variant-numeric:tabular-nums]",
        "delta": "mt-2 inline-flex items-center gap-1 text-xs",
        "delta_pos": "text-emerald-400",
        "delta_neg": "text-red-400",
        "sparkline": "mt-3 h-10"
      }
    }
  },

  "motion": {
    "principles": [
      "Fast UI: 150ms hover transitions, 180–220ms panel open/close.",
      "No universal transition: never transition transforms globally.",
      "Use subtle elevation + border color shifts instead of big movement.",
      "Streaming: animate caret + skeleton lines; avoid layout shift."
    ],
    "framer_motion": {
      "install": "npm i framer-motion",
      "use_cases": [
        "Module tile entrance (stagger)",
        "Sidebar collapse/expand",
        "Chat message appear (fade + slight y)"
      ],
      "snippets_js": {
        "message_enter": "const messageMotion = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.18 } };"
      }
    }
  },

  "libraries": {
    "recommended": [
      {
        "name": "recharts",
        "why": "Observability charts + dashboard sparklines",
        "usage": "Use small line charts inside KPI cards; keep axes minimal; use tabular numbers."
      },
      {
        "name": "react-syntax-highlighter (lightweight alternative: prismjs)",
        "why": "Code blocks in assistant responses",
        "install": "npm i prismjs",
        "usage": "Render markdown code fences with Prism; keep background subtle (black/30) and border hairline."
      },
      {
        "name": "react-markdown + remark-gfm",
        "why": "Render assistant responses with tables, lists, code",
        "install": "npm i react-markdown remark-gfm",
        "usage": "Wrap in prose prose-invert; override pre/code styles via Tailwind classes."
      }
    ]
  },

  "route_templates": {
    "global": {
      "left_rail": {
        "sections": [
          "Brand + workspace switch",
          "Primary nav: Dashboard, Resume, Coding, Architecture, Documents, AI Ops",
          "Secondary: Threads, Observability, Settings",
          "Footer: status dot (backend connected), version"
        ],
        "data_testids": {
          "rail": "app-left-rail",
          "nav-dashboard": "nav-dashboard",
          "nav-resume": "nav-resume",
          "nav-coding": "nav-coding",
          "nav-architecture": "nav-architecture",
          "nav-documents": "nav-documents",
          "nav-aiops": "nav-aiops",
          "nav-threads": "nav-threads",
          "nav-observability": "nav-observability",
          "nav-settings": "nav-settings"
        }
      },
      "top_bar": {
        "elements": [
          "Breadcrumb",
          "Global Command (Cmd+K) using shadcn Command",
          "User menu (Avatar + Dropdown)"
        ],
        "data_testids": {
          "command-open": "global-command-open",
          "user-menu": "user-menu"
        }
      }
    },

    "/login": {
      "layout": "Split panel: left brand/benefits, right auth card.",
      "details": [
        "Background: solid dark with subtle noise overlay; optional small mesh image in corner.",
        "Auth card: Card with Google button + Dev Login button (secondary)."
      ],
      "data_testids": {
        "google-login": "login-google-button",
        "dev-login": "login-dev-bypass-button"
      }
    },

    "/dashboard": {
      "layout": "Bento grid: top row KPIs (4), then module tiles (5), then recent activity table.",
      "kpis": [
        "Total messages",
        "Threads",
        "Tokens",
        "Modules used"
      ],
      "module_tiles": "5 tiles with icon + description + last used timestamp.",
      "recent_activity": "Table with module, thread title, time, status."
    },

    "/resume": {
      "layout": "Two-column on lg: left input (upload + JD), right results (tabs).",
      "left": [
        "Dropzone for PDF/DOCX",
        "Textarea for Job Description",
        "Primary CTA: Analyze",
        "Secondary: Export suggestions"
      ],
      "right": [
        "Tabs: ATS Score, Missing Keywords, Rewrite Suggestions",
        "Progress bar for ATS score",
        "Keyword chips (Badge)"
      ],
      "data_testids": {
        "resume-upload": "resume-upload-dropzone",
        "job-description": "resume-job-description-textarea",
        "resume-analyze": "resume-analyze-button",
        "resume-results": "resume-results-panel"
      }
    },

    "/coding": {
      "layout": "3-pane: threads sidebar (left), chat (center), code input/preview (right on xl).",
      "center": [
        "Chat transcript ScrollArea",
        "Composer with model badge + streaming indicator"
      ],
      "right": [
        "Code editor-like panel (Textarea + monospace + line-number illusion)",
        "Snippets list (Accordion)"
      ],
      "data_testids": {
        "coding-thread-list": "coding-thread-list",
        "coding-chat": "coding-chat-transcript",
        "coding-composer": "coding-chat-composer",
        "coding-send": "coding-send-button",
        "coding-code-input": "coding-code-input"
      }
    },

    "/architecture": {
      "layout": "Input at top, results below in Tabs.",
      "tabs": [
        "Overview",
        "Scalability",
        "Security",
        "Reliability",
        "Cost",
        "Best Practices"
      ],
      "results": "Each tab uses Card sections with severity badges and actionable bullets.",
      "data_testids": {
        "architecture-input": "architecture-input-textarea",
        "architecture-review": "architecture-review-button",
        "architecture-results": "architecture-results"
      }
    },

    "/documents": {
      "layout": "Left library (indexed docs), center chat, right citations inspector (lg+).",
      "library": [
        "Upload dropzone",
        "Doc list with status badges (indexed, processing, failed)",
        "Search input"
      ],
      "citations": "Citations appear as pills in chat; clicking opens right inspector with chunk text + metadata.",
      "data_testids": {
        "documents-upload": "documents-upload-dropzone",
        "documents-library": "documents-library-list",
        "documents-chat": "documents-chat-transcript",
        "documents-ask": "documents-ask-button",
        "documents-citations": "documents-citations-panel"
      }
    },

    "/aiops": {
      "layout": "Chat center + tool trace timeline right (lg+).",
      "tool_trace": [
        "Each tool call is a ToolCallCard with status (running/success/error)",
        "Expandable JSON input/output",
        "Latency + timestamp"
      ],
      "data_testids": {
        "aiops-chat": "aiops-chat-transcript",
        "aiops-composer": "aiops-chat-composer",
        "aiops-tool-trace": "aiops-tool-trace-panel"
      }
    },

    "/threads": {
      "layout": "Table-first: filters row + threads table + preview drawer.",
      "filters": [
        "Module select",
        "Search",
        "Date range (optional later)"
      ],
      "preview": "Click row opens Drawer with transcript preview and resume button.",
      "data_testids": {
        "threads-table": "threads-table",
        "threads-filter-module": "threads-filter-module",
        "threads-search": "threads-search-input"
      }
    },

    "/observability": {
      "layout": "Metrics dashboard: KPI row + charts + errors table.",
      "charts": [
        "Requests over time (line)",
        "Latency p50/p95 (line)",
        "Errors by module (bar)",
        "Model usage by module (stacked bar)"
      ],
      "link": "Primary button to open LangSmith dashboard.",
      "data_testids": {
        "obs-kpis": "observability-kpi-row",
        "obs-requests-chart": "observability-requests-chart",
        "obs-latency-chart": "observability-latency-chart",
        "obs-errors-table": "observability-errors-table",
        "obs-langsmith-link": "observability-langsmith-link"
      }
    },

    "/settings": {
      "layout": "Two-column settings cards.",
      "sections": [
        "Model selector (Select)",
        "LangSmith tracing toggle (Switch)",
        "Account (Avatar + email)",
        "Danger zone (sign out)"
      ],
      "data_testids": {
        "settings-model-select": "settings-model-select",
        "settings-langsmith-toggle": "settings-langsmith-tracing-toggle",
        "settings-signout": "settings-signout-button"
      }
    }
  },

  "image_urls": {
    "decorative_mesh": [
      {
        "category": "login_background_corner",
        "description": "Subtle teal mesh used as a small corner overlay (max 15% viewport).",
        "url": "https://images.unsplash.com/photo-1708305729900-906f34a7d49d?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      },
      {
        "category": "empty_state_backdrop",
        "description": "Soft teal/blue blur for empty states behind illustration blocks (keep behind content, low opacity).",
        "url": "https://images.unsplash.com/photo-1707209856577-eeea3627f8bf?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      }
    ]
  },

  "accessibility": {
    "requirements": [
      "WCAG AA minimum contrast for all text; prefer AAA for body text on dark.",
      "Visible focus rings using ring token; never remove outline without replacement.",
      "Keyboard navigation: Command palette, sidebar, tabs, tables.",
      "Reduced motion: respect prefers-reduced-motion (disable message entrance animations)."
    ],
    "testing": {
      "data_testid_rule": "All interactive and key informational elements MUST include data-testid in kebab-case describing role.",
      "examples": [
        "data-testid=\"coding-send-button\"",
        "data-testid=\"documents-upload-dropzone\"",
        "data-testid=\"observability-requests-chart\""
      ]
    }
  },

  "instructions_to_main_agent": [
    "Replace CRA template App.css styles; do not center the app container.",
    "Update /app/frontend/src/index.css tokens to the provided HSL palette; set .dark as default on html/body.",
    "Implement AppShell with Resizable left rail + top bar; use Sheet for mobile nav.",
    "Use shadcn Command for Cmd+K global search; include module routes + recent threads.",
    "Chat: use ScrollArea for transcript; composer sticky bottom; show streaming caret + skeleton lines.",
    "Documents + AI Ops: implement right inspector panel on lg+; collapse into Drawer on mobile.",
    "Ensure every button/input/link/table row that is clickable has data-testid.",
    "Avoid gradients except small decorative overlays; never apply gradients to reading surfaces."
  ]
}

<General UI UX Design Guidelines>  
    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms
    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text
   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json

 **GRADIENT RESTRICTION RULE**
NEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc
NEVER use dark gradients for logo, testimonial, footer etc
NEVER let gradients cover more than 20% of the viewport.
NEVER apply gradients to text-heavy content or reading areas.
NEVER use gradients on small UI elements (<100px width).
NEVER stack multiple gradient layers in the same viewport.

**ENFORCEMENT RULE:**
    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors

**How and where to use:**
   • Section backgrounds (not content backgrounds)
   • Hero section header content. Eg: dark to light to dark color
   • Decorative overlays and accent elements only
   • Hero section with 2-3 mild color
   • Gradients creation can be done for any angle say horizontal, vertical or diagonal

- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**

</Font Guidelines>

- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. 
   
- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.

- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.
   
- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly
    Eg: - if it implies playful/energetic, choose a colorful scheme
           - if it implies monochrome/minimal, choose a black–white/neutral scheme

**Component Reuse:**
	- Prioritize using pre-existing components from src/components/ui when applicable
	- Create new components that match the style and conventions of existing components when needed
	- Examine existing components to understand the project's component patterns before creating new ones

**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component

**Best Practices:**
	- Use Shadcn/UI as the primary component library for consistency and accessibility
	- Import path: ./components/[component-name]

**Export Conventions:**
	- Components MUST use named exports (export const ComponentName = ...)
	- Pages MUST use default exports (export default function PageName() {...})

**Toasts:**
  - Use `sonner` for toasts"
  - Sonner component are located in `/app/src/components/ui/sonner.tsx`

Use 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.
</General UI UX Design Guidelines>
