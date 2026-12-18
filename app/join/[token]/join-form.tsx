"use client";

import { useActionState } from "react";
import { Button, fieldStyles } from "@/components/button";
import { ErrorNote } from "@/components/notice";
import { joinList, type JoinState } from "./actions";

export function JoinForm({ token, name }: { token: string; name: string }): React.JSX.Element {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinList.bind(null, token), null);

  if (state?.ok) {
    return (
      <div role="status" className="mt-8 rounded-xl bg-accent-soft p-6">
        <p className="font-display text-2xl leading-tight font-bold">Thanks. Your request is with {name}.</p>
        <p className="mt-2 leading-relaxed">
          Someone there will look at it and add you to the list. You don&apos;t need to do anything else.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <div>
        <label htmlFor="email" className="font-semibold">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          className={`${fieldStyles} mt-1`}
        />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="first" className="font-semibold">
            First name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="first" name="first" autoComplete="given-name" maxLength={100} className={`${fieldStyles} mt-1`} />
        </div>
        <div>
          <label htmlFor="last" className="font-semibold">
            Last name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="last" name="last" autoComplete="family-name" maxLength={100} className={`${fieldStyles} mt-1`} />
        </div>
      </div>
      {/* Hidden from people and from screen readers. Only a program fills it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="text-sm leading-relaxed text-muted">
        {name} will use your address to send you email from this list, and every email has a link to unsubscribe. A
        person there looks at each request first.
      </p>
      <div role="alert">{state && !state.ok && <ErrorNote className="mt-0">{state.error}</ErrorNote>}</div>
      <Button type="submit" disabled={pending}>
        {pending ? "Sending..." : "Ask to join"}
      </Button>
    </form>
  );
}
