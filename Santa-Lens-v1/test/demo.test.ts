import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { analysePuzzle, parsePuzzles, parseSubmission } from "../src/engine";

describe("bundled demo dataset", () => {
  it("contains fabricated, fully valid toy puzzles", () => {
    const root = resolve(__dirname, "../public/demo");
    const puzzlesText = readFileSync(resolve(root, "puzzles.csv"), "utf8");
    const submissionText = readFileSync(resolve(root, "submission.csv"), "utf8");
    const { puzzles, issues: puzzleIssues } = parsePuzzles(puzzlesText);
    const { rows, issues: submissionIssues } = parseSubmission(submissionText);

    expect(puzzleIssues).toEqual([]);
    expect(submissionIssues).toEqual([]);
    expect(puzzles.length).toBe(12);
    expect(rows.length).toBe(12);
    expect(puzzles.every((p) => p.id.startsWith("toy_"))).toBe(true);

    const programById = new Map(rows.map((r) => [r.id, r.program]));
    for (const puzzle of puzzles) {
      expect(programById.has(puzzle.id)).toBe(true);
      const analysis = analysePuzzle(puzzle, programById.get(puzzle.id)!);
      expect(analysis.valid, `${puzzle.id}: ${analysis.valid ? "" : analysis.error?.message}`).toBe(true);
    }
  });
});
