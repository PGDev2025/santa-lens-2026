import { lazy, Suspense, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { usePuzzle, useStore } from "@/store";
import { navigate } from "@/App";
import { fmt, pct, puzzleNumber, short } from "@/lib/format";
import { downloadBlob, toCsv } from "@/lib/download";
import { CostBars } from "@/components/Charts";
import { Kpi } from "@/components/Kpi";
import { FamilyBadge, TierBadge } from "@/components/Badges";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TargetAnalysis } from "@/engine";

const TargetGraph = lazy(() => import("@/components/TargetGraph"));
const ReuseMatrix = lazy(() => import("@/components/ReuseMatrix"));
const ProgramStream = lazy(() => import("@/components/ProgramStream"));
const Structure = lazy(() => import("@/components/Structure"));

const TabLoading = ({ label }: { label: string }) => (
  <div className="empty" style={{ minHeight: 180 }}>
    Loading {label}…
  </div>
);

const TABS = [
  ["targets", "Targets"],
  ["build", "Build graph"],
  ["reuse", "Reuse"],
  ["program", "Program"],
  ["structure", "Structure"],
] as const;

const TAB_NOTE: Record<string, string> = {
  targets:
    "Every target with its build cost, how much of that build is genuinely new, and how many other targets it depends on or feeds.",
  build:
    "Pick a target on the left, then click any node to drill into its own subgraph. Amber is the node you are inspecting, blue nodes are other targets, green are starting values.",
  reuse:
    "Rows are builds, columns are targets. A filled cell means the row's build contains the column target instead of recomputing it.",
  program: "The submitted program step by step. Scrub the slider to watch the 48-register file evolve.",
  structure:
    "Helper analysis: how many intermediate values the program makes, how long each stays live, register pressure over time and which registers are occupied when.",
};

function parseTarget(raw?: string): bigint | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  try {
    return BigInt(raw);
  } catch {
    return null;
  }
}

