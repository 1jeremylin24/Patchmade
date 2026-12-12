import { CONSENT_SOURCES } from "@/lib/consent";
import { toCsv } from "@/lib/contact-import";
import { allContacts } from "@/lib/contacts";
import { requireWorkspace } from "@/lib/workspace";

// Downloads every contact, including the consent record and whether the person is blocked.
export async function GET(): Promise<Response> {
  const { supabase, workspace } = await requireWorkspace();
  const contacts = await allContacts(supabase, workspace.id);
  const csv = toCsv(
    ["Email", "First name", "Last name", "How they agreed", "Note", "Added", "Do not email"],
    contacts.map((c) => [
      c.email,
      c.first_name,
      c.last_name,
      CONSENT_SOURCES[c.consent_source],
      c.consent_note,
      c.created_at.slice(0, 10),
      c.blocked_reason ?? "",
    ]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="patchmade-contacts.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
