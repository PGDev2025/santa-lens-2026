import type { ReactNode } from "react";
import { BookOpen, Calculator, FileSpreadsheet, ShieldCheck, Snowflake, Sparkles } from "lucide-react";
import { FamilyBadge, TierBadge } from "@/components/Badges";
import { navigate } from "@/App";

const OPS: [string, string, string][] = [
  ["+", "addition", "a + b"],
  ["−", "subtraction", "a − b, only when a > b"],
  ["×", "multiplication", "a × b"],
  ["÷", "exact division", "a ÷ b, only when b divides a"],
];

const RULES: [string, string][] = [
  ["1 · Positive integers", "Every register value must be a positive integer; every result must be at most value_limit."],
  ["2 · Subtraction", "Legal only when the first operand is greater than the second."],
  ["3 · Division", "Must be exact: the second operand divides the first with no remainder."],
  ["4 · Limit at every step", "Intermediate values must also stay ≤ value_limit, even if a later instruction reduces them."],
  ["5 · Defined sources", "Source registers must be defined. An instruction may overwrite a starting register; both operands are read before writing, so destination may equal a source."],
  ["6 · Targets & repeats", "A target is covered when its value appears in any register (including at the start) and stays covered if overwritten. Repeated operands are allowed; every instruction counts, including ones after all targets are covered."],
  ["7 · Program cell limit", "Santa Lens flags a program cell over 128 KiB (131,072 UTF-8 bytes of the submitted cell text). Kaggle's exact byte-counting rule is undocumented, so treat near-limit cells as approximate."],
  ["8 · Duplicate ids", "If a submission repeats an id, Santa Lens keeps the first row and ignores later ones (and reports an issue). Kaggle's handling of repeated ids is undocumented, so this rule is an assumption."],
];

const FAMILIES = ["independent", "shared", "multiplicative", "mixed", "tiny"] as const;
const TIERS = ["easy", "medium", "hard"] as const;

function Section({
  icon,
  title,
  sub,
  children,
}: {
  icon: ReactNode;
  title: string;
  sub?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-lg border border-[var(--sl-accent-line)] bg-[var(--sl-accent-soft)] text-[var(--sl-accent)]">
            {icon}
          </span>
          <div className="panel-title">{title}</div>
        </div>
        {sub && <div className="panel-sub">{sub}</div>}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/35 px-3.5 py-3">
      <div className="mono text-[19px] font-medium leading-none tracking-[-0.03em] text-foreground">{value}</div>
      <div className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.11em] text-muted-foreground">{label}</div>
    </div>
  );
}

