import { useRef, useState, type ComponentType } from "react";
import { FileCheck2, FileSpreadsheet, FlaskConical, GitCompareArrows, Loader2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useStore } from "../store";
import { navigate } from "../App";

function Slot({
  label,
  hint,
  file,
  onFile,
  compact,
  icon: Icon = UploadCloud,
  tone,
}: {
  label: string;
  hint: string;
  file?: File;
  onFile: (f: File) => void;
  compact?: boolean;
  icon?: ComponentType<{ className?: string }>;
  tone?: "danger" | "accent";
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const [over, setOver] = useState(false);
  const open = () => input.current?.click();
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Choose ${label}`}
      className={cn(
        "group relative flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-border bg-background/40 px-4 py-5 text-center transition-all duration-200 outline-none hover:border-[var(--sl-accent-line)] hover:bg-[var(--sl-accent-soft)]/35 focus-visible:border-[var(--sl-accent)] focus-visible:ring-3 focus-visible:ring-[var(--sl-accent)]/25",
        over && "scale-[1.01] border-[var(--sl-accent)] bg-[var(--sl-accent-soft)] ring-2 ring-[var(--sl-accent)]/25",
        file && "border-solid border-[var(--sl-accent-line)] bg-[var(--sl-accent-soft)]/45",
        compact && "min-h-0 flex-row items-center justify-start gap-3 px-4 py-3 text-left"
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
    >
      <div
        className={cn(
          "grid shrink-0 place-items-center rounded-xl border transition-colors",
          compact ? "size-9" : "size-11",
          file
            ? "border-[var(--sl-accent-line)] bg-[var(--sl-accent-soft)] text-[var(--sl-accent)]"
            : "border-border bg-card/70 text-muted-foreground group-hover:border-[var(--sl-accent-line)] group-hover:text-[var(--sl-accent)]"
        )}
      >
        {file ? <FileCheck2 className="size-[18px]" /> : <Icon className="size-[18px]" />}
      </div>
      <div className={cn("min-w-0", compact && "flex-1")}>
        <div className="mono text-[12px] font-medium tracking-tight text-foreground">{label}</div>
        <div
          className={cn(
            "mt-0.5 text-[11.5px] leading-snug",
            file ? "text-[var(--sl-accent)]" : "text-muted-foreground",
            tone === "danger" && "text-[var(--sl-danger)]",
            compact && "truncate"
          )}
        >
          {hint}
        </div>
      </div>
      {compact && (
        <span className="shrink-0 text-[10.5px] text-muted-foreground/80 transition-colors group-hover:text-[var(--sl-accent)]">
          {file ? "replace" : "browse"}
        </span>
      )}
      <input
        ref={input}
        type="file"
        accept=".csv,.txt"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export default function FileDrop() {
  const { state, loadFiles, loadText } = useStore();
  const [sub, setSub] = useState<File | undefined>();
  const [puz, setPuz] = useState<File | undefined>();
  const [cmp, setCmp] = useState<File | undefined>();
  const [rows, setRows] = useState<number | null>(null);
  const [demo, setDemo] = useState(false);

  const emptySub = rows !== null && rows <= 0;
  const ready = !!sub && !!puz && !emptySub;
  const loading = state.status === "loading";

  const loadDemo = async () => {
    setDemo(true);
    try {
      const [s, p] = await Promise.all([
        fetch(new URL("demo/submission.csv", document.baseURI)).then((r) => r.text()),
        fetch(new URL("demo/puzzles.csv", document.baseURI)).then((r) => r.text()),
      ]);
      loadText(s, p, { submission: "demo_submission.csv", puzzles: "demo_puzzles.csv" });
      navigate("#/analysis");
    } finally {
      setDemo(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card/55 p-4 shadow-[var(--card-glow)] backdrop-blur-2xl md:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--sl-accent)]/70 to-transparent"
      />
      <div className="grid gap-3 md:grid-cols-2">
        <Slot
          label="submission.csv"
          icon={FileSpreadsheet}
          hint={
            rows === null
              ? "drop or click · columns id,program"
              : rows > 0
                ? `${rows.toLocaleString("en-US")} row${rows === 1 ? "" : "s"} · columns id,program`
                : "no rows in this file"
          }
          tone={emptySub ? "danger" : undefined}
          file={sub}
          onFile={(f) => {
            setSub(f);
            setRows(null);
            f.text().then((t) => setRows(t.split(/\r?\n/).filter((l) => l.trim()).length - 1));
          }}
        />
        <Slot
          label="puzzles.csv"
          icon={FileSpreadsheet}
          hint="drop or click · id,starting_values,targets,value_limit,registers"
          file={puz}
          onFile={setPuz}
        />
      </div>

      <div className="mt-3">
        <Slot
          compact
          label="compare submission.csv · optional"
          icon={GitCompareArrows}
          hint={cmp ? "a second submission to diff against the first" : "drop a second submission to diff puzzle by puzzle"}
          file={cmp}
          onFile={setCmp}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Button
          size="lg"
          className="h-10 min-w-[130px] rounded-xl px-4 shadow-[0_0_30px_-10px_var(--sl-accent)]"
          disabled={!ready || loading || demo}
          onClick={() => {
            if (!ready) return;
            loadFiles(sub!, puz!, cmp);
            navigate("#/analysis");
          }}
        >
          {loading && <Loader2 className="animate-spin" />}
          {loading ? `analysing ${state.done}/${state.total || "…"}` : "Analyse"}
        </Button>
        <Button size="lg" variant="outline" className="h-10 rounded-xl px-4" onClick={loadDemo} disabled={demo || loading}>
          {demo ? <Loader2 className="animate-spin" /> : <FlaskConical />}
          {demo ? "loading demo…" : "Try the demo dataset"}
        </Button>
        {emptySub ? (
          <span className="text-[12px] text-[var(--sl-danger)]">the submission has no rows</span>
        ) : (
          !ready && <span className="text-[12px] text-muted-foreground">add both files to analyse</span>
        )}
        <span className="ml-auto hidden items-center gap-1.5 text-[11.5px] text-muted-foreground sm:inline-flex">
          <span className="size-1.5 rounded-full bg-[var(--sl-accent)] shadow-[0_0_8px_var(--sl-accent)]" />
          Files are read in your browser. Nothing is uploaded.
        </span>
      </div>
    </div>
  );
}
