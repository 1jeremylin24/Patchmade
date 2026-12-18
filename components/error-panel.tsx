"use client";

import { Button } from "@/components/button";

// Shared UI for route error boundaries (error.tsx files must be client components).
export function ErrorPanel({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert">
      <h1 className="font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight">Something went wrong</h1>
      <p className="mt-3 text-lg text-muted">
        This page didn&apos;t load. Try again, and if it keeps happening, come back in a few minutes.
      </p>
      {error.digest && <p className="mt-2 text-sm text-muted">Reference: {error.digest}</p>}
      <div className="mt-8">
        <Button onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
