import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { buttonStyles } from "@/components/button";
import { PageHeader } from "@/components/page-header";
import { getLists } from "@/lib/contacts";
import { getTemplates } from "@/lib/templates";
import { requireWorkspace } from "@/lib/workspace";
import { CampaignForm } from "./campaign-form";

export const metadata: Metadata = { title: "New campaign" };

export default async function NewCampaignPage({ searchParams }: { searchParams: Promise<{ template?: string | string[] }> }) {
  const { supabase, workspace } = await requireWorkspace();
  if (workspace.role === "viewer") redirect("/dashboard/campaigns");
  const [templates, lists] = await Promise.all([
    getTemplates(supabase, workspace.id),
    getLists(supabase, workspace.id),
  ]);
  // The editor's "Check and send it" button says which template. Anything we don't recognize is ignored.
  const { template } = await searchParams;
  const chosen = templates.find((option) => option.id === template);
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
      {missing ? (
        <div className="border-y border-line py-6">
          <p className="mb-4">{missing.text}</p>
          <Link href={missing.href} className={buttonStyles.primary}>
            {missing.label}
          </Link>
        </div>
      ) : (
        <CampaignForm templates={templates} lists={lists} chosen={chosen?.id} />
      )}
    </>
  );
}
