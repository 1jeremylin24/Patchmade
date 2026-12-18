import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { MiniEmail } from "@/components/mini-email";
import { PageHeader } from "@/components/page-header";
import { plainSubject, STARTERS } from "@/lib/email";
import { getTemplates } from "@/lib/templates";
import { requireWorkspace } from "@/lib/workspace";
import { CopyTemplate } from "./copy-template";
import { DeleteTemplate } from "./delete-template";

export const metadata: Metadata = { title: "Templates" };

const BLANK = { name: "Blank", blocks: [] };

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
                  className="inline-block py-1 text-lg font-bold wrap-anywhere underline decoration-ink/30 hover:decoration-ink"
                >
                  {template.name}
                </Link>
                <p className="text-sm break-words text-muted">{plainSubject(template.subject) || "No subject yet"}</p>
              </div>
              {canEdit && (
                <div className="flex flex-wrap items-center gap-2">
                  <CopyTemplate id={template.id} name={template.name} />
                  <DeleteTemplate id={template.id} name={template.name} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {canEdit && (
        <section aria-labelledby="start" className="mt-10">
          <h2 id="start" className="text-2xl font-bold">
            Start a new template
          </h2>
          <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[...Object.entries(STARTERS), ["", BLANK] as const].map(([key, starter]) => (
              <li key={key}>
                <Link
                  href={`/dashboard/templates/new${key && `?starter=${key}`}`}
                  className="group block rounded-xl border border-ink/25 transition-[border-color,translate] duration-200 hover:border-ink hover:-translate-y-1 active:translate-y-0"
                >
                  <MiniEmail blocks={starter.blocks} />
                  <span className="flex items-center justify-between gap-3 border-t border-line px-4 py-3.5 font-bold">
                    {starter.name}
                    <Icon name="arrow" className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
