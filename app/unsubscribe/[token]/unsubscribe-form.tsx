"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/notice";
import { confirmUnsubscribe } from "./actions";

export function UnsubscribeForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(() => confirmUnsubscribe(token), null);
  return (
    <form action={action} className="mt-8">
      <Button type="submit" disabled={pending}>
        {pending ? "Unsubscribing..." : "Unsubscribe"}
      </Button>
      <div role="alert">{state && <ErrorNote>{state.error}</ErrorNote>}</div>
    </form>
  );
}
