import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import {
  BookOpen,
  CircleDot,
  GitCompareArrows,
  LayoutDashboard,
  Library,
  Moon,
  Scale,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
} from "lucide-react";
import { StoreProvider, useStore } from "./store";
import { ThemeProvider, useTheme } from "./theme";
import CommandPalette, { type Command } from "./components/CommandPalette";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";

const Land = lazy(() => import("./pages/Land"));
const Overview = lazy(() => import("./pages/Overview"));
const Puzzle = lazy(() => import("./pages/Puzzle"));
const Compare = lazy(() => import("./pages/Compare"));
const Glossary = lazy(() => import("./pages/Glossary"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Handbook = lazy(() => import("./pages/Handbook"));

export type Route =
  | { name: "land" }
  | { name: "analysis" }
  | { name: "puzzle"; id: string; tab: string; target?: string }
  | { name: "compare"; id?: string }
  | { name: "handbook" }
  | { name: "glossary" }
  | { name: "privacy" };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "analysis" && parts[1])
    return { name: "puzzle", id: parts[1], tab: parts[2] || "build", target: parts[3] };
  if (parts[0] === "analysis") return { name: "analysis" };
  if (parts[0] === "compare") return { name: "compare", id: parts[1] };
  if (parts[0] === "handbook") return { name: "handbook" };
  if (parts[0] === "glossary") return { name: "glossary" };
  if (parts[0] === "privacy") return { name: "privacy" };
  return { name: "land" };
}

/** The document is the scroll container; reset it plus any nested scroller. */
function resetScroll() {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  const scroller = document.scrollingElement;
  if (scroller) scroller.scrollTop = 0;
  document.querySelector<HTMLElement>("[data-slot=sidebar-inset]")?.scrollTo(0, 0);
}

export function navigate(path: string) {
  window.location.hash = path;
  resetScroll();
}

function PageFallback() {
  return (
    <div className="loading">
      <div>
        <div className="spinner" />
        <div>Loading view…</div>
      </div>
    </div>
  );
}

function BrandMark() {
  return (
    <svg className="size-8 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" stroke="var(--sl-line-2)" />
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="9" stroke="var(--sl-accent)" strokeOpacity="0.25" />
      <rect x="14" y="7" width="4" height="3.4" rx="1.7" fill="var(--sl-accent)" />
      <rect x="11" y="12.2" width="10" height="3.4" rx="1.7" fill="var(--sl-accent)" opacity="0.72" />
      <rect x="8" y="17.4" width="16" height="3.4" rx="1.7" fill="var(--sl-info)" opacity="0.62" />
      <rect x="13.4" y="22.6" width="5.2" height="2.8" rx="1.4" fill="var(--sl-target)" />
    </svg>
  );
}

