"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { Button, fieldStyles } from "@/components/button";
import type { ContactList } from "@/lib/contacts";

type Props = { q: string; list: string; lists: ContactList[] };

/** Filters as you type. It's still an ordinary form, so the button works before this code has loaded. */
export function ContactSearch({ q, list, lists }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Follows the address when it changes from elsewhere, such as "Clear" or the Back button,
  // but never overwrites what someone is in the middle of typing.
  useEffect(() => {
    const fields = form.current?.elements;
    const search = fields?.namedItem("q");
    const select = fields?.namedItem("list");
    if (search instanceof HTMLInputElement && document.activeElement !== search) search.value = q;
    if (select instanceof HTMLSelectElement) select.value = list;
  }, [q, list]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function show(wait: number): void {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!form.current) return;
      const data = new FormData(form.current);
      const params = new URLSearchParams();
      for (const key of ["q", "list"]) {
        const value = String(data.get(key) ?? "").trim();
        if (value) params.set(key, value);
      }
      const query = params.toString();
      startTransition(() => router.replace(`/dashboard/contacts${query && `?${query}`}`, { scroll: false }));
    }, wait);
  }

  return (
    <form
      ref={form}
      role="search"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        show(0);
      }}
      className="flex flex-wrap items-end gap-3 rounded-xl bg-wash p-4"
    >
      <div className="min-w-0 flex-1 basis-48">
        <label htmlFor="q" className="font-semibold">
          Search
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={200}
          autoComplete="off"
          enterKeyHint="search"
          onChange={() => show(300)}
          className={`${fieldStyles} mt-1`}
        />
      </div>
      <div className="min-w-0 flex-1 basis-48">
        <label htmlFor="list" className="font-semibold">
          List
        </label>
        <select id="list" name="list" defaultValue={list} onChange={() => show(0)} className={`${fieldStyles} mt-1`}>
          <option value="">Everyone</option>
          {lists.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({l.contacts})
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" kind="secondary">
        Show
      </Button>
    </form>
  );
}
