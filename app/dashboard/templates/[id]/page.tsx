import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTemplate } from "@/lib/templates";
import { requireWorkspace } from "@/lib/workspace";
import { TemplatePage } from "../template-page";

export const metadata: Metadata = { title: "Edit template" };

export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, workspace } = await requireWorkspace();
  const { id } = await params;
  const template = await getTemplate(supabase, workspace.id, id);
  if (!template) notFound();
  return <TemplatePage id={id} template={template} workspace={workspace} />;
}
