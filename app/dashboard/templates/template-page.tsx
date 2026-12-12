import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import type { Template } from "@/lib/email";
import type { Workspace } from "@/lib/workspace";
import { TemplateEditor } from "./template-editor";

// Shared by the "new" and "edit" pages.
export function TemplatePage({ id, template, workspace }: { id: string | null; template: Template; workspace: Workspace }) {
  return (
    <>
      <Link href="/dashboard/templates" className="mb-4 inline-block py-1 text-sm text-accent-ink underline">
        Back to templates
      </Link>
      <PageHeader
        title={id ? "Edit template" : "New template"}
        description="The footer, with your address and an unsubscribe link, is added for you."
      />
      <TemplateEditor
        id={id}
        initial={template}
        sender={{ name: workspace.name, postal_address: workspace.postal_address }}
        canEdit={workspace.role !== "viewer"}
      />
    </>
  );
}
