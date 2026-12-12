"use client";

import { ErrorPanel } from "@/components/error-panel";
import { SimplePage } from "@/components/simple-page";

export default function StatusError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <SimplePage>
      <ErrorPanel {...props} />
    </SimplePage>
  );
}
