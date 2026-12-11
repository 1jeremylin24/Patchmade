"use client";

import { ErrorPanel } from "@/components/error-panel";

export default function RootError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16">
      <ErrorPanel {...props} />
    </main>
  );
}
