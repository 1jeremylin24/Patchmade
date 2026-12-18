"use client";

import { Icon } from "@/components/icons";

// "there" makes "Hi there," for anyone whose name we don't know.
const FIRST_NAME = "{{first_name|there}}";

type Props = { field: string; label: string; value: string; max: number; onChange: (value: string) => void };

/** Puts the reader's first name where the cursor is, so nobody has to learn the code for it. */
export function AddName({ field, label, value, max, onChange }: Props) {
  function insert(): void {
    const input = document.getElementById(field);
    if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    const next = value.slice(0, start) + FIRST_NAME + value.slice(end);
    if (next.length > max) return;
    onChange(next);
    // After React has drawn the new text, carry on from just past the name.
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + FIRST_NAME.length, start + FIRST_NAME.length);
    });
  }

  return (
    <button
      type="button"
      aria-label={`Add first name to ${label}`}
      onClick={insert}
      className="-ml-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-accent-ink transition-colors duration-150 hover:bg-accent-soft disabled:hidden"
    >
      <Icon name="plus" className="size-4" /> Add first name
    </button>
  );
}