export default function Handbook() {
  return (
    <div className="mx-auto max-w-[980px] space-y-5">
      <header>
        <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--sl-accent)]">
          Reference · Handbook
        </div>
        <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] md:text-[30px]">Elf Calculator handbook</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          The short version of the Santa 2026 rules. Write small arithmetic programs that produce every target from the
          starting registers; minimize total instructions across all 1,000 scored puzzles.
        </p>
      </header>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <Stat value="1,000" label="scored puzzles" />
        <Stat value="48" label="registers · 0…47" />
        <Stat value="4,096" label="instructions / program" />
        <Stat value="128 KiB" label="bytes / program cell" />
        <Stat value="10¹⁸" label="value_limit ceiling" />
      </div>

      <Section icon={<Calculator className="size-3.5" />} title="Calculator model" sub="4 operations · 48 registers">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="space-y-2">
            {OPS.map(([glyph, name, form]) => (
              <div
                key={name}
                className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/35 px-3 py-2"
              >
                <span className="mono grid size-7 shrink-0 place-items-center rounded-lg border border-[var(--sl-accent-line)] bg-[var(--sl-accent-soft)] text-[14px] text-[var(--sl-accent)]">
                  {glyph}
                </span>
                <span className="w-28 shrink-0 text-[12px] font-medium capitalize text-foreground">{name}</span>
                <span className="mono text-[11.5px] text-muted-foreground">{form}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 rounded-xl border border-border/70 bg-background/35 p-3.5 text-[12.5px] leading-relaxed text-muted-foreground">
            <p>
              Each puzzle has <b className="font-medium text-foreground">48 registers</b>, indexed 0 through 47. Starting
              values occupy the first registers in listed order; all others are undefined until written.
            </p>
            <p>An instruction is a 4-element JSON array:</p>
            <pre className="mono overflow-x-auto rounded-lg border border-border/70 bg-card/70 px-3 py-2 text-[11.5px] text-foreground">
              {`["op", i, j, d]`}
            </pre>
            <p>
              Reads source registers <span className="mono text-foreground/85">i</span> and{" "}
              <span className="mono text-foreground/85">j</span>, applies <span className="mono text-foreground/85">op</span>,
              and writes the result to <span className="mono text-foreground/85">d</span>. Both operands are read before
              writing.
            </p>
          </div>
        </div>
      </Section>

      <Section icon={<BookOpen className="size-3.5" />} title="Rules" sub="all instructions must be legal">
        <div className="grid gap-2.5 md:grid-cols-2">
          {RULES.map(([head, body]) => (
            <div key={head} className="rounded-xl border border-border/70 bg-background/35 p-3">
              <div className="text-[11.5px] font-semibold tracking-tight text-foreground">{head}</div>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <Section icon={<FileSpreadsheet className="size-3.5" />} title="Submission format" sub="UTF-8 CSV">
          <div className="space-y-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
            <p>
              Exactly two columns in order: <span className="mono text-foreground/85">id,program</span>. Cover every ID
              from <span className="mono text-foreground/85">scored_0001</span> through{" "}
              <span className="mono text-foreground/85">scored_1000</span> exactly once; row order does not affect the
              score.
            </p>
            <p>
              Each <span className="mono text-foreground/85">program</span> cell holds a JSON array of instructions. Every
              instruction costs 1 — including repeated sources, redundant values, or instructions after all targets are
              covered.
            </p>
            <div className="rounded-xl border border-[var(--sl-target-line)] bg-[var(--sl-target-soft)] px-3 py-2 text-[12px] text-[var(--sl-target)]">
              Score = total instructions across all 1,000 programs (lower is better). No partial credit: all programs
              must replay legally and cover every target.
            </div>
          </div>
        </Section>

        <Section icon={<Snowflake className="size-3.5" />} title="Datasets" sub="puzzles & practice">
          <div className="space-y-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
            <p>
              <b className="font-medium text-foreground">puzzles.csv</b> — 1,000 scored puzzles with 5 columns:{" "}
              <span className="mono text-foreground/80">id</span>,{" "}
              <span className="mono text-foreground/80">starting_values</span>,{" "}
              <span className="mono text-foreground/80">targets</span>,{" "}
              <span className="mono text-foreground/80">value_limit</span>,{" "}
              <span className="mono text-foreground/80">registers</span>. Targets are sorted increasing; value_limit ≤ 10¹⁸.
            </p>
            <p>
              <b className="font-medium text-foreground">practice_puzzles.csv</b> — 200 unscored practice puzzles with the
              same columns plus <span className="mono text-foreground/80">family</span>,{" "}
              <span className="mono text-foreground/80">design_tier</span> and{" "}
              <span className="mono text-foreground/80">lower_bound</span>.
            </p>
            <p>
              Practice over-represents <span className="mono text-foreground/80">tiny</span> puzzles and has different
              family proportions than the scored set, so family badges reflect practice metadata only.
            </p>
          </div>
        </Section>
      </div>

      <Section icon={<Sparkles className="size-3.5" />} title="Families, tiers & lower bound" sub="practice_puzzles.csv metadata">
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground">
              family
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FAMILIES.map((f) => (
                <FamilyBadge key={f} family={f} />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground">
              design_tier
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TIERS.map((t) => (
                <TierBadge key={t} tier={t} />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/35 px-3.5 py-3 text-[12.5px] leading-relaxed text-muted-foreground">
            <span className="mono text-foreground/85">lower_bound = len(set(targets) − set(starting_values))</span> — a
            loose trivial floor, not actually reachable in practice. Santa Lens computes the same formula deterministically
            for practice and scored puzzle files.
          </div>
        </div>
      </Section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/45 px-4 py-3 text-[12px] text-muted-foreground backdrop-blur-xl">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="size-4 text-[var(--sl-accent)]" />
          Local-first observatory: files never leave this tab.
        </span>
        <span className="flex items-center gap-3">
          <button className="link-btn" onClick={() => navigate("#/glossary")}>
            Glossary
          </button>
          <span className="faint">·</span>
          <button className="link-btn" onClick={() => navigate("#/privacy")}>
            Privacy
          </button>
        </span>
      </div>
    </div>
  );
}
