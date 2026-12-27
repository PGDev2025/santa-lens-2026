import { describe, expect, it } from "vitest";
import type { PuzzleSummary } from "../src/engine";
import { buildCompare, invalidRowTitle } from "../src/lib/compare";

const row = (
  id: string,
  valid: boolean,
  programLength: number | null,
  sharing = 0.5,
  error?: string
): PuzzleSummary => ({
  id,
  valid,
  ...(error ? { error: { step: 0, message: error } } : {}),
  programLength: valid ? programLength : null,
  targets: 4,
  lb: "2",
  headroom: valid ? (programLength ?? 0) - 2 : 0,
  sharing: valid ? sharing : 0,
  reuseEdges: valid ? 1 : 0,
  coneSum: valid ? 6 : 0,
});

describe("buildCompare", () => {
  it("counts a puzzle as common only when valid in both", () => {
    const a = [
      row("good_1", true, 100, 0.5),
      row("bad_a", false, null, 0, "division is not exact"),
      row("bad_b", true, 30, 0.2),
      row("both_bad", false, null, 0, "unknown operator"),
      row("only_a", true, 10, 0.1),
    ];
    const b = [
      row("good_1", true, 120, 0.6),
      row("bad_a", true, 50, 0.4),
      row("bad_b", false, null, 0, "value_limit exceeded"),
      row("both_bad", false, null, 0, "malformed instruction"),
      row("only_b", true, 20, 0.3),
    ];
    const m = buildCompare(a, b);

    expect(m.common.map((r) => r.id)).toEqual(["good_1"]);
    expect(m.deltas).toEqual([20]);
    expect(m.net).toBe(20);
    expect(m.improved).toBe(0);
    expect(m.regressed).toBe(1);
    expect(m.equal).toBe(0);
    expect(m.scoreA).toBe(100);
    expect(m.scoreB).toBe(120);

    expect(m.onlyA.map((r) => r.id)).toEqual(["only_a"]);
    expect(m.onlyB.map((r) => r.id)).toEqual(["only_b"]);
    expect(m.invalidA.map((r) => r.id)).toEqual(["bad_a", "both_bad"]);
    expect(m.invalidB.map((r) => r.id)).toEqual(["bad_b", "both_bad"]);
    expect(m.invalid.map((r) => r.id)).toEqual(["bad_a", "bad_b", "both_bad"]);

    const badA = m.rows.find((r) => r.id === "bad_a")!;
    expect(badA.la).toBeNull();
    expect(badA.sa).toBeNull();
    expect(badA.lb).toBe(50);
    expect(badA.sb).toBe(0.4);

    const badB = m.rows.find((r) => r.id === "bad_b")!;
    expect(badB.la).toBe(30);
    expect(badB.sa).toBe(0.2);
    expect(badB.lb).toBeNull();
    expect(badB.sb).toBeNull();

    expect(m.sorted[0].id).toBe("good_1");
    expect(m.sorted.slice(-2).map((r) => r.id)).toEqual(["only_a", "only_b"]);
    expect(invalidRowTitle(m.rows.find((r) => r.id === "both_bad")!)).toMatch(/both_bad.*unknown operator.*malformed/);
  });

  it("never lets a broken file look ahead", () => {
    const valid = [row("p1", true, 500), row("p2", true, 535)];
    const broken = [row("p1", false, null, 0, "not JSON"), row("p2", false, null, 0, "not JSON")];

    const bBroken = buildCompare(valid, broken);
    expect(bBroken.common).toEqual([]);
    expect(bBroken.deltas).toEqual([]);
    expect(bBroken.net).toBe(0);
    expect(bBroken.scoreA).toBe(0);
    expect(bBroken.scoreB).toBe(0);
    expect(bBroken.invalidB.map((r) => r.id)).toEqual(["p1", "p2"]);
    expect(bBroken.invalidA).toEqual([]);
    expect(bBroken.onlyA).toEqual([]);
    expect(bBroken.onlyB).toEqual([]);

    const aBroken = buildCompare(broken, valid);
    expect(aBroken.common).toEqual([]);
    expect(aBroken.net).toBe(0);
    expect(aBroken.invalidA.map((r) => r.id)).toEqual(["p1", "p2"]);
    expect(aBroken.invalidB).toEqual([]);
  });
});
