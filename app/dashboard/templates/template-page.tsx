import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import type { Template } from "@/lib/template-schema";
import type { Workspace } from "@/lib/workspace";
import { TemplateEditor } from "./template-editor";

// Shared by the "new" and "edit" pages.
export function TemplatePage({ id, template, workspace }: { id: string | null; template: Template; workspace: Workspace }) {
  return (
    <>
      <BackLink href="/dashboard/templates">Back to templates</BackLink>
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
