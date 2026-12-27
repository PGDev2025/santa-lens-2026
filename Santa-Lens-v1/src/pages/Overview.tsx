import { lazy, Suspense, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { useStore } from "@/store";
import { navigate } from "@/App";
import { fmt, pct } from "@/lib/format";
import { DotPlot } from "@/components/Charts";
import { Kpi } from "@/components/Kpi";
import { FamilyBadge, MetaBadges, TierBadge, countBy } from "@/components/Badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Coverage, PuzzleSummary } from "@/engine";

const Histogram = lazy(() => import("@/components/Histogram"));
const ChartFallback = () => <div className="empty" style={{ height: 150 }}>Loading chart…</div>;

const PAGE = 40;

const SORTS = [
  ["id", "id"],
  ["density", "instr/target"],
  ["score", "instructions"],
  ["sharing", "reuse"],
  ["headroom", "above floor"],
] as const;

type SortKey = (typeof SORTS)[number][0];

export default function Overview() {
  const { state, exportAnalysis } = useStore();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("id");
  const [page, setPage] = useState(0);
  const sm = state.summary;

  const rows = useMemo(() => {
    if (!sm) return [];
    const r = sm.rows.filter((p) => !q || p.id.toLowerCase().includes(q.trim().toLowerCase()));
    // Invalid programs have no program length, so numeric sorts keep them below valid ones.
    const validFirst = (x: (typeof r)[number], y: (typeof r)[number]) =>
      x.valid === y.valid ? 0 : x.valid ? -1 : 1;
    const by: Record<SortKey, (x: (typeof r)[number], y: (typeof r)[number]) => number> = {
      id: (x, y) => x.id.localeCompare(y.id),
      headroom: (x, y) => validFirst(x, y) || y.headroom - x.headroom || x.id.localeCompare(y.id),
      score: (x, y) =>
        validFirst(x, y) || (y.programLength ?? 0) - (x.programLength ?? 0) || x.id.localeCompare(y.id),
      sharing: (x, y) => validFirst(x, y) || y.sharing - x.sharing || x.id.localeCompare(y.id),
      density: (x, y) =>
        validFirst(x, y) ||
        (y.programLength === null ? 0 : y.programLength / Math.max(1, y.targets)) -
          (x.programLength === null ? 0 : x.programLength / Math.max(1, x.targets)) ||
        x.id.localeCompare(y.id),
    };
    return [...r].sort(by[sort]);
  }, [sm, q, sort]);

  if (!sm) {
    return (
      <div className="loading">
        <div>
          <div className="spinner" />
          <div>Analysing {state.total ? `${state.done} / ${state.total}` : "…"} puzzles</div>
          <div className="hint" style={{ marginTop: 6 }}>
            Replaying programs and tracing target cones in a worker.
          </div>
        </div>
      </div>
    );
  }

  const g = sm.global;
  const c = sm.coverage;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const safePage = Math.min(page, pages - 1);
  const slice = rows.slice(safePage * PAGE, safePage * PAGE + PAGE);
  const valid = sm.rows.filter(
    (p): p is PuzzleSummary & { programLength: number } => p.valid && p.programLength !== null
  );
  const familyCounts = countBy(sm.rows, "family");
  const tierCounts = countBy(sm.rows, "tier");
  const hasMeta = familyCounts.length > 0 || tierCounts.length > 0;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--sl-accent)]">Analysis · Overview</div>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] md:text-[30px]">Overview</h1>
          <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
            <span className="mono text-foreground/85">{sm.meta.submissionName}</span> against{" "}
            <span className="mono text-foreground/85">{sm.meta.puzzleSetName}</span> · {g.puzzles} puzzles · formulas v
            {sm.meta.formulasVersion}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={"pill " + (c.analysed === 0 || c.invalid ? "target" : "accent")}>
            {c.analysed === 0 ? "no puzzles" : c.invalid ? `${c.invalid} invalid` : "all valid"}
          </span>
          {c.analysed > 0 && c.analysed < c.puzzleSetSize && (
            <span className="pill info">
              {c.analysed} / {c.puzzleSetSize} puzzles
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-lg bg-card/50"
            onClick={exportAnalysis}
            disabled={c.analysed === 0}
          >
            <Download /> Export JSON
          </Button>
          {state.notice && (
            <span className="notice" role="status">
              {state.notice}
            </span>
          )}
        </div>
      </header>

      <CoverageBanner coverage={c} />

      {state.issues.length > 0 && (
        <div className="callout warn">
          <b>
            {state.issues.length} file issue{state.issues.length > 1 ? "s" : ""}.
          </b>{" "}
          {state.issues.slice(0, 3).join(" · ")}
        </div>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(172px,1fr))] gap-3">
        <Kpi
          label="Score"
          tone="aurora"
          value={fmt(g.totalScore)}
          valueClass={c.invalid ? "text-[var(--sl-danger)]" : undefined}
          help="Total instructions across all programs: the leaderboard score."
          sub={c.invalid ? "valid puzzles only · Kaggle would reject this file" : "summed instructions"}
        />
        <Kpi
          label="Lower bound ≥"
          tone="gold"
          value={fmt(g.potential)}
          help="Trivial floor: Σ |targets − starting values| over valid puzzles. Each target missing from the starting registers needs at least one instruction writing it — e.g. 32 unique targets mean a floor of 32 — but that floor is not actually reachable."
          sub="trivial floor · not reachable"
        />
        <Kpi
          label="Theoretical headroom"
          tone="violet"
          value={fmt(g.headroom)}
          help="Instructions above the trivial floor (instructions − lower bound). The floor counts targets missing from the starting registers (e.g. 32 unique targets ⇒ 32) and is not actually reachable — each target needs its own instruction, plus helper values — so this is a theoretical ceiling on savings, not real headroom."
          sub={`above trivial floor · ${pct(g.totalScore ? g.headroom / g.totalScore : 0)} of the score`}
        />
        <Kpi
          label="Target-to-target reuse"
          tone="aurora"
          value={pct(g.sharing)}
          help="Fraction of build cost that comes from reusing another target's build. Helper sharing is not counted here."
          sub="of build cost"
        />
        <Kpi
          label="Serving 2+ targets"
          tone="frost"
          value={pct(g.totalScore ? g.multiTarget / g.totalScore : 0)}
          help="Instructions that sit inside two or more target cones: real reuse, including through helper values."
          sub={`${fmt(g.multiTarget)} instructions`}
        />
      </div>

      {hasMeta && (
        <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-border/70 bg-card/45 px-4 py-3 backdrop-blur-xl">
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Practice metadata
          </span>
          {familyCounts.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <span className="text-[11px] text-muted-foreground">family</span>
              {familyCounts.map(([f, n]) => (
                <span key={f} className="inline-flex items-center gap-1.5">
                  <FamilyBadge family={f} />
                  <span className="mono text-[11px] text-muted-foreground">{n}</span>
                </span>
              ))}
            </div>
          )}
          {tierCounts.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <span className="text-[11px] text-muted-foreground">design tier</span>
              {tierCounts.map(([t, n]) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <TierBadge tier={t} />
                  <span className="mono text-[11px] text-muted-foreground">{n}</span>
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.72fr)_minmax(0,1fr)]">
        <section className="panel">
          <div className="panel-head">
            <div className="panel-title">
              Puzzles <span className="panel-sub ml-1.5 font-normal">click a row to open</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="h-8 w-[150px] bg-card/60 pl-8 text-[12px]"
                  placeholder="Filter by id…"
                  aria-label="Filter puzzles by id"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
              <div className="seg" role="group" aria-label="Sort puzzles">
                {SORTS.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={sort === key ? "on" : ""}
                    aria-pressed={sort === key}
                    onClick={() => {
                      setSort(key);
                      setPage(0);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="panel-body flush">
            {rows.length ? (
              <div className="table-scroll overflow-x-auto" tabIndex={0} role="region" aria-label="Puzzle table">
                <table className="table">
                <thead>
                  <tr>
                    <th>Puzzle</th>
                    {hasMeta && <th>Practice</th>}
                    <th className="r">Instr.</th>
                    <th className="r">Targets</th>
                    <th className="r" title="always-valid lower bound">
                      ≥ Bound
                    </th>
                    <th className="r" title="instructions above the trivial lower-bound floor (theoretical headroom; floor is not reachable)">
                      Above floor
                    </th>
                    <th className="r" title="instructions per target: comparable across puzzles">
                      Instr/tgt
                    </th>
                    <th style={{ width: 110 }}>Reuse</th>
                    <th className="r" title="reuse edges">
                      Edges
                    </th>
                    <th style={{ width: 18 }}>
                      <span className="sr-only">Open puzzle</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map((p) => (
                    <tr
                      key={p.id}
                      className="clickable"
                      tabIndex={0}
                      role="link"
                      aria-label={`Open ${p.id}`}
                      onClick={() => navigate(`#/analysis/${p.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          navigate(`#/analysis/${p.id}`);
                        }
                      }}
                    >
                      <td className="mono whitespace-nowrap">
                        {p.id}
                        {!p.valid && (
                          <span className="pill target ml-2 !px-1.5 !py-0" title={p.error?.message}>
                            invalid
                          </span>
                        )}
                      </td>
                      {hasMeta && (
                        <td>
                          <MetaBadges family={p.family} tier={p.tier} className="gap-1" />
                        </td>
                      )}
                      <td className="r num">{p.programLength ?? "–"}</td>
                      <td className="r num">{p.targets}</td>
                      <td className="r num">{p.valid ? fmt(BigInt(p.lb)) : "–"}</td>
                      <td className="r num">{p.valid ? p.headroom : "–"}</td>
                      <td className="r num">
                        {p.programLength === null ? "–" : (p.programLength / Math.max(1, p.targets)).toFixed(1)}
                      </td>
                      <td>
                        {p.valid ? (
                          <div className="flex items-center gap-2">
                            <div className="bar-track h-1.5 min-w-9 flex-1">
                              <div className="bar-fill" style={{ width: `${p.sharing * 100}%` }} />
                            </div>
                            <span className="num w-8 text-right text-[11px] text-muted-foreground">{pct(p.sharing)}</span>
                          </div>
                        ) : (
                          <span className="faint">–</span>
                        )}
                      </td>
                      <td className="r num">{p.valid ? p.reuseEdges : "–"}</td>
                      <td className="chev" aria-hidden>
                        ›
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            ) : (
              <div className="empty" role="status">
                <div className="mb-3">{q.trim() ? `No puzzles match “${q}”.` : "No puzzles in this analysis."}</div>
                {q && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8"
                    onClick={() => {
                      setQ("");
                      setPage(0);
                    }}
                  >
                    Clear filter
                  </Button>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-4 py-2.5">
              <span className="text-[11.5px] text-muted-foreground">
                {rows.length
                  ? `${rows.length} ${rows.length === 1 ? "puzzle" : "puzzles"} · page ${safePage + 1} / ${pages}`
                  : `Showing 0 of ${sm.rows.length} puzzles`}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setPage((p) => Math.max(0, Math.min(safePage, p) - 1))}
                  disabled={safePage === 0}
                  aria-label="Previous page"
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setPage((p) => Math.min(pages - 1, Math.max(safePage, p) + 1))}
                  disabled={safePage >= pages - 1}
                  aria-label="Next page"
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div className="panel-title">Theoretical headroom distribution</div>
              <div className="panel-sub">puzzles per bucket · instructions above trivial floor</div>
            </div>
            <div className="panel-body">
              {valid.length ? (
                <Suspense fallback={<ChartFallback />}>
                  <Histogram
                    values={valid.map((p) => p.headroom)}
                    bins={22}
                    color="var(--sl-target)"
                    xLabel={(v) => v.toFixed(0)}
                  />
                </Suspense>
              ) : (
                <div className="empty">No valid puzzles.</div>
              )}
            </div>
          </section>
          <section className="panel">
            <div className="panel-head">
              <div className="panel-title">Instructions per target</div>
              <div className="panel-sub">comparable across puzzles</div>
            </div>
            <div className="panel-body">
              {valid.length ? (
                <Suspense fallback={<ChartFallback />}>
                  <Histogram
                    values={valid.map((p) => p.programLength / Math.max(1, p.targets))}
                    bins={22}
                    color="var(--sl-info)"
                    xLabel={(v) => v.toFixed(1)}
                  />
                </Suspense>
              ) : (
                <div className="empty">No valid puzzles.</div>
              )}
            </div>
          </section>
          <section className="panel">
            <div className="panel-head">
              <div className="panel-title">Instructions vs. targets</div>
              <div className="panel-sub">one dot per valid puzzle</div>
            </div>
            <div className="panel-body">
              {valid.length ? (
                <DotPlot
                  points={valid.map((p) => ({
                    x: p.targets,
                    y: p.programLength,
                    label: `${p.id}: ${p.programLength} instr, ${p.targets} targets`,
                  }))}
                  xLabel="targets"
                  yLabel="instructions"
                />
              ) : (
                <div className="empty">No valid puzzles.</div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function CoverageBanner({ coverage }: { coverage: Coverage }) {
  const c = coverage;
  if (c.analysed === 0) {
    const detail = c.submissionRows
      ? `${c.submissionRows} submission row${c.submissionRows === 1 ? "" : "s"} matched none of the ${c.puzzleSetSize} puzzle ids${
          c.unknownCount
            ? ` (unknown: ${c.unknownIds.slice(0, 3).join(", ")}${c.unknownCount > 3 ? "…" : ""})`
            : ""
        }.`
      : "The submission has no rows.";
    return (
      <div className="callout warn">
        <b>Nothing to analyse.</b> {detail} Check that the submission and the puzzles file belong together.
      </div>
    );
  }
  if (!c.invalid && !c.unknownIds.length && !c.missingIds) return null;
  return (
    <div className={"callout " + (c.invalid ? "warn" : "info")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="pill accent">{c.analysed} parsed</span>
        {c.invalid > 0 && <span className="pill target">{c.invalid} invalid</span>}
        {c.unknownCount > 0 && (
          <span className="pill target">
            {c.unknownCount} unknown id{c.unknownCount === 1 ? "" : "s"}
          </span>
        )}
        {c.missingIds > 0 && <span className="pill">{c.missingIds} missing</span>}
      </div>
      <div style={{ marginTop: 7 }}>
        {c.invalid ? "Invalid programs are listed below with their first error. " : ""}
        {c.unknownCount
          ? `Unknown ids were ignored (${c.unknownIds.slice(0, 3).join(", ")}${c.unknownCount > 3 ? "…" : ""}). `
          : ""}
        {c.missingIds
          ? `${c.missingIds} puzzles from the puzzle set are not in this submission, so their scores are not included.`
          : ""}
      </div>
    </div>
  );
}
