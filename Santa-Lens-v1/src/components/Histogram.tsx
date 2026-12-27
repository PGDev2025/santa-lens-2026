import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";

type Bin = { bin: string; index: number; from: number; to: number; count: number; range: string };

export default function Histogram({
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
    <div>
      {marker && (
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
          <span aria-hidden className="inline-block h-3 border-l border-dashed border-[var(--sl-ink-2)]" />
          <span>dashed marker · {marker.label}</span>
        </div>
      )}
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height }}
        role="img"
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
            />
          )}
          <Bar dataKey="count" fill="var(--color-count)" radius={[3, 3, 0, 0]} maxBarSize={barWidth} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </div>
  );
}
