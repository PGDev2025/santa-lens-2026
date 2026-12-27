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
  items: { label: string; title?: string; a: number; b?: number }[];
  max?: number;
  bare?: boolean;
  onHover?: (label: string | null) => void;
}) {
  const m = max ?? Math.max(...items.map((i) => i.a + (i.b ?? 0)), 1);
  return (
    <div>
      {items.map((it, idx) => (
        <div className="bar-row" key={`${it.label}-${idx}`} onMouseEnter={() => onHover?.(it.label)} onMouseLeave={() => onHover?.(null)}>
          <div className="bar-label" title={it.title ?? it.label}>{it.label}</div>
          <div className={"bar-track" + (bare ? " bare" : "")} title={`${it.title ?? it.label}: ${it.a}${it.b ? ` own + ${it.b} shared` : ""}`}>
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
