import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";

/* ------------------------------------------------------------------ histogram (shadcn chart / Recharts) */

type Bin = { bin: string; index: number; from: number; to: number; count: number; range: string };

export function Histogram({
  values,
  bins = 22,
  height = 150,
  color = "var(--sl-accent)",
  xLabel,
  marker,
  unit = "puzzles",
}: {
  values: number[];
  bins?: number;
  height?: number;
  color?: string;
  xLabel?: (v: number) => string;
  marker?: { value: number; label: string };
  unit?: string;
}) {
  const model = useMemo(() => {
    if (!values.length) return { data: [] as Bin[], lo: 0, hi: 0, step: 1, markerIndex: null as number | null };
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const step = (hi - lo) / bins || 1;
    const counts = new Array<number>(bins).fill(0);
    for (const v of values) {
      const k = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / step)));
      counts[k]++;
    }
    const fmtEdge = (v: number) => (xLabel ? xLabel(v) : v.toFixed(2));
    const data: Bin[] = counts.map((count, i) => ({
      bin: String(i),
      index: i,
      from: lo + i * step,
      to: lo + (i + 1) * step,
      count,
      range: `${fmtEdge(lo + i * step)} – ${fmtEdge(lo + (i + 1) * step)}`,
    }));
    let markerIndex: number | null = null;
    if (marker && marker.value >= lo && marker.value <= hi + step * 0.0001) {
      markerIndex = Math.min(bins - 1, Math.max(0, Math.floor((marker.value - lo) / step)));
    }
    return { data, lo, hi, step, markerIndex };
  }, [values, bins, xLabel, marker]);

  const config = useMemo<ChartConfig>(
    () => ({ count: { label: unit, color } }),
    [color, unit]
  );

  if (!values.length || !model.data.length) return <div className="empty">No data.</div>;

  const { data, markerIndex } = model;
  const tickIdx = [0, Math.floor(bins / 2), bins - 1];
  const tickValues = tickIdx.map((i) => data[Math.min(bins - 1, i)]?.bin).filter(Boolean) as string[];
  const barWidth = Math.max(2, Math.min(18, Math.round((520 / bins) * 0.62)));

  return (
    <ChartContainer
      config={config}
      className="aspect-auto w-full"
      style={{ height }}
      aria-label={`Histogram over ${values.length} ${unit}`}
    >
      <BarChart data={data} margin={{ top: 10, right: 6, bottom: 2, left: -14 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke="var(--sl-line)" strokeDasharray="3 4" />
        <XAxis
          dataKey="bin"
          ticks={tickValues}
          tickFormatter={(v: string) => {
            const i = Number(v);
            const b = data[i];
            if (!b) return "";
            return xLabel ? xLabel(b.from) : b.from.toFixed(b.from === Math.round(b.from) ? 0 : 1);
          }}
          tickLine={false}
          axisLine={false}
          interval={0}
          tickMargin={7}
          tick={{ fontSize: 10, fontFamily: "var(--font-mono)", fill: "var(--sl-muted)" }}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={42}
          tickCount={3}
          tick={{ fontSize: 10, fontFamily: "var(--font-mono)", fill: "var(--sl-muted)" }}
        />
        <ChartTooltip
          cursor={{ fill: "color-mix(in oklab, var(--sl-ink) 7%, transparent)", radius: 4 }}
          content={({ active, payload }) => {
            const row = active && payload && payload.length ? (payload[0].payload as Bin) : null;
            if (!row) return null;
            return (
              <div className="rounded-lg border border-border/70 bg-popover/95 px-2.5 py-1.5 text-[11px] shadow-xl backdrop-blur">
                <div className="mono text-muted-foreground">{row.range}</div>
                <div className="mono mt-0.5 text-foreground">
                  {row.count} {unit.slice(0, -1)}
                  {row.count === 1 ? "" : "s"}
                </div>
              </div>
            );
          }}
        />
        {marker && markerIndex !== null && data[markerIndex] && (
          <ReferenceLine
            x={data[markerIndex].bin}
            stroke="var(--sl-ink-2)"
            strokeDasharray="3 4"
            strokeWidth={1}
            label={{
              value: marker.label,
              position: "insideTopRight",
              fill: "var(--sl-muted)",
              fontSize: 9.5,
              fontFamily: "var(--font-mono)",
            }}
          />
        )}
        <Bar dataKey="count" fill="var(--color-count)" radius={[3, 3, 0, 0]} maxBarSize={barWidth} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}

/* ------------------------------------------------------------------ dot plot (hand-drawn SVG) */

export type Pt = { x: number; y: number; label?: string; color?: string; r?: number };

const W = 520;

export function DotPlot({
  points,
  height = 190,
  xLabel,
  yLabel,
}: {
  points: Pt[];
  height?: number;
  xLabel: string;
  yLabel: string;
}) {
  const H = height;
  const padL = 44, padB = 26, padR = 10, padT = 10;
  if (!points.length) return <div className="empty">No data.</div>;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = (v: number) => padL + ((v - x0) / (x1 - x0 || 1)) * (W - padL - padR);
  const sy = (v: number) => padT + (1 - (v - y0) / (y1 - y0 || 1)) * (H - padT - padB);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${yLabel} vs ${xLabel}`} style={{ display: "block" }}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} x1={padL} x2={W - padR} y1={padT + f * (H - padT - padB)} y2={padT + f * (H - padT - padB)} stroke="var(--sl-line)" strokeDasharray="3 4" />
      ))}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={sx(p.x)} cy={sy(p.y)} r={p.r ?? 3} fill={p.color ?? "var(--sl-accent)"} opacity={0.62} stroke="var(--sl-accent)" strokeOpacity={0.35} strokeWidth={0.6}>
            {p.label && <title>{p.label}</title>}
          </circle>
          {p.r && p.r > 4 && (
            <circle cx={sx(p.x)} cy={sy(p.y)} r={p.r + 1.5} fill="none" stroke={p.color ?? "var(--sl-accent)"} strokeOpacity={0.45} strokeWidth={1} />
          )}
        </g>
      ))}
      <text x={(padL + W - padR) / 2} y={H - 4} fontSize="10" fill="var(--sl-muted)" textAnchor="middle">{xLabel}</text>
      <text transform={`translate(11 ${(H - padB) / 2 + padT / 2}) rotate(-90)`} fontSize="10" fill="var(--sl-muted)" textAnchor="middle">{yLabel}</text>
      {[0, 0.5, 1].map((f) => (
        <text key={f} x={padL - 6} y={padT + (1 - f) * (H - padT - padB) + 3} fontSize="10" fill="var(--sl-muted)" textAnchor="end" fontFamily="var(--font-mono)">
          {(y0 + f * (y1 - y0)).toFixed(0)}
        </text>
      ))}
      <text x={padL} y={H - padB + 12} fontSize="10" fill="var(--sl-muted)" fontFamily="var(--font-mono)">{x0.toFixed(0)}</text>
      <text x={W - padR} y={H - padB + 12} fontSize="10" fill="var(--sl-muted)" textAnchor="end" fontFamily="var(--font-mono)">{x1.toFixed(0)}</text>
    </svg>
  );
}

/* ------------------------------------------------------------------ cost bars */

export function CostBars({
  items,
  max,
  bare,
  onHover,
}: {
  items: { label: string; a: number; b?: number }[];
  max?: number;
  bare?: boolean;
  onHover?: (label: string | null) => void;
}) {
  const m = max ?? Math.max(...items.map((i) => i.a + (i.b ?? 0)), 1);
  return (
    <div>
      {items.map((it, idx) => (
        <div className="bar-row" key={`${it.label}-${idx}`} onMouseEnter={() => onHover?.(it.label)} onMouseLeave={() => onHover?.(null)}>
          <div className="bar-label" title={it.label}>{it.label}</div>
          <div className={"bar-track" + (bare ? " bare" : "")} title={`${it.label}: ${it.a}${it.b ? ` own + ${it.b} shared` : ""}`}>
            <div className="bar-fill" style={{ width: `${(it.a / m) * 100}%` }} />
            {!!it.b && <div className="bar-fill borrowed" style={{ width: `${(it.b / m) * 100}%` }} />}
          </div>
          <div className="bar-value">{it.a + (it.b ?? 0)}</div>
        </div>
      ))}
      {!items.length && <div className="empty">Nothing to show.</div>}
    </div>
  );
}
