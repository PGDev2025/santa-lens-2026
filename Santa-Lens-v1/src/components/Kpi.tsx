import type { ReactNode } from "react";
import { HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { navigate } from "@/App";
import { cn } from "@/lib/utils";

const TONES = {
  aurora: "var(--sl-accent)",
  gold: "var(--sl-target)",
  frost: "var(--sl-info)",
  violet: "var(--sl-violet)",
  garnet: "var(--sl-danger)",
} as const;

export type KpiTone = keyof typeof TONES;

export function Kpi({
  label,
  value,
  sub,
  help,
  tone = "aurora",
  valueClass,
  glossary = true,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  help?: string;
  tone?: KpiTone;
  valueClass?: string;
  glossary?: boolean;
}) {
  const bar = TONES[tone] ?? TONES.aurora;
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card/70 p-4 shadow-[var(--card-glow)] backdrop-blur-xl transition-colors hover:border-[color-mix(in_oklab,var(--sl-accent)_38%,transparent)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80"
        style={{ background: `linear-gradient(90deg, transparent, ${bar}, transparent)` }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-12 size-28 rounded-full opacity-[0.12] blur-2xl transition-opacity group-hover:opacity-20"
        style={{ background: bar }}
      />
      <div className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.11em] text-muted-foreground">
        <span>{label}</span>
        {help && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={glossary ? `What is ${label}? Open glossary` : `About ${label}`}
                onClick={() => glossary && navigate("#/glossary")}
                className="grid size-3.5 cursor-help place-items-center rounded-full border border-border/90 text-muted-foreground/80 transition-colors hover:border-[var(--sl-accent-line)] hover:text-[var(--sl-accent)]"
              >
                <HelpCircle className="size-2.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-64 text-[11.5px] leading-relaxed">
              {help}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
      <div className="mt-auto pt-1.5">
        <div className={cn("mono text-[22px] font-medium leading-none tracking-[-0.03em] text-foreground md:text-[25px]", valueClass)}>
          {value}
        </div>
        {sub && <div className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}
