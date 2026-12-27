import { lazy, Suspense, useMemo } from "react";
import { useComparePuzzle, usePuzzle, useStore } from "@/store";
import { navigate } from "@/App";
import { fmt, pct } from "@/lib/format";
import { buildCompare, invalidRowTitle } from "@/lib/compare";
import { Kpi } from "@/components/Kpi";
import { Button } from "@/components/ui/button";

const Histogram = lazy(() => import("@/components/Histogram"));

export default function Compare({ id }: { id?: string }) {
  const { state } = useStore();
  if (!state.summary || !state.compare)
    return (
      <div className="space-y-5">
        <header>
          <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--sl-accent)]">Analysis · Compare</div>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] md:text-[30px]">Compare</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
            Load two submissions on the home screen to diff them puzzle by puzzle.
          </p>
        </header>
        <div className="empty">
          <div className="mb-3 text-[13px]">No second submission loaded.</div>
          <Button onClick={() => navigate("#/")}>Load a submission</Button>
        </div>
      </div>
    );
  return id ? <ComparePuzzle id={id} /> : <CompareIndex />;
}

function CompareIndex() {
  const { state } = useStore();
  const A = state.summary!;
  const B = state.compare!;

  const model = useMemo(() => buildCompare(A.rows, B.rows), [A, B]);
  const { common, onlyA, onlyB, invalidA, invalidB, invalid, sorted, deltas, net, improved, regressed, equal, scoreA, scoreB } =
    model;
  const sameSet = onlyA.length === 0 && onlyB.length === 0;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--sl-accent)]">Analysis · Compare</div>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] md:text-[30px]">Compare</h1>
          <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
            <span className="mono text-foreground/85">{A.meta.submissionName}</span> vs{" "}
            <span className="mono text-foreground/85">{B.meta.submissionName}</span>. Totals and Δ are computed on the{" "}
            <b className="font-medium text-foreground/90">{fmt(common.length)} puzzles valid in both</b>; invalid programs
            are excluded from Δ and listed in Coverage, and coverage differences are listed separately.
          </p>
        </div>
        <div className="chips">
          {sameSet ? (
            <span className="pill accent">same puzzle set</span>
          ) : (
            <span className="pill target">different puzzle counts</span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(172px,1fr))] gap-3">
        <Kpi
          label="A · score"
          tone="frost"
          value={fmt(A.global.totalScore)}
          sub={`${A.global.valid} valid${A.global.invalid ? ` · ${A.global.invalid} invalid` : ""}`}
          glossary={false}
        />
        <Kpi
          label="B · score"
          tone="violet"
          value={fmt(B.global.totalScore)}
          sub={`${B.global.valid} valid${B.global.invalid ? ` · ${B.global.invalid} invalid` : ""}`}
          glossary={false}
        />
        <Kpi
          label="Common · A → B"
          tone="gold"
          value={
            <span className="text-[19px] md:text-[21px]">
              {fmt(scoreA)} → {fmt(scoreB)}
            </span>
          }
          sub={`${common.length} valid in both`}
          glossary={false}
        />
        <Kpi
          label="Net Δ · common"
          tone={net < 0 ? "aurora" : net > 0 ? "garnet" : "aurora"}
          value={`${net > 0 ? "+" : ""}${fmt(net)}`}
          valueClass={net < 0 ? "text-[var(--sl-accent)]" : net > 0 ? "text-[var(--sl-danger)]" : undefined}
          sub={net < 0 ? "B is ahead" : net > 0 ? "A is ahead" : "tied"}
          glossary={false}
        />
        <Kpi
          label="Coverage"
          tone="aurora"
          value={`${onlyA.length} / ${onlyB.length}`}
          sub="only in A / only in B"
          glossary={false}
        />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className="panel">
          <div className="panel-head">
            <div className="panel-title">Per-puzzle Δ</div>
            <div className="panel-sub">
              {improved} better · {regressed} worse · {equal} equal · click a row
            </div>
          </div>
          <div
            className="panel-body flush table-scroll"
            style={{ maxHeight: 620, overflowY: "auto" }}
            tabIndex={0}
            role="region"
            aria-label="Per-puzzle delta table"
          >
            <table className="table">
              <thead>
                <tr>
                  <th>Puzzle</th>
                  <th className="r">A</th>
                  <th className="r">B</th>
                  <th className="r">Δ</th>
                  <th className="r">Sharing A / B</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => {
                  const d = r.la !== null && r.lb !== null ? r.lb - r.la : null;
                  return (
                    <tr key={r.id} className="clickable" onClick={() => navigate(`#/compare/${r.id}`)}>
                      <td className="mono whitespace-nowrap">
                        {r.id}
                        {!r.inB && <span className="pill ml-2 !px-1.5 !py-0">only A</span>}
                        {!r.inA && <span className="pill info ml-2 !px-1.5 !py-0">only B</span>}
                        {r.inA && !r.va && (
                          <span className="pill target ml-2 !px-1.5 !py-0" title={r.ea}>
                            A invalid
                          </span>
                        )}
                        {r.inB && !r.vb && (
                          <span className="pill target ml-2 !px-1.5 !py-0" title={r.eb}>
                            B invalid
                          </span>
                        )}
                      </td>
                      <td className="r num" title={r.inA && !r.va ? r.ea : undefined}>
                        {r.la ?? "–"}
                      </td>
                      <td className="r num" title={r.inB && !r.vb ? r.eb : undefined}>
                        {r.lb ?? "–"}
                      </td>
                      <td
                        className="r num"
                        style={{
                          color:
                            d === null
                              ? undefined
                              : d < 0
                                ? "var(--sl-accent)"
                                : d > 0
                                  ? "var(--sl-danger)"
                                  : "var(--sl-muted)",
                        }}
                      >
                        {d === null ? "–" : d > 0 ? `+${d}` : d}
                      </td>
                      <td className="r num">
                        {r.sa === null && r.sb === null
                          ? "–"
                          : `${r.sa !== null ? pct(r.sa) : "–"} / ${r.sb !== null ? pct(r.sb) : "–"}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div className="panel-title">Δ distribution</div>
              <div className="panel-sub">B − A, common puzzles</div>
            </div>
            <div className="panel-body">
              {deltas.length ? (
                <>
                  <Suspense fallback={<div className="empty" style={{ height: 150 }}>Loading chart…</div>}>
                    <Histogram
                      values={deltas}
                      bins={22}
                      color="var(--sl-accent)"
                      marker={{ value: 0, label: "no change" }}
                      xLabel={(v) => v.toFixed(0)}
                    />
                  </Suspense>
                  <p className="hint mt-2.5">
                    The dashed marker is Δ 0 (no change). Bars left of it are puzzles where B uses fewer instructions.
                  </p>
                </>
              ) : (
                <div className="empty">No puzzles are valid in both submissions, so there is no Δ to plot.</div>
              )}
            </div>
          </section>
          <section className="panel">
            <div className="panel-head">
              <div className="panel-title">Coverage</div>
              <div className="panel-sub">common, coverage &amp; invalid</div>
            </div>
            <div className="panel-body">
              <div className="stat-line">
                <span>Valid in both (used for Δ)</span>
                <b>{fmt(common.length)}</b>
              </div>
              <div className="stat-line">
                <span>Only in A</span>
                <b>{fmt(onlyA.length)}</b>
              </div>
              <div className="stat-line">
                <span>Only in B</span>
                <b>{fmt(onlyB.length)}</b>
              </div>
              <div className="stat-line">
                <span>Invalid in A</span>
                <b>{fmt(invalidA.length)}</b>
              </div>
              <div className="stat-line">
                <span>Invalid in B</span>
                <b>{fmt(invalidB.length)}</b>
              </div>
              <div className="stat-line">
                <span>A total instructions</span>
                <b>{fmt(A.global.totalScore)}</b>
              </div>
              <div className="stat-line">
                <span>B total instructions</span>
                <b>{fmt(B.global.totalScore)}</b>
              </div>
              {invalid.length > 0 && (
                <div className="mt-4 border-t border-border/70 pt-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground">
                      Invalid programs · excluded from Δ
                    </span>
                    <span className="pill target">{fmt(invalid.length)}</span>
                  </div>
                  <div
                    className="space-y-1 table-scroll"
                    style={{ maxHeight: 208, overflowY: "auto" }}
                    tabIndex={0}
                    role="region"
                    aria-label="Invalid programs"
                  >
                    {invalid.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => navigate(`#/compare/${r.id}`)}
                        title={invalidRowTitle(r)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-transparent px-2 py-1 text-left transition-colors hover:border-border/70 hover:bg-background/40"
                      >
                        <span className="mono truncate text-[11.5px] text-foreground/85">{r.id}</span>
                        <span className="flex shrink-0 items-center gap-1">
                          {!r.inB && <span className="pill !px-1.5 !py-0">only A</span>}
                          {!r.inA && <span className="pill info !px-1.5 !py-0">only B</span>}
                          {r.inA && !r.va && <span className="pill target !px-1.5 !py-0">A invalid</span>}
                          {r.inB && !r.vb && <span className="pill target !px-1.5 !py-0">B invalid</span>}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="hint mt-2.5">
                Raw totals are not comparable when the puzzle sets differ: a 261-row submission scores far lower than a
                1,000-row one without being better. Use the common-set Δ for that. Invalid programs are never counted as
                0-instruction programs; they stay out of common totals and Δ until fixed.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function ComparePuzzle({ id }: { id: string }) {
  const { state } = useStore();
  const a = usePuzzle(id);
  const b = useComparePuzzle(id);
  const inA = state.summary!.rows.some((r) => r.id === id);
  const inB = state.compare!.rows.some((r) => r.id === id);

  if ((inA && !a) || (inB && !b))
    return (
      <div className="loading">
        <div>
          <div className="spinner" />
          <div>Loading {id} from both submissions…</div>
        </div>
      </div>
    );

  const rows = (() => {
    if (!a && !b) return [];
    const bByValue = new Map((b?.targetsAnalysis ?? []).map((t) => [String(t.value), t]));
    const aByValue = new Map((a?.targetsAnalysis ?? []).map((t) => [String(t.value), t]));
    const values = [...new Set([...aByValue.keys(), ...bByValue.keys()])];
    return values
      .map((key) => {
        const ta = aByValue.get(key);
        const tb = bByValue.get(key);
        return {
          value: ta?.value ?? tb!.value,
          ca: ta ? ta.cost : null,
          cb: tb ? tb.cost : null,
          ua: ta ? ta.uses.length : null,
          ub: tb ? tb.uses.length : null,
        };
      })
      .sort(
        (x, y) =>
          Math.abs((y.cb ?? y.ca ?? 0) - (y.ca ?? 0)) - Math.abs((x.cb ?? x.ca ?? 0) - (x.ca ?? 0))
      );
  })();

  const delta = a && b && a.valid && b.valid ? b.programLength - a.programLength : null;

  return (
    <div className="space-y-5">
      <div className="crumbs">
        <button onClick={() => navigate("#/compare")}>Compare</button>
        <span className="sep">/</span>
        <span className="mono">{id}</span>
      </div>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="mono text-[22px] font-semibold tracking-[-0.02em] md:text-[26px]">{id}</h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
            Target-level build cost in both submissions. Δ is B − A, negative means B is cheaper.
          </p>
        </div>
        <div className="chips">
          {inA && a ? (
            a.valid ? (
              <span className="pill">A · {a.programLength} instr</span>
            ) : (
              <span className="pill target" title={a.error?.message}>
                A · invalid
              </span>
            )
          ) : (
            <span className="pill">A · not present</span>
          )}
          {inB && b ? (
            b.valid ? (
              <span className="pill info">B · {b.programLength} instr</span>
            ) : (
              <span className="pill target" title={b.error?.message}>
                B · invalid
              </span>
            )
          ) : (
            <span className="pill">B · not present</span>
          )}
          {delta !== null && (
            <span className="pill accent">
              Δ {delta > 0 ? "+" : ""}
              {delta}
            </span>
          )}
        </div>
      </header>

      {!inA && !inB ? (
        <div className="callout warn">
          <b>Not in either submission.</b> This puzzle id does not exist in A or B.
        </div>
      ) : !inA || !inB ? (
        <div className="callout info">
          This puzzle exists only in {inA ? "submission A" : "submission B"}, so there is nothing to diff. Open it in the
          main view to analyse it on its own.
        </div>
      ) : null}

      {a && !a.valid && (
        <div className="callout warn">
          <b>Submission A · invalid program.</b>{" "}
          {a.error?.step !== undefined && a.error.step >= 0 ? `Step ${a.error.step}: ` : ""}
          {a.error?.message}. Excluded from common Δ; target-level costs are not available for it.
        </div>
      )}
      {b && !b.valid && (
        <div className="callout warn">
          <b>Submission B · invalid program.</b>{" "}
          {b.error?.step !== undefined && b.error.step >= 0 ? `Step ${b.error.step}: ` : ""}
          {b.error?.message}. Excluded from common Δ; target-level costs are not available for it.
        </div>
      )}

      <section className="panel">
        <div className="panel-head">
          <div className="panel-title">Per-target build cost</div>
          <div className="panel-sub">
            {rows.length} targets
            {a && !a.valid ? " · A invalid" : ""}
            {b && !b.valid ? " · B invalid" : ""}
          </div>
        </div>
        <div className="panel-body flush">
          <div className="overflow-x-auto table-scroll" tabIndex={0} role="region" aria-label="Per-target comparison table">
            <table className="table">
              <thead>
                <tr>
                  <th>Target</th>
                  <th className="r">A cost</th>
                  <th className="r">B cost</th>
                  <th className="r">Δ</th>
                  <th className="r">Uses A / B</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const d = r.ca !== null && r.cb !== null ? r.cb - r.ca : null;
                  return (
                    <tr key={String(r.value)} style={{ cursor: "default" }}>
                      <td className="mono">{r.value.toLocaleString("en-US")}</td>
                      <td className="r num">{r.ca ?? "–"}</td>
                      <td className="r num">{r.cb ?? "–"}</td>
                      <td
                        className="r num"
                        style={{
                          color:
                            d === null
                              ? undefined
                              : d < 0
                                ? "var(--sl-accent)"
                                : d > 0
                                  ? "var(--sl-danger)"
                                  : "var(--sl-muted)",
                        }}
                      >
                        {d === null ? "–" : d > 0 ? `+${d}` : d}
                      </td>
                      <td className="r num">
                        {r.ua ?? "–"}
                        {r.ub !== null ? ` / ${r.ub}` : ""}
                      </td>
                    </tr>
                  );
                })}
                {!rows.length && (
                  <tr>
                    <td colSpan={5} className="!py-10 text-center text-muted-foreground">
                      No target-level data to compare.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
