import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { buttonStyles } from "@/components/button";
import { Icon } from "@/components/icons";
import { MiniEmail } from "@/components/mini-email";
import { PageHeader } from "@/components/page-header";
import { STARTERS } from "@/lib/email";
import { getLists } from "@/lib/contacts";
import { getTemplates } from "@/lib/templates";
import { requireWorkspace } from "@/lib/workspace";
import { CampaignForm } from "./campaign-form";

export const metadata: Metadata = { title: "New campaign" };

export default async function NewCampaignPage({ searchParams }: { searchParams: Promise<{ template?: string | string[]; list?: string | string[] }> }) {
  const { supabase, workspace } = await requireWorkspace();
  if (workspace.role === "viewer") redirect("/dashboard/campaigns");
  const [templates, lists] = await Promise.all([
    getTemplates(supabase, workspace.id),
    getLists(supabase, workspace.id),
  ]);
  // The editor's "Check and send it" button says which template. Anything we don't recognize is ignored.
  const { template, list } = await searchParams;
  const chosen = templates.find((option) => option.id === template);
  const chosenList = lists.find((option) => option.id === list);
  // Both are needed, so send people to whichever is missing.
  const missing =
    templates.length === 0
      ? { text: "You need a template first.", href: "/dashboard/templates", label: "Make a template" }
      : lists.length === 0
        ? { text: "You need a list of contacts first.", href: "/dashboard/contacts/import", label: "Import contacts" }
        : null;

  return (
    <>
      <BackLink href="/dashboard/campaigns">Back to campaigns</BackLink>
      <PageHeader title="New campaign" description="Nothing goes out until you've seen who gets it." />
      {templates.length === 0 && (
        <section aria-labelledby="first-email" className="border-y border-line py-6">
          <h2 id="first-email" className="text-2xl font-bold">
            Write your first email
          </h2>
          <p className="mt-1 mb-5 text-muted">A campaign needs an email to send. Pick a starter and change the words.</p>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(STARTERS).map(([key, starter]) => (
              <li key={key}>
                <Link
                  href={`/dashboard/templates/new?starter=${key}`}
                  className="group block rounded-xl border border-ink/25 transition-[border-color,translate] duration-200 hover:-translate-y-1 hover:border-ink active:translate-y-0"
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
      {templates.length > 0 && missing && (
        <div className="border-y border-line py-6">
          <p className="mb-4">{missing.text}</p>
          <Link href={missing.href} className={buttonStyles.primary}>
            {missing.label}
          </Link>
        </div>
      )}
      {templates.length > 0 && !missing && <CampaignForm templates={templates} lists={lists} chosen={chosen?.id} chosenList={chosenList?.id} />}
    </>
  );
}
