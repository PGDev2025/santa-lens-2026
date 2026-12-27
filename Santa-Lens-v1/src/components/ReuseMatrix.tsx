import { useMemo, useState } from "react";
import type { PuzzleAnalysis } from "@/engine";
import { fmt, short } from "../lib/format";

export default function ReuseMatrix({ puzzle }: { puzzle: PuzzleAnalysis }) {
  const [onlyReused, setOnlyReused] = useState(false);
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);

  const { values, cells, rowCount, colCount } = useMemo(() => {
    const byValue = new Map(puzzle.targetsAnalysis.map((t) => [t.value, t]));
    // topological order: a target comes after every target it uses
    const depth = new Map<bigint, number>();
    const depthOf = (v: bigint): number => {
      if (depth.has(v)) return depth.get(v)!;
      depth.set(v, 0);
      const t = byValue.get(v);
      const d = t && t.uses.length ? 1 + Math.max(...t.uses.map(depthOf)) : 0;
      depth.set(v, d);
      return d;
    };
    let values = [...puzzle.targets].sort((a, b) => depthOf(a) - depthOf(b) || (a < b ? -1 : a > b ? 1 : 0));
    if (onlyReused) {
      const live = new Set<bigint>();
      for (const v of values) {
        const t = byValue.get(v)!;
        if (t.uses.length) { live.add(v); t.uses.forEach((u) => live.add(u)); }
      }
      values = values.filter((v) => live.has(v));
    }
    const pos = new Map(values.map((v, i) => [v, i]));
    const cells = values.map((v) => new Set((byValue.get(v)?.uses ?? []).map((u) => pos.get(u)!).filter((x) => x !== undefined)));
    const rowCount = values.map((v) => byValue.get(v)?.uses.length ?? 0);
    const colCount = values.map((_, c) => cells.filter((s) => s.has(c)).length);
    return { values, cells, rowCount, colCount };
  }, [puzzle, onlyReused]);

  const maxCol = colCount.length ? Math.max(...colCount) : 0;
  const hubIndex = maxCol > 0 ? colCount.indexOf(maxCol) : -1;
  const hubValue = hubIndex >= 0 ? values[hubIndex] : undefined;

  return (
    <div>
      <div className="toolbar" style={{ marginBottom: 12 }}>
        <label className="pill" style={{ cursor: "pointer", gap: 6 }}>
          <input type="checkbox" checked={onlyReused} onChange={(e) => setOnlyReused(e.target.checked)} />
          only targets with reuse
        </label>
        <span className="hint">Hover a cell to trace its row and column.</span>
      </div>

      <div className="matrix-scroll" tabIndex={0} role="region" aria-label="Target reuse matrix">
        <table className="matrix" onMouseLeave={() => setHover(null)}>
          <thead>
            <tr>
              <th><span className="sr-only">Build</span></th>
              {values.map((v, i) => (
                <th key={i} className={hover?.c === i ? "col hl" : ""} style={{ height: 58, verticalAlign: "bottom" }} title={fmt(v)}>
                  <div style={{ transform: "rotate(-55deg)", transformOrigin: "bottom left", width: 12, whiteSpace: "nowrap", textAlign: "left" }}>
                    {short(v)}
                  </div>
                </th>
              ))}
              <th style={{ paddingLeft: 8 }} title="number of targets this build reuses">uses</th>
            </tr>
          </thead>
          <tbody>
            {values.map((v, r) => (
              <tr key={r}>
                <th className={"row" + (hover?.r === r ? " hl" : "")} title={fmt(v)}>{short(v)}</th>
                {values.map((_, c) => {
                  const hit = cells[r].has(c);
                  const cross = hover && (hover.r === r || hover.c === c);
                  return (
                    <td
                      key={c}
                      className={(r === c ? "self" : hit ? "hit" : "") + (cross ? " cross" : "") + (hover?.r === r && hover?.c === c ? " focus" : "")}
                      onMouseEnter={() => setHover({ r, c })}
                      title={r === c ? fmt(v) : `${fmt(values[r])} ${hit ? "uses" : "does not use"} ${fmt(values[c])}`}
                    />
                  );
                })}
                <td className="mono" style={{ paddingLeft: 8, fontSize: 10.5, color: rowCount[r] ? "var(--sl-ink-2)" : "var(--sl-faint)" }}>
                  {rowCount[r] || ""}
                </td>
              </tr>
            ))}
            <tr>
              <th className="row" style={{ color: "var(--sl-muted)" }} title="number of builds that reuse this target">used by</th>
              {colCount.map((c, i) => (
                <td key={i} className={hover?.c === i ? "cross" : ""} style={{ background: "transparent", fontSize: 9.5, textAlign: "center", color: c ? "var(--sl-target)" : "var(--sl-faint)", fontFamily: "var(--font-mono)", width: 15 }}>
                  {c || ""}
                </td>
              ))}
              <td />
            </tr>
          </tbody>
        </table>
      </div>

      <div className="legend" style={{ marginTop: 12 }}>
        <span><i style={{ background: "var(--sl-target)", borderRadius: 2 }} /> row's build contains the column target</span>
        <span><i style={{ background: "var(--sl-panel-3)", borderRadius: 2 }} /> same target</span>
        <span className="muted">sorted by dependency depth, top → bottom</span>
      </div>
      <div className="hint" style={{ marginTop: 8 }}>
        {hubValue !== undefined ? (
          <>
            Strongest hub: <span className="mono" style={{ color: "var(--sl-target)" }} title={fmt(hubValue)}>{short(hubValue)}</span> is
            reused by {maxCol} other target{maxCol === 1 ? "" : "s"}.
          </>
        ) : (
          "No target-to-target reuse in this program."
        )}
      </div>
    </div>
  );
}
