import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/button";
import { PageHeader } from "@/components/page-header";
import { STARTERS } from "@/lib/email";
import { getTemplates } from "@/lib/templates";
import { requireWorkspace } from "@/lib/workspace";
import { DeleteTemplate } from "./delete-template";

export const metadata: Metadata = { title: "Templates" };

export default async function TemplatesPage() {
  const { supabase, workspace } = await requireWorkspace();
  const templates = await getTemplates(supabase, workspace.id);
  const canEdit = workspace.role !== "viewer";

  return (
    <>
      <PageHeader title="Templates" description="Emails you can write once and use again." />

      {templates.length === 0 ? (
        <p className="rounded-lg bg-wash px-6 py-10 text-lg text-muted">
          No templates yet.{canEdit && " Pick a starting point below. You can change every word."}
        </p>
      ) : (
        <ul aria-label="Templates" className="divide-y divide-line border-y border-line">
          {templates.map((template) => (
            <li key={template.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
              <div className="min-w-0 flex-1 basis-64">
                <Link
                  href={`/dashboard/templates/${template.id}`}
                  className="inline-block py-1 text-lg font-bold break-words underline decoration-ink/30 hover:decoration-ink"
                >
                  {template.name}
                </Link>
                <p className="text-sm break-words text-muted">{template.subject || "No subject yet"}</p>
              </div>
              {canEdit && <DeleteTemplate id={template.id} name={template.name} />}
            </li>
          ))}
        </ul>
      )}

      {canEdit && (
        <section aria-labelledby="start" className="mt-10">
          <h2 id="start" className="text-2xl font-bold">
            Start a new template
          </h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {Object.entries(STARTERS).map(([key, starter]) => (
              <li key={key}>
                <Link href={`/dashboard/templates/new?starter=${key}`} className={buttonStyles.secondary}>
                  {starter.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/dashboard/templates/new" className={buttonStyles.secondary}>
                Blank
              </Link>
            </li>
          </ul>
        </section>
      )}
    </>
  );
}