export default function Puzzle({ id, tab, target }: { id: string; tab: string; target?: string }) {
  const { state } = useStore();
  const p = usePuzzle(id);
  const [selected, setSelected] = useState<bigint | null>(() => parseTarget(target));

  useEffect(() => {
    const v = parseTarget(target);
    if (v !== null) setSelected(v);
  }, [target]);

  const crumbs = (
    <div className="crumbs">
      <button onClick={() => navigate("#/analysis")}>Overview</button>
      <span className="sep">/</span>
      <span className="mono">{id}</span>
    </div>
  );

  const known = !!state.summary?.rows.some((r) => r.id === id);
  if (state.status === "ready" && !known)
    return (
      <div>
        {crumbs}
        <div className="callout warn flex flex-wrap items-center gap-3">
          <span>
            <b>No puzzle “{id}” in this analysis.</b> It is not in this submission, so there is nothing to open.
          </span>
          <Button variant="outline" size="sm" className="h-8" onClick={() => navigate("#/analysis")}>
            Back to overview
          </Button>
        </div>
      </div>
    );

  if (!p)
    return (
      <div>
        {crumbs}
        <div className="loading">
          <div>
            <div className="spinner" />
            <div>{state.status === "ready" ? "Loading puzzle…" : "Waiting for the analysis…"}</div>
          </div>
        </div>
      </div>
    );

  const usedBy = new Map<bigint, number>();
  p.targetsAnalysis.forEach((t) => t.usedBy.forEach((u) => usedBy.set(u, (usedBy.get(u) ?? 0) + 1)));
  const active: TargetAnalysis | undefined =
    p.targetsAnalysis.find((t) => t.value === selected) ??
    [...p.targetsAnalysis].sort((a, b) => b.cost - a.cost)[0];
  const activeTab = TABS.some(([k]) => k === tab) ? tab : "targets";

  return (
    <div className="space-y-5">
      {crumbs}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="mono text-[22px] font-semibold tracking-[-0.02em] md:text-[26px]">{p.id}</h1>
            <FamilyBadge family={p.family} />
            <TierBadge tier={p.tier} />
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
            Puzzle {puzzleNumber(p.id)} · {p.targets.length} targets ·{" "}
            {p.valid ? `${p.programLength} instructions` : "invalid program"} · value limit{" "}
            <span className="mono text-foreground/80">{fmt(p.valueLimit)}</span>
          </p>
        </div>
        <div className="grid justify-items-end gap-1.5">
          <div className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground">Starting values</div>
          <div className="chips">
            {p.starting.map((v, i) => (
              <span className="chip start" key={i}>
                r{i} · {fmt(v)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {!p.valid ? (
        <div className="space-y-4">
          <div className="callout warn">
            <b>Invalid program.</b>{" "}
            {p.error?.step !== undefined && p.error.step >= 0 ? `Step ${p.error.step}: ` : ""}
            {p.error?.message}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill accent">Program</span>
            <span className="text-[12.5px] text-muted-foreground">
              The instructions that ran before the violation. The error is the last row; use the slider to step through them.
            </span>
          </div>
          <Suspense fallback={<TabLoading label="program" />}>
            <ProgramStream puzzle={p} />
          </Suspense>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(172px,1fr))] gap-3">
            <Kpi
              label="Instructions"
              tone="aurora"
              value={p.programLength}
              help="Instructions in the submitted program."
              sub="submitted program"
            />
            <Kpi
              label="Summed build cost"
              tone="frost"
              value={fmt(p.stats.coneSum)}
              help="Summed dependency-cone size over all targets; shared work counts once per target."
              sub="summed over targets"
            />
            <Kpi
              label="Target-to-target reuse"
              tone="aurora"
              value={pct(p.stats.sharing)}
              help="Fraction of build work reused from other targets. Helper sharing is not counted here."
              sub="of build work"
            />
            <Kpi
              label="Reuse edges"
              tone="violet"
              value={p.stats.reuseEdges}
              help="Target to target dependencies inside builds."
              sub={`${p.stats.reusedTargets} of ${p.stats.targets} targets reuse another`}
            />
            <Kpi
              label="Lower bound ≥"
              tone="gold"
              value={fmt(p.lb)}
              help="Trivial floor: targets missing from the starting registers — e.g. 32 unique targets give a bound of 32. Each needs at least one instruction writing it, but the floor is not actually reachable."
              sub={`theoretical headroom ${p.headroom}`}
            />
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => navigate(`#/analysis/${id}/${v}`)}
            className="gap-3"
          >
            <TabsList
              variant="line"
              className="h-auto w-full flex-wrap justify-start gap-1 border-b border-border/70 p-0"
            >
              {TABS.map(([key, label]) => (
                <TabsTrigger
                  key={key}
                  value={key}
                  className="h-9 flex-none rounded-none px-3.5 text-[13px] text-muted-foreground data-active:text-foreground"
                >
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            <p className="text-[12.5px] leading-relaxed text-muted-foreground">
              {TAB_NOTE[activeTab] ?? TAB_NOTE.targets}
            </p>

            <TabsContent value="targets">
              <div className="split">
                <section className="panel">
                  <div className="panel-head">
                    <div className="panel-title">Per-target build cost</div>
                    <div className="flex items-center gap-2.5">
                      <div className="panel-sub">{p.targets.length} targets</div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 rounded-lg px-2.5 text-[11.5px]"
                        onClick={() =>
                          downloadBlob(
                            `${p.id}_targets.csv`,
                            toCsv(
                              ["target", "cost", "own", "shared", "depth", "uses", "used_by", "step"],
                              [...p.targetsAnalysis]
                                .sort((a, b) => b.cost - a.cost)
                                .map((t) => [
                                  t.value.toString(),
                                  t.cost,
                                  t.own,
                                  t.shared,
                                  t.depth,
                                  t.uses.length,
                                  t.usedBy.length,
                                  t.step,
                                ])
                            ),
                            "text/csv;charset=utf-8"
                          )
                        }
                      >
                        <Download /> Export CSV
                      </Button>
                    </div>
                  </div>
                  <div className="panel-body flush">
                    <div className="overflow-x-auto">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Target</th>
                            <th className="r">Cost</th>
                            <th className="r">Own</th>
                            <th className="r">Shared</th>
                            <th className="r">Depth</th>
                            <th className="r">Uses</th>
                            <th className="r">Used by</th>
                            <th className="r">Step</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...p.targetsAnalysis]
                            .sort((a, b) => b.cost - a.cost)
                            .map((t) => (
                              <tr
                                key={String(t.value)}
                                className="clickable"
                                onClick={() => navigate(`#/analysis/${id}/build/${t.value}`)}
                              >
                                <td className="mono">{fmt(t.value)}</td>
                                <td className="r num">{t.cost}</td>
                                <td className="r num" style={{ color: "var(--sl-accent)" }}>
                                  {t.own}
                                </td>
                                <td className="r num" style={{ color: "var(--sl-info)" }}>
                                  {t.shared}
                                </td>
                                <td className="r num">{t.depth}</td>
                                <td className="r num">{t.uses.length}</td>
                                <td className="r num">{t.usedBy.length}</td>
                                <td className="r num muted">{t.step < 0 ? "start" : t.step}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-head">
                    <div className="panel-title">Cost composition</div>
                    <div className="panel-sub">per target, descending</div>
                  </div>
                  <div className="panel-body">
                    <div className="legend mb-2.5">
                      <span>
                        <i style={{ background: "var(--sl-accent)" }} /> own
                      </span>
                      <span>
                        <i style={{ background: "var(--sl-info)" }} /> shared
                      </span>
                    </div>
                    <CostBars
                      items={[...p.targetsAnalysis]
                        .sort((a, b) => b.cost - a.cost)
                        .map((t) => ({ label: short(t.value), title: fmt(t.value), a: t.own, b: t.shared }))}
                      bare
                    />
                  </div>
                </section>
              </div>
            </TabsContent>

            <TabsContent value="build">
              {active ? (
                <div className="detail-grid">
                  <section className="panel">
                    <div className="panel-head">
                      <div className="panel-title">Targets</div>
                      <div className="panel-sub">by build cost</div>
                    </div>
                    <div className="panel-body flush" style={{ maxHeight: 640, overflowY: "auto" }}>
                      {[...p.targetsAnalysis]
                        .sort((a, b) => b.cost - a.cost)
                        .map((t) => (
                          <button
                            type="button"
                            key={String(t.value)}
                            onClick={() => setSelected(t.value)}
                            className={"target-row" + (t.value === active.value ? " on" : "")}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="mono truncate text-[11.5px] text-foreground/80">{fmt(t.value)}</div>
                              <div className="bar-track mt-1 h-1">
                                <div
                                  className="bar-fill"
                                  style={{ width: `${(t.cost / Math.max(p.stats.maxCost, 1)) * 100}%` }}
                                />
                              </div>
                            </div>
                            <div className="grid shrink-0 justify-items-end gap-0.5">
                              <div className="num text-[12px] text-foreground/80">{t.cost}</div>
                              {t.uses.length > 0 && (
                                <div className="mono text-[9.5px] text-[var(--sl-info)]">↺ {t.uses.length}</div>
                              )}
                            </div>
                          </button>
                        ))}
                    </div>
                  </section>

                  <section className="panel">
                    <div className="panel-head">
                      <div>
                        <div className="mono panel-title !text-[12.5px]">{fmt(active.value)}</div>
                        <div className="panel-sub">
                          build graph · {active.cost} instructions · depth {active.depth}
                        </div>
                      </div>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <span className="pill accent" title="Instructions that exist only for this target">
                          {active.own} own
                        </span>
                        <span className="pill info" title="Instructions shared with targets this one reuses">
                          {active.shared} shared
                        </span>
                        <span className="pill" title="Other targets whose build contains this target">
                          {usedBy.get(active.value) ?? 0} dependents
                        </span>
                      </div>
                    </div>
                    <div className="panel-body">
                      <Suspense fallback={<TabLoading label="build graph" />}>
                        <TargetGraph puzzle={p} target={active} />
                      </Suspense>
                    </div>
                  </section>
                </div>
              ) : (
                <div className="empty">No targets to build.</div>
              )}
            </TabsContent>

            <TabsContent value="reuse">
              <div className="split">
                <section className="panel">
                  <div className="panel-head">
                    <div className="panel-title">Target reuse matrix</div>
                    <div className="panel-sub">row's build contains column target</div>
                  </div>
                  <div className="panel-body">
                    <Suspense fallback={<TabLoading label="reuse matrix" />}>
                      <ReuseMatrix puzzle={p} />
                    </Suspense>
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-head">
                    <div className="panel-title">Most reused targets</div>
                  </div>
                  <div className="panel-body">
                    <CostBars
                      items={[...p.targetsAnalysis]
                        .sort((a, b) => b.usedBy.length - a.usedBy.length)
                        .filter((t) => t.usedBy.length > 0)
                        .slice(0, 14)
                        .map((t) => ({ label: short(t.value), title: fmt(t.value), a: t.usedBy.length }))}
                    />
                    <div className="hint mt-2.5">Number of other targets whose build contains the target.</div>
                  </div>
                </section>
              </div>
            </TabsContent>

            <TabsContent value="program">
              <Suspense fallback={<TabLoading label="program" />}>
                <ProgramStream puzzle={p} />
              </Suspense>
            </TabsContent>
            <TabsContent value="structure">
              <Suspense fallback={<TabLoading label="structure" />}>
                <Structure puzzle={p} />
              </Suspense>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
