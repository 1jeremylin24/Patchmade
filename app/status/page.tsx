import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import { LocalTime } from "@/components/local-time";
import { SimplePage } from "@/components/simple-page";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Status", robots: { index: false } };

// Run on every request (on the Cloudflare Worker), never prerender at build time.
// Otherwise this page would show the build machine's result, not the live one.
export const dynamic = "force-dynamic";

type Check =
  | { state: "connected"; ms: number }
  | { state: "empty"; ms: number }
  | { state: "error"; error: string };

async function checkSupabase(): Promise<Check> {
  const env = getSupabaseEnv();
  if (!env) {
    return {
      state: "error",
      error:
        "NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. Add them and rebuild (see README).",
    };
  }

  const started = Date.now();
  try {
    const supabase = await createSupabaseServerClient(env);
    const { data, error } = await supabase
      .from("health")
      .select("message")
      .limit(1)
      .abortSignal(AbortSignal.timeout(8000)) // don't hang forever if Supabase is unreachable
      .maybeSingle();

    const ms = Date.now() - started;
    if (error) return { state: "error", error: error.message };
    if (!data) return { state: "empty", ms };
    return { state: "connected", ms };
  } catch (err) {
    return { state: "error", error: err instanceof Error ? err.message : String(err) };
  }
}

export default async function StatusPage() {
  const result = await checkSupabase();

  const ms = result.state === "error" ? null : result.ms;
  return (
    <SimplePage title="System status">
      <p className="mt-4 text-lg text-muted">Checks, right now, that the website can reach its database.</p>
      <section aria-labelledby="db" className="mt-8 border-y border-line py-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="db" className="text-xl font-bold">
            Database
          </h2>
          <StatusBadge state={result.state} />
        </div>
        {ms !== null && <p className="mt-1 text-muted">Answered in {ms} ms.</p>}
        {result.state === "empty" && (
          <p className="mt-3">
            The <code className="font-mono">health</code> table has no rows. Run the seed in{" "}
            <code className="font-mono break-words">supabase/migrations/0001_init.sql</code>.
          </p>
        )}
        {result.state === "error" && (
          <p role="alert" className="mt-3 font-mono text-sm break-words text-bad">
            {result.error}
          </p>
        )}
      </section>
      <p className="mt-4 text-sm text-muted">
        Checked <LocalTime iso={new Date().toISOString()} />
      </p>
    </SimplePage>
  );
}

function StatusBadge({ state }: { state: Check["state"] }) {
  const styles = {
    connected: { label: "Connected", icon: "check", text: "text-ok" },
    empty: { label: "Connected, no data", icon: "alert", text: "text-accent-ink" },
    error: { label: "Error", icon: "alert", text: "text-bad" },
  } as const;
  const { label, icon, text } = styles[state];

  return (
    <span className={`inline-flex items-center gap-2 font-bold ${text}`}>
      <Icon name={icon} />
      {label}
    </span>
  );
}
