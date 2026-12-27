import type { PuzzleSummary } from "@/engine";

export type CompareRow = {
  id: string;
  inA: boolean;
  inB: boolean;
  va: boolean;
  vb: boolean;
  /** valid program length; null when absent or invalid */
  la: number | null;
  lb: number | null;
  /** target-to-target reuse; null when absent or invalid */
  sa: number | null;
  sb: number | null;
  ea?: string;
  eb?: string;
};

export interface CompareModel {
  rows: CompareRow[];
  /** present and valid in both submissions: the only rows used for scores and Δ */
  common: CompareRow[];
  onlyA: CompareRow[];
  onlyB: CompareRow[];
  /** present in A but invalid */
  invalidA: CompareRow[];
  /** present in B but invalid */
  invalidB: CompareRow[];
  /** present in at least one submission and invalid in at least one */
  invalid: CompareRow[];
  sorted: CompareRow[];
  deltas: number[];
  net: number;
  improved: number;
  regressed: number;
  equal: number;
  scoreA: number;
  scoreB: number;
}

export function buildCompare(rowsA: PuzzleSummary[], rowsB: PuzzleSummary[]): CompareModel {
  const aById = new Map(rowsA.map((r) => [r.id, r]));
  const bById = new Map(rowsB.map((r) => [r.id, r]));
  const ids = [...new Set([...aById.keys(), ...bById.keys()])].sort();
  const rows: CompareRow[] = ids.map((id) => {
    const a = aById.get(id);
    const b = bById.get(id);
    const va = a?.valid ?? false;
    const vb = b?.valid ?? false;
    return {
      id,
      inA: !!a,
      inB: !!b,
      va,
      vb,
      // A broken program's partial executed count is not a program length.
      la: a && va ? a.programLength : null,
      lb: b && vb ? b.programLength : null,
      sa: a && va ? a.sharing : null,
      sb: b && vb ? b.sharing : null,
      ea: a?.error?.message,
      eb: b?.error?.message,
    };
  });

  // A puzzle counts as common only when it is present and valid in both.
  const common = rows.filter((r) => r.inA && r.inB && r.va && r.vb && r.la !== null && r.lb !== null);
  const onlyA = rows.filter((r) => r.inA && !r.inB);
  const onlyB = rows.filter((r) => !r.inA && r.inB);
  const invalidA = rows.filter((r) => r.inA && !r.va);
  const invalidB = rows.filter((r) => r.inB && !r.vb);
  const invalid = rows.filter((r) => (r.inA && !r.va) || (r.inB && !r.vb));

  const deltas = common.map((r) => (r.lb as number) - (r.la as number));
  const net = deltas.reduce((s, d) => s + d, 0);
  const improved = deltas.filter((d) => d < 0).length;
  const regressed = deltas.filter((d) => d > 0).length;
  const equal = deltas.filter((d) => d === 0).length;
  const scoreA = common.reduce((s, r) => s + (r.la as number), 0);
  const scoreB = common.reduce((s, r) => s + (r.lb as number), 0);

  const rank = (r: CompareRow) => (r.la !== null && r.lb !== null ? 0 : r.inA && r.inB ? 1 : 2);
  const sorted = [...rows].sort((x, y) => {
    const rx = rank(x);
    const ry = rank(y);
    if (rx !== ry) return rx - ry;
    if (rx === 0) {
      const dx = (x.lb as number) - (x.la as number);
      const dy = (y.lb as number) - (y.la as number);
      if (dx !== dy) return dx - dy;
    }
    return x.id.localeCompare(y.id);
  });

  return {
    rows,
    common,
    onlyA,
    onlyB,
    invalidA,
    invalidB,
    invalid,
    sorted,
    deltas,
    net,
    improved,
    regressed,
    equal,
    scoreA,
    scoreB,
  };
}

export function invalidRowTitle(r: CompareRow): string {
  const parts: string[] = [];
  if (r.inA) parts.push(`A: ${r.va ? "valid" : r.ea ?? "invalid"}`);
  if (r.inB) parts.push(`B: ${r.vb ? "valid" : r.eb ?? "invalid"}`);
  return `${r.id} — ${parts.join(" · ")}`;
}
