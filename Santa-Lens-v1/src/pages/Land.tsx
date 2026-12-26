import { Activity, GitBranch, ShieldCheck, Sparkles } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { useStore } from "@/store";
import { navigate } from "@/App";

const CAPABILITIES = ["Overview", "Per-target build graphs", "Reuse matrix", "Program replay", "Helper structure", "Family & tier badges"];

const FACTS: [string, string][] = [
  ["1,000", "scored puzzles"],
  ["48", "registers"],
  ["4,096", "instructions / program"],
  ["10¹⁸", "value limit"],
];

const POINTS = [
  {
    icon: Activity,
    title: "Every instruction accounted for",
    body: "Score, per-puzzle cones, own vs shared work and dead instructions - replayed and traced in your browser.",
  },
  {
    icon: GitBranch,
    title: "Reuse you can actually see",
    body: "Per-target build graphs, the target reuse matrix and register occupancy for every submitted program.",
  },
  {
    icon: ShieldCheck,
    title: "Nothing leaves the tab",
    body: "No account, no upload, no cookies, no storage. Close the browser and the whole analysis is gone.",
  },
];

export default function Land() {
  const { state } = useStore();
  const lostSession = state.status === "idle" && /analysis|compare|puzzle/.test(window.location.hash);
  return (
    <div className="mx-auto max-w-5xl">
      <section className="rise relative pt-2 text-center md:pt-8">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-[min(760px,92vw)] -translate-x-1/2 rounded-full opacity-50 blur-3xl"
          style={{
            background:
              "radial-gradient(closest-side, color-mix(in oklab, var(--sl-accent) 32%, transparent), color-mix(in oklab, var(--sl-info) 20%, transparent) 55%, transparent)",
          }}
        />
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--sl-accent-line)] bg-[var(--sl-accent-soft)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--sl-accent)]">
          <Sparkles className="size-3.5" />
          Santa 2026 · Elf Calculator · Submission lens
        </div>
        <h1 className="mx-auto mt-5 max-w-3xl text-balance text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[46px] md:text-[54px]">
          A lens on your <span className="aurora-text">Elf Calculator</span> submission.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-pretty text-[14px] leading-relaxed text-muted-foreground md:text-[15px]">
          Drop in a submission and a puzzles file. Santa Lens replays every program, traces each target back through
          the instruction graph, and shows you where the instructions actually go.
        </p>

        <div className="mx-auto mt-7 flex max-w-3xl flex-wrap items-stretch justify-center gap-2">
          {FACTS.map(([value, label]) => (
            <div
              key={label}
              className="flex items-baseline gap-2 rounded-xl border border-border/70 bg-card/45 px-3.5 py-2 backdrop-blur-xl"
            >
              <span className="mono text-[15px] font-medium tracking-tight text-foreground">{value}</span>
              <span className="text-[10.5px] uppercase tracking-[0.09em] text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto mt-8 max-w-3xl space-y-3">
        {lostSession && (
          <div className="callout info">
            <b>Session reset.</b> Santa Lens keeps your files in memory only, so reloading the page clears them - including
            when you reopen a puzzle or compare link. Load the submission and puzzles again to continue.
          </div>
        )}
        {state.status === "error" && (
          <div className="callout warn">
            <b>Could not read those files.</b> {state.error}
          </div>
        )}
      </div>

      <div className="rise rise-2 mx-auto mt-6 max-w-3xl">
        <FileDrop />
      </div>

      <div className="rise rise-3 mt-5 flex flex-wrap items-center justify-center gap-2">
        <span className="mr-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground/80">What you get</span>
        {CAPABILITIES.map((x) => (
          <span className="pill" key={x}>
            {x}
          </span>
        ))}
      </div>

      <div className="mt-10 grid gap-3 md:grid-cols-3">
        {POINTS.map((pt, i) => (
          <div
            key={pt.title}
            className={`rise rise-${i + 1} rounded-2xl border border-border/75 bg-card/45 p-5 backdrop-blur-xl transition-colors hover:border-[color-mix(in_oklab,var(--sl-accent)_36%,transparent)]`}
          >
            <div className="grid size-9 place-items-center rounded-xl border border-[var(--sl-accent-line)] bg-[var(--sl-accent-soft)] text-[var(--sl-accent)]">
              <pt.icon className="size-4" />
            </div>
            <div className="mt-4 text-[13.5px] font-semibold tracking-tight text-foreground">{pt.title}</div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{pt.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[12px] text-muted-foreground">
        <button className="link-btn" onClick={() => navigate("#/handbook")}>
          Handbook
        </button>
        <span className="faint">·</span>
        <button className="link-btn" onClick={() => navigate("#/glossary")}>
          Glossary
        </button>
        <span className="faint">·</span>
        <button className="link-btn" onClick={() => navigate("#/privacy")}>
          Privacy
        </button>
        <span className="faint">·</span>
        <span className="faint">open source, MIT</span>
      </div>
    </div>
  );
}
