import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Button, buttonStyles, fieldStyles } from "@/components/button";
import { PageHeader } from "@/components/page-header";
import { CONSENT_SOURCES } from "@/lib/consent";
import { getLists, PAGE_SIZE, searchContacts, type Contact } from "@/lib/contacts";
import { requireWorkspace } from "@/lib/workspace";
import { ContactActions } from "./contact-actions";

export const metadata: Metadata = { title: "Contacts" };

// Anything odd in the address bar falls back to the plain, unfiltered page.
const paramsSchema = z.object({
  q: z.string().trim().max(200).catch(""),
  list: z.uuid().nullable().catch(null),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

const BLOCKED: Record<NonNullable<Contact["blocked_reason"]>, string> = {
  unsubscribed: "Unsubscribed",
  bounced: "Address doesn't work",
  complained: "Marked as spam",
  manual: "Stopped by you",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ContactsPage({ searchParams }: Props) {
  const { q, list, page } = paramsSchema.parse(await searchParams);
  const { supabase, workspace } = await requireWorkspace();
  const [contacts, lists] = await Promise.all([
    searchContacts(supabase, workspace.id, { search: q, list, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    getLists(supabase, workspace.id),
  ]);

  const link = (target: number): string => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (list) params.set("list", list);
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return `/dashboard/contacts${query ? `?${query}` : ""}`;
  };
  // Past the end, for example after deleting the last contact on the last page.
  if (contacts.length === 0 && page > 1) redirect(link(1));

  const total = contacts[0]?.total ?? 0;
  const filtered = q !== "" || list !== null;
  const canEdit = workspace.role !== "viewer";

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <PageHeader title="Contacts" description="People you can email, grouped into lists." />
        <div className="mb-8 flex flex-wrap gap-3">
          {canEdit && (
            <Link href="/dashboard/contacts/import" className={buttonStyles.primary}>
              Import contacts
            </Link>
          )}
          {/* A plain link, because this downloads a file instead of opening a page. */}
          <a href="/dashboard/contacts/export" className={buttonStyles.secondary}>
            Export all
          </a>
        </div>
      </div>

      {/* The key makes the fields reset when someone follows the "Clear" link. */}
      <form key={`${q}|${list}`} className="flex flex-wrap items-end gap-3 rounded-lg bg-wash p-4" role="search">
        <div className="min-w-0 flex-1 basis-48">
          <label htmlFor="q" className="font-semibold">
            Search
          </label>
          <input id="q" name="q" type="search" defaultValue={q} maxLength={200} className={`${fieldStyles} mt-1`} />
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <label htmlFor="list" className="font-semibold">
            List
          </label>
          <select id="list" name="list" defaultValue={list ?? ""} className={`${fieldStyles} mt-1`}>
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

      <div className="mt-6 flex flex-wrap gap-x-4 text-sm text-muted">
        <p role="status">
          {total.toLocaleString("en-US")} {total === 1 ? "contact" : "contacts"}
          {filtered && " found"}
        </p>
        {filtered && (
          <Link href="/dashboard/contacts" className="text-accent-ink underline">
            Clear
          </Link>
        )}
      </div>

      {contacts.length === 0 ? (
        <div className="mt-3 rounded-lg bg-wash px-6 py-14 text-center">
          <h2 className="text-xl font-bold">{filtered ? "Nobody matches" : "No contacts yet"}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            {filtered
              ? "Try part of a name or address, or choose another list."
              : "Import a CSV to create your first list. We'll explain any rows we can't use."}
          </p>
        </div>
      ) : (
        <ul aria-label="Contacts" className="mt-3 divide-y divide-line border-y border-line">
          {contacts.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-lg font-bold break-words">{`${c.first_name} ${c.last_name}`.trim() || c.email}</p>
                {(c.first_name || c.last_name) && <p className="break-all">{c.email}</p>}
                <p className="text-sm break-words text-muted">
                  {CONSENT_SOURCES[c.consent_source]}
                  {c.consent_note && `: ${c.consent_note}`}
                </p>
                {c.blocked_reason && (
                  <p className="mt-1 font-semibold">
                    <span className="marked">Do not email: {BLOCKED[c.blocked_reason]}</span>
                  </p>
                )}
              </div>
              {canEdit && <ContactActions id={c.id} email={c.email} blocked={c.blocked_reason !== null} />}
            </li>
          ))}
        </ul>
      )}

      {total > PAGE_SIZE && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4 text-sm">
          {page > 1 ? (
            <Link href={link(page - 1)} className={buttonStyles.secondary}>
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span>
            Page {page} of {Math.ceil(total / PAGE_SIZE)}
          </span>
          {page * PAGE_SIZE < total ? (
            <Link href={link(page + 1)} className={buttonStyles.secondary}>
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
