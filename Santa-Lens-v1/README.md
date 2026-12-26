# Santa Lens v1 — Elf Calculator Observatory

A local-first submission lens for the **Santa 2026 Elf Calculator** challenge. Drop in a submission and a puzzles file, and Santa Lens replays every program in a Web Worker, traces each target through the instruction graph, and shows where the instructions actually go.

Santa Lens is a self-contained Vite + React + TypeScript app. Its analysis engine lives inside the project at `src/engine/`, so there is no external package or workspace link to set up.

![Santa Lens overview — Aurora Observatory](assets/overview.png)

## Run

```bash
cd Santa-Lens-v1
npm install       # only needed if node_modules is missing
npm run dev       # http://localhost:5173
npm run build     # type-check + production bundle into dist/
npm run preview   # serve dist/
npm run typecheck
```

The landing page includes a **Try the demo dataset** shortcut that loads `public/demo/{submission,puzzles}.csv`. To see the `family` and `design_tier` badges, load a puzzles file that includes those columns (such as `practice_puzzles.csv`) alongside a matching submission. No puzzle values are hardcoded; everything is parsed from the uploaded or demo files at runtime.

## Design direction — Aurora Observatory

- **Dark-first Aurora Observatory**: midnight-navy surfaces, frosted glass panels, aurora-green / frost-cyan / gold accents, Geist + JetBrains Mono bundled locally via `@fontsource-variable`.
- **Daybreak** light theme toggled from the top bar (in memory only).
- Built with **shadcn/ui (Nova preset, Radix base) + Tailwind v4** — sidebar, breadcrumb, command palette, dialog, tabs, table, tooltip, sonner and chart primitives — plus Tremor-inspired KPI tiles and histogram / dot-plot / cost-bar compositions rendered with Recharts.
- Four bespoke visualisations — target build graph, program stream, reuse matrix and register-pressure structure — are styled on the same Aurora tokens.

## Routes

| Hash route | Page |
| --- | --- |
| `#/` | Landing / file drop (`submission.csv`, `puzzles.csv`, optional compare submission) |
| `#/analysis` | Overview: KPIs, histograms, dot plot, puzzle table with family / tier badges |
| `#/analysis/:id/:tab/:target?` | Puzzle lens: `targets`, `build`, `reuse`, `program`, `structure` |
| `#/compare/:id?` | A/B compare of two submissions on the same puzzle set |
| `#/handbook` | Short Santa 2026 rules reference |
| `#/glossary` | Metric, family, tier and dataset-field definitions |
| `#/privacy` | Privacy contract + live proof (request counter, storage, cookies) |

`⌘K` / `Ctrl+K` opens the quick-jump command palette; `Esc` closes it. If a session is empty, `#/analysis...` URLs fall back to the landing page.

## Privacy contract

- Files are read with the File API into memory; analysis runs in a dedicated module Web Worker.
- **No upload, no persistence, no telemetry.** No `localStorage`, `sessionStorage`, `IndexedDB` or cookies are written by the app. Theme, sidebar and session state live in React state only and reset on reload.
- The sidebar writes no cookies, Sonner runs without a theme-storage library, and `src/theme.tsx` toggles the `dark` class directly on `<html>`.
- `src/lib/netwatch.ts` wraps `fetch` / `XMLHttpRequest` with a request counter so the Privacy page can show live outbound requests. Loading the bundled demo files counts; analysing local files does not.
- Clearing the session (sidebar footer) terminates both workers, drops all in-memory state and returns to `#/`.

## Deploy on Vercel

`vercel.json` pins the Vite build: `npm install`, `npm run build`, output `dist`.

### Dashboard

1. Import the repository at `https://vercel.com/new`.
2. Set **Root Directory** to `Santa-Lens-v1`.
3. Keep **Framework Preset** as `Vite`; install, build and output settings come from `vercel.json`.
4. Use **Node.js 22.x** (Project Settings → General) and click **Deploy**.

All routes use the URL hash (`#/...`), so no SPA rewrites are needed. Demo files under `public/demo/` are copied to `dist/demo/`.

### CLI

```powershell
cd Santa-Lens-v1
npx vercel login
npx vercel --prod
```

## Analysis engine

`src/engine/` contains the deterministic TypeScript implementation used by the worker and UI:

| File | Responsibility |
| --- | --- |
| `csv.ts` | RFC 4180 CSV parser and table conversion |
| `parse.ts` | Submission program parsing and puzzle-set parsing (`family`, `design_tier`, `lower_bound` supported when present) |
| `replay.ts` | Register machine replay with legality checks |
| `bounds.ts` | Lower-bound and exact-minimum calculations |
| `analyse.ts` | Per-puzzle analysis (`analysePuzzle`), summary construction (`makeAnalysis`, `summarise`) and export shaping |
| `types.ts` | Shared data model |
| `index.ts` | Public exports |

Summary rows carry optional `family` and `tier` labels through to the UI when the uploaded puzzles file includes practice-set metadata.

## Source map

```
src/
  App.tsx                  shell: sidebar, top bar, hash router, command list
  theme.tsx                in-memory dark / Daybreak provider
  store.tsx                worker store, lazy per-puzzle analysis, export, compare
  worker/analysis.worker.ts
  engine/                  CSV, parsing, replay, bounds, analysis and summary
  index.css                Aurora tokens, themes, glass/panel/table/graph styles
  components/
    Badges.tsx             FamilyBadge, TierBadge, MetaBadges
    Charts.tsx             Histogram, DotPlot, CostBars (Recharts)
    CommandPalette.tsx     cmdk dialog
    FileDrop.tsx           file pickers + demo loader
    Kpi.tsx                KPI tile
    TargetGraph / Structure / ProgramStream / ReuseMatrix   custom visualisations
    ui/                    shadcn/ui (Radix Nova) primitives
  pages/                   Land, Overview, Puzzle, Compare, Handbook, Glossary, Privacy
  lib/                     format, download, netwatch, utils
public/demo/               bundled demo CSVs
assets/overview.png        overview screenshot used in this README
vercel.json                Vercel deployment configuration
```