function Shell() {
  const [hash, setHash] = useState(() => window.location.hash);
  const [rawRoute, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const { state, clear } = useStore();
  const { theme, toggle } = useTheme();
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key?.toLowerCase() === "k" || e.code === "KeyK")) {
        e.preventDefault();
        setPalette((o) => !o);
      } else if (e.key === "Escape") setPalette(false);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  useEffect(() => {
    const onHash = () => {
      const next = window.location.hash;
      setHash(next);
      setRoute(parseHash(next));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Every route/tab URL change starts at the top, including breadcrumb links and back/forward.
  useLayoutEffect(() => {
    resetScroll();
    const raf = requestAnimationFrame(resetScroll);
    return () => cancelAnimationFrame(raf);
  }, [hash]);

  const hasAnalysis = !!state.summary;
  // Without a session, analysis/puzzle URLs fall back to the landing page (and its breadcrumb).
  const route: Route =
    (rawRoute.name === "analysis" || rawRoute.name === "puzzle") && !hasAnalysis ? { name: "land" } : rawRoute;

  const commands: Command[] = useMemo(() => {
    const c: Command[] = [
      { id: "home", group: "Pages", label: "Home", run: () => navigate("#/") },
      {
        id: "overview",
        group: "Pages",
        label: "Overview",
        run: () => navigate(hasAnalysis ? "#/analysis" : "#/"),
      },
      { id: "compare", group: "Pages", label: "Compare", hint: "B − A", run: () => navigate("#/compare") },
      { id: "handbook", group: "Pages", label: "Handbook", hint: "rules", run: () => navigate("#/handbook") },
      { id: "glossary", group: "Pages", label: "Glossary", run: () => navigate("#/glossary") },
      { id: "privacy", group: "Pages", label: "Privacy", run: () => navigate("#/privacy") },
    ];
    state.summary?.rows.forEach((p) =>
      c.push({
        id: `p-${p.id}`,
        group: "Puzzles",
        label: p.id,
        hint: p.programLength === null ? "invalid" : `${p.programLength} instr`,
        run: () => navigate(`#/analysis/${p.id}`),
      })
    );
    if (route.name === "puzzle")
      ["targets", "build", "reuse", "program", "structure"].forEach((t) =>
        c.push({
          id: `t-${t}`,
          group: "Tabs",
          label: `${route.id} · ${t}`,
          run: () => navigate(`#/analysis/${route.id}/${t}`),
        })
      );
    return c;
  }, [state.summary, route, hasAnalysis]);

  let page: ReactNode;
  if (route.name === "compare") page = <Compare id={route.id} />;
  else if (route.name === "handbook") page = <Handbook />;
  else if (route.name === "glossary") page = <Glossary />;
  else if (route.name === "privacy") page = <Privacy />;
  else if (route.name === "puzzle" && hasAnalysis)
    page = <Puzzle key={route.id} id={route.id} tab={route.tab} target={route.target} />;
  else if ((route.name === "analysis" || route.name === "puzzle") && hasAnalysis) page = <Overview />;
  else page = <Land />;

  const crumbs: { label: string; href?: string }[] =
    route.name === "analysis"
      ? [{ label: "Analysis" }, { label: "Overview" }]
      : route.name === "puzzle"
        ? [{ label: "Analysis", href: "#/analysis" }, { label: route.id, href: `#/analysis/${route.id}` }, { label: route.tab }]
        : route.name === "compare"
          ? [{ label: "Analysis" }, { label: "Compare", href: route.id ? "#/compare" : undefined }, ...(route.id ? [{ label: route.id }] : [])]
          : route.name === "handbook"
            ? [{ label: "Reference" }, { label: "Handbook" }]
            : route.name === "glossary"
              ? [{ label: "Reference" }, { label: "Glossary" }]
              : route.name === "privacy"
                ? [{ label: "Reference" }, { label: "Privacy" }]
                : [{ label: "Home" }];

  const navItem = (
    label: string,
    path: string,
    active: boolean,
    icon: ReactNode,
    opts?: { count?: string; countTitle?: string; onSelect?: () => void; ariaKeyShortcuts?: string }
  ) => (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={active}
        tooltip={label}
        aria-keyshortcuts={opts?.ariaKeyShortcuts}
        onClick={opts?.onSelect ?? (() => navigate(path))}
        className={active ? "text-sidebar-foreground shadow-[inset_2px_0_0_var(--sl-accent)]" : ""}
      >
        {icon}
        <span>{label}</span>
        {opts?.count && (
          <span
            className="mono ml-auto shrink-0 text-[10px] text-sidebar-foreground/45 group-data-[collapsible=icon]:hidden"
            title={opts.countTitle}
          >
            {opts.count}
          </span>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <div className="relative min-h-svh">
      <div className="aurora-backdrop" aria-hidden>
        <div className="aurora-ribbon" />
      </div>

      <SidebarProvider className="relative z-[1]">
        <Sidebar collapsible="icon" className="lens-sidebar border-sidebar-border">
          <SidebarHeader className="border-b border-sidebar-border/70 px-2 py-3">
            <button
              type="button"
              onClick={() => navigate("#/")}
              title="Santa Lens · home"
              className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
            >
              <BrandMark />
              <span className="min-w-0 group-data-[collapsible=icon]:hidden">
                <span className="block truncate text-[14px] font-semibold leading-tight tracking-[-0.015em]">
                  santa lens
                </span>
                <span className="block truncate text-[9.5px] font-medium uppercase tracking-[0.17em] text-sidebar-foreground/50">
                  observatory
                </span>
              </span>
            </button>
          </SidebarHeader>

          <SidebarContent className="px-1 py-1">
            <SidebarGroup>
              <SidebarGroupLabel className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/45">
                Navigate
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItem(
                    "Quick jump",
                    "#",
                    false,
                    <Search />,
                    {
                      count: "⌘K",
                      onSelect: () => setPalette(true),
                      ariaKeyShortcuts: "Control+K Meta+K",
                    }
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/45">
                Analyse
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItem(
                    "Overview",
                    hasAnalysis ? "#/analysis" : "#/",
                    route.name === "analysis" || route.name === "land",
                    <LayoutDashboard />
                  )}
                  {navItem(
                    "Compare",
                    "#/compare",
                    route.name === "compare",
                    <GitCompareArrows />,
                    {
                      count: state.compare ? "A/B" : undefined,
                      countTitle: "Compare loaded · submission A vs B",
                    }
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {route.name === "puzzle" && hasAnalysis && (
              <SidebarGroup>
                <SidebarGroupLabel className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/45">
                  Open puzzle
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {navItem(
                      route.id,
                      `#/analysis/${route.id}`,
                      true,
                      <CircleDot />,
                      { count: route.tab }
                    )}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            <SidebarGroup>
              <SidebarGroupLabel className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/45">
                Reference
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItem("Handbook", "#/handbook", route.name === "handbook", <BookOpen />)}
                  {navItem("Glossary", "#/glossary", route.name === "glossary", <Library />)}
                  {navItem("Privacy", "#/privacy", route.name === "privacy", <ShieldCheck />)}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-sidebar-border/70 p-2.5">
            {hasAnalysis ? (
              <div className="space-y-1 group-data-[collapsible=icon]:hidden">
                <div className="flex items-center gap-1.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-sidebar-foreground/45">
                  <Scale className="size-3" /> session · in memory
                </div>
                <div className="mono truncate text-[11.5px] text-sidebar-foreground/85" title={state.submissionName}>
                  {state.submissionName}
                </div>
                <div className="mono text-[10.5px] text-sidebar-foreground/55">
                  score {state.summary!.global.totalScore.toLocaleString("en-US")}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clear();
                    navigate("#/");
                  }}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-sidebar-border px-2 py-1.5 text-[11px] text-sidebar-foreground/70 transition-colors hover:border-[var(--sl-danger)]/50 hover:bg-[var(--sl-danger-soft)] hover:text-[var(--sl-danger)]"
                >
                  <Trash2 className="size-3" /> Clear session
                </button>
              </div>
            ) : (
              <div className="group-data-[collapsible=icon]:hidden">
                <div className="text-[11px] leading-relaxed text-sidebar-foreground/55">
                  Local-first analysis.
                  <br />
                  No upload, no cookies, no storage.
                </div>
              </div>
            )}
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>

        <SidebarInset className="lens-inset">
          <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b border-border/60 bg-background/55 px-3 backdrop-blur-xl md:px-4">
            <SidebarTrigger className="-ml-1 text-muted-foreground" />
            <Separator orientation="vertical" className="mr-1 h-4!" />
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap gap-1.5 text-[11.5px]">
                {crumbs.map((c, i) => (
                  <span key={`${c.label}-${i}`} className="contents">
                    {i > 0 && <BreadcrumbSeparator className="text-muted-foreground/50" />}
                    <BreadcrumbItem className="min-w-0">
                      {c.href && i < crumbs.length - 1 ? (
                        <BreadcrumbLink href={c.href} className="mono truncate text-muted-foreground">
                          {c.label}
                        </BreadcrumbLink>
                      ) : (
                        <BreadcrumbPage className="mono truncate text-foreground">{c.label}</BreadcrumbPage>
                      )}
                    </BreadcrumbItem>
                  </span>
                ))}
              </BreadcrumbList>
            </Breadcrumb>

            <div className="ml-auto flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPalette(true)}
                aria-keyshortcuts="Control+K Meta+K"
                className="h-8 gap-2 rounded-lg border-border/80 bg-card/50 px-2.5 text-[11.5px] text-muted-foreground backdrop-blur"
              >
                <Search className="size-3.5" />
                <span className="hidden sm:inline">Quick jump</span>
                <kbd className="mono hidden rounded border border-border/70 bg-background/60 px-1 text-[9.5px] sm:inline">
                  ⌘K
                </kbd>
              </Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={toggle}
                    aria-label={theme === "dark" ? "Switch to Daybreak light theme" : "Switch to Aurora dark theme"}
                    className="size-8 rounded-lg border-border/80 bg-card/50 text-muted-foreground backdrop-blur hover:text-[var(--sl-accent)]"
                  >
                    {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {theme === "dark" ? "Daybreak theme" : "Aurora theme"}
                </TooltipContent>
              </Tooltip>
            </div>
          </header>

          <div className="relative mx-auto w-full max-w-[1420px] flex-1 px-4 pb-24 pt-5 md:px-7 md:pt-6">
            <Suspense fallback={<PageFallback />}>{page}</Suspense>
          </div>
        </SidebarInset>
      </SidebarProvider>

      <CommandPalette open={palette} commands={commands} onClose={() => setPalette(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <StoreProvider>
        <TooltipProvider delayDuration={180}>
          <Shell />
        </TooltipProvider>
      </StoreProvider>
    </ThemeProvider>
  );
}
