"use client";

import { useEffect, useState } from "react";
import { buttonStyles, fieldStyles } from "@/components/button";
import { Icon } from "@/components/icons";
import { isEmail, suggestAddress } from "@/lib/email-address";

const EXAMPLES = ["kavya@example.con", "ben @example,com", "noor.haddad@"];

type Verdict = { kind: "empty" | "good" | "slip" | "broken"; text: string; suggestion?: string };

function judge(value: string): Verdict {
  const email = value.trim().toLowerCase();
  if (!email) return { kind: "empty", text: "Waiting for an address." };
  const suggestion = suggestAddress(email);
  if (suggestion) return { kind: "slip", text: "That looks mistyped.", suggestion };
  if (isEmail(email)) return { kind: "good", text: "That looks complete. We'd add it to your list." };
  return { kind: "broken", text: "That isn't a complete address. We'd leave it out and tell you why." };
}

/** The app's own address check, running on whatever the visitor types. Nothing typed here leaves the page. */
export function TryAnAddress() {
  const [value, setValue] = useState(EXAMPLES[0]!);
  const [spoken, setSpoken] = useState("");
  const verdict = judge(value);

  // Screen readers hear the result after a pause in typing, not at every letter.
  useEffect(() => {
    const { text, suggestion } = judge(value);
    const timer = setTimeout(() => setSpoken(suggestion ? `${text} Did you mean ${suggestion}?` : text), 700);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <div className="rounded-xl border-2 border-ink p-6 sm:p-8">
      <label htmlFor="address" className="block text-xl font-bold text-balance">
        Type any address and try to fool it
      </label>
      <input
        id="address"
        type="text"
        inputMode="email"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-describedby="address-note"
        className={`${fieldStyles} mt-3 min-h-14 text-lg sm:text-xl`}
      />
      <div className="mt-4 flex min-h-20 flex-wrap items-center gap-x-4 gap-y-3 sm:min-h-12">
        <p key={verdict.kind} className="swap-in flex items-center gap-2 text-lg">
          {verdict.kind === "good" && <Icon name="check" className="size-6 text-ok" />}
          {(verdict.kind === "slip" || verdict.kind === "broken") && <Icon name="alert" className="size-6 text-accent-ink" />}
          <span className={verdict.kind === "good" ? "font-semibold text-ok" : verdict.kind === "empty" ? "text-muted" : "marked"}>
            {verdict.text}
          </span>
        </p>
        {verdict.suggestion && (
          <button type="button" onClick={() => setValue(verdict.suggestion!)} className={`${buttonStyles.secondary} break-all`}>
            Change to {verdict.suggestion}
          </button>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-5">
        <span className="mr-1 text-muted">Or try:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            aria-pressed={value === example}
            onClick={() => setValue(example)}
            className="min-h-11 cursor-pointer rounded-full break-all border border-ink/35 px-4 font-semibold transition-colors duration-150 hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            {example}
          </button>
        ))}
      </div>
      <p id="address-note" className="mt-4 text-sm text-muted">
        This runs in your browser. What you type isn&apos;t sent or saved.
      </p>
    </div>
  );
}
