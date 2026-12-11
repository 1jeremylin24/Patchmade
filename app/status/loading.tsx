// Shown while the server waits for Supabase to answer.
export default function StatusLoading() {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16 sm:py-24">
      {/* Same top lines as the real page so nothing jumps when it loads. */}
      <span className="font-mono text-sm font-semibold">patchmade</span>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">System status</h1>
      <p className="mt-2 text-muted">Reads one row from the Supabase table to confirm the server can reach the database.</p>
      <div role="status" className="mt-10 rounded-md border border-line bg-surface p-6">
        <p className="flex items-center gap-2 text-sm text-muted">
          <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-muted" />
          Checking Supabase connection…
        </p>
      </div>
    </main>
  );
}
