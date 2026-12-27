import type { ReactNode } from "react";
import { FamilyBadge, TierBadge } from "@/components/Badges";

const METRICS: [string, string][] = [
  ["Score", "Total number of instructions across all programs in the submission."],
  [
    "Invalid program",
    "A program that fails replay or never produces every target. Invalid puzzles are excluded from the score and from common-set Compare totals and Δ, and their instruction count is shown as “–”. Instructions that ran before the first error remain viewable in the program stream.",
  ],
  [
    "Build cost (cone)",
    "Number of instructions that must run before a target's value exists, i.e. the dependency closure of the instruction that first produces it.",
  ],
  ["Own / Shared", "A build's cone split by whether the instruction also belongs to the build of a target it reuses. Own + Shared = Build cost."],
  [
    "Target-to-target reuse",
    "1 − Σ own / Σ build cost over a puzzle's targets: how much of the build work comes from reusing another target's build. Helper sharing is not counted.",
  ],
  ["Reuse edge", "One target appearing inside another target's build. Edges point from the reused target to the build that uses it."],
  [
    "Serving 2+ targets",
    "Instructions that sit inside two or more target cones. The broad reuse measure: it counts sharing through helper values too, not only through targets.",
  ],
  ["Instr/target", "Program instructions divided by the number of targets. Comparable across puzzles of different size."],
  ["Depth", "Longest dependency chain inside a build, in instructions."],
  ["Dead instructions", "Instructions that are in no target's dependency cone: they produce nothing the score needs."],
  ["Repeated instructions", "Extra instructions spent rebuilding a value that already exists: a value built three times counts as two."],
  [
    "Lower bound ≥",
    "A value the optimal score cannot go below. The always-valid term is |targets − starting values| per puzzle: each new target needs at least one instruction that writes it, so 32 unique targets missing from the starting registers mean a lower bound of 32. It is a floor, not an achievable score — one instruction writes one value, and helper values also cost instructions. Stronger terms appear only when proven.",
  ],
  [
    "Theoretical headroom",
    "Instructions above the trivial lower-bound floor (instructions − lower bound). Because the floor is not actually reachable, this is an upper ceiling on possible savings, not real headroom.",
  ],
  [
    "Diagnostic (≈)",
    "An estimate, not a bound: cone sizes, sharing and depth describe the submitted program. A different program could do better or worse. The UI never labels diagnostics with ≥.",
  ],
];

const FAMILIES: [string, string][] = [
  ["independent", "Targets are largely unrelated to each other; little target-to-target reuse is expected."],
  ["shared", "Targets share intermediate builds, so reuse across targets matters."],
  ["multiplicative", "Targets have strong multiplicative structure (e.g. shared factors or multiples)."],
  ["mixed", "A blend of additive and multiplicative structure with no single dominant pattern."],
  ["tiny", "Small-regime puzzles used for debugging; over-represented in the practice set."],
];

const TIERS: [string, string][] = [
  ["easy", "Lower-effort practice puzzles to sanity-check the pipeline."],
  ["medium", "Middle difficulty practice puzzles."],
  ["hard", "Demanding practice puzzles with larger or trickier structure."],
];

function Row({ term, def, children }: { term: string; def?: string; children?: ReactNode }) {
  return (
    <div className="grid gap-x-5 gap-y-1.5 border-b border-border/60 px-4 py-3.5 last:border-b-0 md:grid-cols-[210px_minmax(0,1fr)]">
      <div className="text-[12.5px] font-semibold tracking-tight text-foreground">{children ?? term}</div>
      {def && <div className="text-[12.5px] leading-relaxed text-muted-foreground">{def}</div>}
    </div>
  );
}

export default function Glossary() {
  return (
    <div className="mx-auto max-w-[920px] space-y-6">
      <header>
        <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--sl-accent)]">
          Reference · Glossary
        </div>
        <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] md:text-[30px]">Glossary</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          Every metric in Santa Lens, in one place. Bounds are marked ≥, diagnostics are marked ≈. Practice metadata
          badges appear only on datasets that carry them.
        </p>
      </header>

      <section className="glass-list">
        <div className="panel-head">
          <div className="panel-title">Metrics &amp; bounds</div>
          <div className="panel-sub">{METRICS.length} terms</div>
        </div>
        <div>
          {METRICS.map(([term, def]) => (
            <Row key={term} term={term} def={def} />
          ))}
        </div>
      </section>

      <section className="glass-list">
        <div className="panel-head">
          <div className="panel-title">Puzzle families</div>
          <div className="panel-sub">family · practice_puzzles.csv</div>
        </div>
        <div>
          {FAMILIES.map(([term, def]) => (
            <Row key={term} term={term} def={def}>
              <FamilyBadge family={term} />
            </Row>
          ))}
        </div>
      </section>

      <section className="glass-list">
        <div className="panel-head">
          <div className="panel-title">Design tiers</div>
          <div className="panel-sub">design_tier · practice_puzzles.csv</div>
        </div>
        <div>
          {TIERS.map(([term, def]) => (
            <Row key={term} term={term} def={def}>
              <TierBadge tier={term} />
            </Row>
          ))}
        </div>
      </section>

      <section className="glass-list">
        <div className="panel-head">
          <div className="panel-title">Dataset fields</div>
          <div className="panel-sub">practice metadata</div>
        </div>
        <div>
          <Row
            term="lower_bound"
            def="Given in practice_puzzles.csv as len(set(targets) − set(starting_values)). Santa Lens recomputes the same formula deterministically for both practice and scored puzzle files. A loose floor, not actually reachable."
          />
          <Row
            term="family / design_tier"
            def="Supervised labels available only in the labeled practice set. They are shown as badges for inspection and are never used as inputs when replaying or scoring a submission."
          />
        </div>
      </section>
    </div>
  );
}
