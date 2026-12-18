"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/notice";
import { copyTemplate } from "./actions";

/** Makes a copy and opens it, so people can change a template without losing the original. */
export function CopyTemplate({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function copy(): void {
    setError("");
    startTransition(async () => {
      try {
        const result = await copyTemplate(id);
        if (result.ok) router.push(`/dashboard/templates/${result.data}`);
        else setError(result.error);
      } catch {
        setError("We couldn't reach Patchmade. Check your connection and try again.");
      }
    });
  }

  return (
    <>
      <Button kind="quiet" aria-label={`Make a copy of ${name}`} disabled={pending} onClick={copy}>
        {pending ? "Copying..." : "Make a copy"}
      </Button>
      <div role="alert" className="basis-full">
        {error && <ErrorNote className="mt-1">{error}</ErrorNote>}
      </div>
    </>
  );
}
