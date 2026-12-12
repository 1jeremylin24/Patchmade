import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requireWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Templates" };

export default async function TemplatesPage() {
  await requireWorkspace();
  return (
    <>
      <PageHeader title="Templates" description="Reusable emails with merge fields." />
      <EmptyState
        title="No templates yet"
        description="Write a template once and reuse it across campaigns."
        actionLabel="New template"
      />
    </>
  );
}
