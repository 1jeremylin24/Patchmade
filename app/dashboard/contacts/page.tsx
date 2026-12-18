import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { buttonStyles } from "@/components/button";
import { PageHeader } from "@/components/page-header";
import { CONSENT_SOURCES } from "@/lib/consent";
import { getLists, PAGE_SIZE, searchContacts, type Contact } from "@/lib/contacts";
import { listSignupRequests } from "@/lib/signups";
import { requireWorkspace } from "@/lib/workspace";
import { ContactActions } from "./contact-actions";
import { ContactSearch } from "./contact-search";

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

/** "AO" for Amara Okafor. Spread keeps letters such as emoji and accents whole. */
function initials({ first_name, last_name, email }: Contact): string {
  const letters = [first_name, last_name].map((name) => [...name.trim()][0] ?? "").join("");
  return letters || ([...email][0] ?? "");
}

export default async function ContactsPage({ searchParams }: Props) {
  const { q, list, page } = paramsSchema.parse(await searchParams);
  const { supabase, workspace } = await requireWorkspace();
  const [contacts, lists, waiting] = await Promise.all([
    searchContacts(supabase, workspace.id, { search: q, list, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    getLists(supabase, workspace.id),
    listSignupRequests(supabase, workspace.id), // null until the sign-up migration has been run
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
          {waiting !== null && (
            <Link href="/dashboard/contacts/signups" className={buttonStyles.secondary}>
              Sign-up page
              {waiting.length > 0 && <span className="rounded-full bg-accent px-2 text-sm">{waiting.length} waiting</span>}
            </Link>
          )}
          {/* A plain link, because this downloads a file instead of opening a page. */}
          <a href="/dashboard/contacts/export" className={buttonStyles.secondary}>
            Export all
          </a>
        </div>
      </div>

      <ContactSearch q={q} list={list ?? ""} lists={lists} />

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
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3 transition-colors duration-150 hover:bg-wash/70">
              <div className="flex min-w-0 flex-1 basis-64 items-center gap-4">
                <span
                  aria-hidden="true"
                  className={`grid size-12 shrink-0 place-items-center rounded-full font-display text-lg font-bold uppercase ${
                    c.blocked_reason ? "border-2 border-dashed border-ink/35 text-muted" : "bg-accent-soft text-ink"
                  }`}
                >
                  {initials(c)}
                </span>
                <div className="min-w-0">
                <p className="text-lg font-bold break-words">{`${c.first_name} ${c.last_name}`.trim() || c.email}</p>
                {(c.first_name || c.last_name) && <p className="break-all">{c.email}</p>}
                <p className="text-sm break-words text-muted">
                  {CONSENT_SOURCES[c.consent_source]}
                  {c.consent_note && ` · ${c.consent_note}`}
                </p>
                {c.blocked_reason && (
                  <p className="mt-1 font-semibold">
                    <span className="marked">Do not email: {BLOCKED[c.blocked_reason]}</span>
                  </p>
                )}
                </div>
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
