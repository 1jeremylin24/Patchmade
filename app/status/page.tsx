import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Status", robots: { index: false } };

// Run on every request (on the Cloudflare Worker), never prerender at build time.
// Otherwise this page would show the build machine's result, not the live one.
export const dynamic = "force-dynamic";

type Check =
  | { state: "connected"; message: string; ms: number }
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
    return { state: "connected", message: data.message, ms };
  } catch (err) {
    return { state: "error", error: err instanceof Error ? err.message : String(err) };
  }
}

export default async function StatusPage() {
  const result = await checkSupabase();

  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16 sm:py-24">
      <Link href="/" className="font-mono text-sm font-semibold">
        patchmade
      </Link>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">System status</h1>
      <p className="mt-2 text-muted">Reads one row from the Supabase table to confirm the server can reach the database.</p>

      <section aria-labelledby="db-heading" className="mt-10 rounded-md border border-line bg-surface p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="db-heading" className="font-mono text-sm text-muted">
            supabase · public.health
          </h2>
          <StatusBadge state={result.state} />
        </div>

        {result.state === "connected" && (
          <p className="mt-4 text-sm">
            Read row <code className="font-mono">&quot;{result.message}&quot;</code> in {result.ms} ms.
          </p>
        )}
        {result.state === "empty" && (
          <p className="mt-4 text-sm">
            Reached Supabase in {result.ms} ms, but the <code className="font-mono">health</code> table has no rows.
            Run the seed in <code className="font-mono">supabase/migrations/0001_init.sql</code>.
          </p>
        )}
        {result.state === "error" && (
          <p role="alert" className="mt-4 break-words font-mono text-sm text-bad">
            {result.error}
          </p>
        )}
      </section>

      <p className="mt-6 font-mono text-xs text-muted">Checked at {new Date().toISOString()}</p>
    </main>
  );
}

function StatusBadge({ state }: { state: Check["state"] }) {
  const styles = {
    connected: { label: "Connected", dot: "bg-ok", text: "text-ok" },
    empty: { label: "Connected, no data", dot: "bg-accent", text: "text-accent-ink" },
    error: { label: "Error", dot: "bg-bad", text: "text-bad" },
  }[state];

  return (
    <span className={`inline-flex items-center gap-2 text-sm font-semibold ${styles.text}`}>
      <span aria-hidden="true" className={`size-2 rounded-full ${styles.dot}`} />
      {styles.label}
    </span>
  );
}
