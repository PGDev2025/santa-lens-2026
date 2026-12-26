import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const FAMILY_TONE: Record<string, string> = {
  independent: "var(--sl-info)",
  shared: "var(--sl-accent)",
  multiplicative: "var(--sl-target)",
  mixed: "var(--sl-violet)",
  tiny: "var(--sl-danger)",
};

const FAMILY_LABEL: Record<string, string> = {
  independent: "independent",
  shared: "shared",
  multiplicative: "multiplicative",
  mixed: "mixed",
  tiny: "tiny",
};

const TIER_TONE: Record<string, string> = {
  easy: "var(--sl-accent)",
  medium: "var(--sl-target)",
  hard: "var(--sl-danger)",
};

function softStyle(tone: string): CSSProperties {
  return {
    color: tone,
    borderColor: `color-mix(in oklab, ${tone} 38%, transparent)`,
    background: `color-mix(in oklab, ${tone} 13%, transparent)`,
  };
}

/** Practice-set family chip. Renders nothing when metadata is absent. */
export function FamilyBadge({ family, className }: { family?: string; className?: string }) {
  if (!family) return null;
  const key = family.trim().toLowerCase();
  const tone = FAMILY_TONE[key] ?? "var(--sl-muted)";
  const label = FAMILY_LABEL[key] ?? family;
  return (
    <span
      title={`Puzzle family: ${label}`}
      className={cn(
        "inline-flex h-[21px] items-center gap-1.5 rounded-full border px-2 text-[10.5px] font-medium leading-none whitespace-nowrap",
        className
      )}
      style={softStyle(tone)}
    >
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: tone, boxShadow: `0 0 8px ${tone}` }} />
      {label}
    </span>
  );
}

/** Practice-set design tier chip. Renders nothing when metadata is absent. */
export function TierBadge({ tier, className }: { tier?: string; className?: string }) {
  if (!tier) return null;
  const key = tier.trim().toLowerCase();
  const tone = TIER_TONE[key] ?? "var(--sl-muted)";
  const label = key.charAt(0).toUpperCase() + key.slice(1);
  return (
    <span
      title={`Design tier: ${label}`}
      className={cn(
        "inline-flex h-[21px] items-center gap-1.5 rounded-md border px-2 text-[9.5px] font-semibold uppercase tracking-[0.09em] leading-none whitespace-nowrap",
        className
      )}
      style={softStyle(tone)}
    >
      <span
        aria-hidden
        className="block size-[6px] rotate-45"
        style={{ background: tone, boxShadow: `0 0 8px ${tone}` }}
      />
      {label}
    </span>
  );
}

export function MetaBadges({ family, tier, className }: { family?: string; tier?: string; className?: string }) {
  if (!family && !tier) return null;
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      <FamilyBadge family={family} />
      <TierBadge tier={tier} />
    </span>
  );
}

/** Distinct families present in a list of summary rows, most frequent first. */
export function countBy(rows: { family?: string; tier?: string }[], key: "family" | "tier") {
  const map = new Map<string, number>();
  for (const r of rows) {
    const v = r[key];
    if (!v) continue;
    map.set(v, (map.get(v) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
