import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { getLists } from "@/lib/contacts";
import { requireWorkspace } from "@/lib/workspace";
import { ImportWizard } from "./import-wizard";

export const metadata: Metadata = { title: "Import contacts" };

export default async function ImportPage() {
  const { supabase, workspace } = await requireWorkspace();
  if (workspace.role === "viewer") redirect("/dashboard/contacts");
  const lists = await getLists(supabase, workspace.id);

  return (
    <>
      <Link href="/dashboard/contacts" className="mb-4 inline-block py-1 text-sm text-accent-ink underline">
        Back to contacts
      </Link>
      <PageHeader title="Import contacts" description="Add people from a spreadsheet saved as CSV." />
      <ImportWizard demo={workspace.is_demo} lists={lists.map((list) => list.name)} />
    </>
  );
}
