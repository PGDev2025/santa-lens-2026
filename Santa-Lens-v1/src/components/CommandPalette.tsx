import { useEffect, useMemo, useState } from "react";
import { CornerDownLeft } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface Command {
  id: string;
  group: string;
  label: string;
  hint?: string;
  run: () => void;
}

export default function CommandPalette({
  open,
  commands,
  onClose,
}: {
  open: boolean;
  commands: Command[];
  onClose: () => void;
}) {
  const [q, setQ] = useState("");

  useEffect(() => {
    if (open) setQ("");
  }, [open]);

  const groups = useMemo(() => {
    const needle = q.toLowerCase().trim();
    const pool = needle
      ? commands.filter((c) => `${c.label} ${c.group} ${c.hint ?? ""}`.toLowerCase().includes(needle))
      : commands;
    const capped = pool.slice(0, 40);
    const map = new Map<string, Command[]>();
    for (const c of capped) {
      const list = map.get(c.group);
      if (list) list.push(c);
      else map.set(c.group, [c]);
    }
    return [...map.entries()];
  }, [commands, q]);

  const total = groups.reduce((s, [, items]) => s + items.length, 0);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="top-[16%] max-w-[calc(100%-1.5rem)] translate-y-0 gap-0 overflow-hidden rounded-2xl border border-border/80 bg-popover/95 p-0 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.7)] backdrop-blur-2xl sm:max-w-lg"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Quick jump</DialogTitle>
          <DialogDescription>Jump to a page, a puzzle or a puzzle tab</DialogDescription>
        </DialogHeader>
        <Command shouldFilter={false} className="rounded-none bg-transparent p-0">
          <div className="border-b border-border/70 px-1 [&_[data-slot=command-input-wrapper]]:p-0 [&_[data-slot=input-group]]:h-11! [&_[data-slot=input-group]]:border-0! [&_[data-slot=input-group]]:bg-transparent [&_[data-slot=input-group]]:ring-0! [&_[data-slot=input-group]]:focus-within:ring-0!">
            <CommandInput
              value={q}
              onValueChange={setQ}
              placeholder="Jump to a puzzle, a tab or a page…"
              className="h-11 text-[13px]"
            />
          </div>
          <CommandList className="max-h-[min(56vh,380px)] p-1.5">
            {total === 0 && (
              <CommandEmpty className="py-10 text-center text-[12.5px] text-muted-foreground">
                No match for “{q}”.
              </CommandEmpty>
            )}
            {groups.map(([group, items]) => (
              <CommandGroup key={group} heading={group} className="p-0 **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:text-[10px] **:[[cmdk-group-heading]]:uppercase **:[[cmdk-group-heading]]:tracking-[0.11em]">
                {items.map((c) => (
                  <CommandItem
                    key={c.id}
                    value={c.id}
                    onSelect={() => {
                      onClose();
                      c.run();
                    }}
                    className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] data-[selected=true]:bg-[var(--sl-accent-soft)] data-[selected=true]:text-foreground"
                  >
                    <span className="size-1.5 shrink-0 rounded-full bg-[var(--sl-accent)] opacity-70" />
                    <span className="truncate">{c.label}</span>
                    {c.hint && (
                      <CommandShortcut className="mono text-[10.5px] tracking-normal text-muted-foreground">
                        {c.hint}
                      </CommandShortcut>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
          <div className="flex items-center gap-4 border-t border-border/70 px-3.5 py-2 text-[10.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <kbd className="mono rounded border border-border/70 bg-card/60 px-1">↑</kbd>
              <kbd className="mono rounded border border-border/70 bg-card/60 px-1">↓</kbd>
              move
            </span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="size-3" /> open
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="mono rounded border border-border/70 bg-card/60 px-1">esc</kbd> close
            </span>
            <span className="ml-auto mono">{total} shown</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
