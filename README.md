# Santa Lens v1 — Elf Calculator Observatory

A local-first submission lens for the **Santa 2026 Elf Calculator** challenge. Drop in a submission and a puzzles file, and Santa Lens replays every program, traces each target through the instruction graph, and shows where the instructions actually go.

The application lives in [`Santa-Lens-v1/`](Santa-Lens-v1).

![Santa Lens overview — Aurora Observatory](Santa-Lens-v1/assets/overview.png)

## What Santa Lens does

**Replay and validate.** Every submitted program is executed instruction by instruction with full legality checks. Santa Lens reports whether each puzzle is valid, covers all targets, stays within the value limit and register rules, and surfaces grouped issues when something goes wrong.

**Explain the score.** The Overview breaks the submission down into total score, the trivial lower bound (a floor that is not actually reachable), theoretical headroom above that floor, target-to-target reuse and multi-target serving. It pairs those headline numbers with a theoretical headroom histogram, instructions-per-target distribution, an instructions-versus-targets dot plot, and a filterable, sortable puzzle table.

**Inspect every target.** Each puzzle opens into a dedicated lens:

- **Targets** — per-target build cost, own versus shared instructions, dependency depth and usage counts, with CSV export.
- **Build graph** — an interactive dependency graph that traces a target back through every helper and starting value it depends on.
- **Reuse** — a matrix showing which targets are built inside other targets' programs, and which helpers act as the strongest hubs.
- **Program** — a readable stream of the submitted instructions with per-step detail.
- **Structure** — register pressure over time, helper lifetimes and the values reused across multiple targets.

**Read practice metadata.** When the puzzles file carries practice-set columns, puzzles and the Overview display `family` and `design_tier` badges. The `lower_bound` is computed from the target and starting-value sets so both datasets are treated identically. No puzzle values are hardcoded anywhere; everything comes from the files loaded at runtime.

**Compare two submissions.** Load an optional second submission against the same puzzle set to see A/B totals, net delta on puzzles valid in both, per-puzzle differences, sharing changes and coverage gaps. Invalid programs are excluded from common totals and Δ and listed separately in the Coverage panel, never counted as zero-instruction programs.

**Learn the rules in context.** A concise Handbook covers operations, registers, limits and submission shape; the Glossary defines every metric, family and tier; the Privacy page documents the local-first contract alongside live proof from the current session.

**Work quickly.** Drag and drop CSV files, try the built-in demo dataset (made-up toy puzzles with trivial programs, not competition rows), jump anywhere with the `⌘K` / `Ctrl+K` command palette, export an analysis or target table, and switch between the dark Aurora and light Daybreak themes.

## Pages

| Page | Purpose |
| --- | --- |
| Landing | Load `submission.csv`, `puzzles.csv` and an optional compare submission, or open the demo dataset |
| Overview | Submission-wide KPIs, charts and the puzzle table |
| Puzzle lens | Targets, build graph, reuse matrix, program stream and register structure for one puzzle |
| Compare | A/B diff of two submissions on the same puzzle set |
| Handbook | Short Santa 2026 Elf Calculator rules reference |
| Glossary | Definitions for metrics, families, design tiers and dataset fields |
| Privacy | The privacy contract with a live request, storage and cookie counter |

If a session is empty, analysis and puzzle links return to the landing page so files can be loaded first.

## Design direction — Aurora Observatory

Santa Lens uses a dark-first north-pole observatory aesthetic: midnight-navy surfaces, frosted glass panels, aurora-green and frost-cyan signals, and restrained gold highlights. Geist and JetBrains Mono are bundled locally for interface and numeric type. A **Daybreak** light theme offers the same layout with cool daylight surfaces.

The interface is composed with shadcn/ui (Nova preset) and Tailwind CSS, using Tremor-inspired KPI tiles and Recharts histograms, dot plots and cost bars. Four purpose-built visualisations — the target build graph, program stream, reuse matrix and register-pressure structure — share the same Aurora tokens.

## Private by design

- Files are read with the File API into memory and analysed inside a dedicated Web Worker. Nothing is uploaded to a server.
- **No persistence, no telemetry.** No `localStorage`, `sessionStorage`, `IndexedDB` or cookies are written. Theme, sidebar and session state live in memory only and reset on reload.
- The Privacy page reads live request, storage and cookie counters from the current tab so the contract can be checked directly.
- Clearing the session terminates both workers, drops all in-memory state and returns to the landing page. Exporting JSON or CSV is the only way analysis data leaves the tab, and only on request.

## Correctness notes

- **Lower bound.** `lower_bound = len(set(targets) − set(starting_values))` is a trivial floor, not a reachable score; the interface labels it as such and explains theoretical headroom above it.
- **Program cell size.** The 128 KiB (131,072-byte) limit is checked against the submitted program-cell text. Kaggle's exact byte counting is undocumented, so treat that check as approximate near the limit.
- **Duplicate ids.** When a submission repeats an id, Santa Lens keeps the first row and ignores later ones, reporting an issue. Kaggle's treatment of repeated ids is undocumented, so this rule is an assumption.
- **Test coverage.** Santa Lens has been exercised on files built from the frontier, mutations and synthetic cases; it has not yet been run on real public leaderboard notebook outputs, so unusual formats could still surface.

## Under the hood

Santa Lens is a self-contained Vite + React + TypeScript application. Its deterministic analysis engine lives in `Santa-Lens-v1/src/engine/` and handles CSV parsing, submission and puzzle parsing, register-machine replay, lower-bound and exact-minimum calculations, per-puzzle analysis, summary construction and export shaping. All analysis executes off the main thread so the interface stays responsive on large puzzle sets.

## License

MIT © 2026 PGDev2025. See [LICENSE](LICENSE).
