"use client";

import { useActionState } from "react";
import { Button, fieldStyles } from "@/components/button";
import { ErrorNote } from "@/components/notice";
import { Turnstile } from "@/components/turnstile";
import { signIn, startDemo, type FormState } from "./actions";

function FormError({ message }: { message: string | undefined }) {
  return <div role="alert">{message && <ErrorNote>{message}</ErrorNote>}</div>;
}

type Attempt = { count: number; result: FormState };

// Counts attempts, so the bot check can be shown afresh after each one.
const counted =
  (action: (form: FormData) => Promise<FormState>) =>
  async (previous: Attempt, form: FormData): Promise<Attempt> => ({
    count: previous.count + 1,
    result: await action(form),
  });
const start = counted(startDemo);
const login = counted(signIn);
const FIRST: Attempt = { count: 0, result: null };

export function StartDemo() {
  const [{ count, result }, action, pending] = useActionState(start, FIRST);
  return (
    <form action={action}>
      <Turnstile key={count} />
      <Button type="submit" disabled={pending}>
        {pending ? "Setting up..." : "Start the demo"}
      </Button>
      <FormError message={result?.error} />
    </form>
  );
}

export function SignIn() {
  const [{ count, result }, action, pending] = useActionState(login, FIRST);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="font-semibold">
          Email address
        </label>
        <input id="email" name="email" type="email" required autoComplete="username" className={`${fieldStyles} mt-1`} />
      </div>
      <div>
        <label htmlFor="password" className="font-semibold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          maxLength={200}
          autoComplete="current-password"
          className={`${fieldStyles} mt-1`}
        />
      </div>
      <Turnstile key={count} />
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in..." : "Sign in"}
      </Button>
      <FormError message={result?.error} />
    </form>
  );
}
