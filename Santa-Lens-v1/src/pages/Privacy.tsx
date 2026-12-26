import { useEffect, useState } from "react";
import { Cookie, Database, Globe, UserX } from "lucide-react";
import { requestCount } from "@/lib/netwatch";
import { Kpi } from "@/components/Kpi";

const CONTRACT: [string, string][] = [
  ["No upload", "Files are read with the File API into memory. There is no backend to send them to."],
  ["No persistence", "No localStorage, no sessionStorage, no IndexedDB, no cookies. Closing the tab destroys the analysis."],
  ["No identity", "No login, no account, no email."],
  ["No network after load", "Every asset is bundled. The app works with the network disabled."],
  ["No telemetry", "No analytics of any kind."],
  ["Visible proof", "This page reads the live request counter and the storage state below."],
  ["Explicit control", '"Clear session" wipes the analysis immediately. Export is the only way data leaves the tab, and only when you ask.'],
];

function lensKeys(storage: Storage): string[] {
  const keys: string[] = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && /santa|lens/i.test(k)) keys.push(k);
    }
  } catch {
    /* storage unavailable is fine */
  }
  return keys;
}

function cookieCount(): number {
  try {
    return document.cookie
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean).length;
  } catch {
    return 0;
  }
}

export default function Privacy() {
  const [requests, setRequests] = useState(requestCount());
  const [stored, setStored] = useState<string[]>([]);
  const [cookies, setCookies] = useState(0);

  useEffect(() => {
    const tick = () => {
      setRequests(requestCount());
      setStored([...lensKeys(localStorage), ...lensKeys(sessionStorage)]);
      setCookies(cookieCount());
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="mx-auto max-w-[920px] space-y-6">
      <header>
        <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--sl-accent)]">
          Reference · Privacy
        </div>
        <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] md:text-[30px]">Privacy</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          The whole contract, plus what this tab can prove right now. Santa Lens is local-first by construction: files,
          analysis state, sidebar and theme all live in memory only.
        </p>
      </header>

      <section className="glass-list">
        <div className="panel-head">
          <div className="panel-title">The contract</div>
          <div className="panel-sub">{CONTRACT.length} commitments</div>
        </div>
        <div>
          {CONTRACT.map(([term, def]) => (
            <div
              key={term}
              className="grid gap-x-5 gap-y-1.5 border-b border-border/60 px-4 py-3.5 last:border-b-0 md:grid-cols-[180px_minmax(0,1fr)]"
            >
              <div className="flex items-center gap-2 text-[12.5px] font-semibold tracking-tight text-foreground">
                <span aria-hidden className="size-1.5 rounded-full bg-[var(--sl-accent)] shadow-[0_0_8px_var(--sl-accent)]" />
                {term}
              </div>
              <div className="text-[12.5px] leading-relaxed text-muted-foreground">{def}</div>
            </div>
          ))}
        </div>
      </section>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Live proof</div>
          <div className="mono rounded-full border border-[var(--sl-accent-line)] bg-[var(--sl-accent-soft)] px-2.5 py-0.5 text-[10px] text-[var(--sl-accent)]">
            this tab · updated every second
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Kpi
            label="Outbound requests"
            tone="aurora"
            value={requests}
            sub="since load"
            glossary={false}
            help="Counts fetch and XHR calls. Loading the bundled demo dataset counts; analysing your own files does not."
          />
          <Kpi
            label="Storage keys"
            tone="frost"
            value={stored.length}
            sub={stored.length ? stored.join(", ") : "none written by Santa Lens"}
            glossary={false}
            help="localStorage and sessionStorage keys matching santa or lens."
          />
          <Kpi
            label="Cookies"
            tone="gold"
            value={cookies}
            sub={cookies ? "present in this tab" : "none set"}
            glossary={false}
            help="The sidebar stores its open state in React memory, not in a cookie. Theme state is in memory too."
          />
          <Kpi label="Accounts" tone="violet" value="0" sub="no login, no identity" glossary={false} />
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div className="panel-title">Honest counter notes</div>
          <div className="panel-sub">what the proof does and does not claim</div>
        </div>
        <div className="panel-body grid gap-3 text-[12.5px] leading-relaxed text-muted-foreground md:grid-cols-2">
          <div className="flex gap-2.5">
            <Globe className="mt-0.5 size-4 shrink-0 text-[var(--sl-info)]" />
            <p>
              Loading the demo dataset counts as a request because it fetches the bundled{" "}
              <span className="mono text-foreground/85">demo/*.csv</span> files. Analysing your own files never leaves
              the tab.
            </p>
          </div>
          <div className="flex gap-2.5">
            <Database className="mt-0.5 size-4 shrink-0 text-[var(--sl-accent)]" />
            <p>
              Analysis runs in a dedicated Web Worker. The only export path is the explicit JSON/CSV download buttons
              you click.
            </p>
          </div>
          <div className="flex gap-2.5">
            <Cookie className="mt-0.5 size-4 shrink-0 text-[var(--sl-target)]" />
            <p>
              No cookies, no localStorage, no sessionStorage, no IndexedDB. Theme, sidebar and session state reset on
              reload.
            </p>
          </div>
          <div className="flex gap-2.5">
            <UserX className="mt-0.5 size-4 shrink-0 text-[var(--sl-violet)]" />
            <p>No accounts, no telemetry, no analytics. Disconnect the network and everything except demo loading keeps working.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
