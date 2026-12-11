"use client";

// Shared UI for route error boundaries (error.tsx files must be client components).
export function ErrorPanel({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="rounded-md border border-bad/30 bg-surface px-6 py-10">
      <h2 className="font-semibold text-bad">Something went wrong</h2>
      <p className="mt-2 text-sm text-muted">
        {error.message || "An unexpected error occurred."}
        {error.digest && <span className="block font-mono text-xs">Reference: {error.digest}</span>}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 min-h-11 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink/85"
      >
        Try again
      </button>
    </div>
  );
}
