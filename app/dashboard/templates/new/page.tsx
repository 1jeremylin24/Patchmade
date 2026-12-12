import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { STARTERS } from "@/lib/email";
import type { Template } from "@/lib/template-schema";
import { requireWorkspace } from "@/lib/workspace";
import { TemplatePage } from "../template-page";

export const metadata: Metadata = { title: "New template" };

const BLANK: Template = { name: "", subject: "", preheader: "", blocks: [] };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NewTemplatePage({ searchParams }: Props) {
  const { workspace } = await requireWorkspace();
  if (workspace.role === "viewer") redirect("/dashboard/templates");
  const { starter } = await searchParams;
  const known = typeof starter === "string" && Object.hasOwn(STARTERS, starter) ? STARTERS[starter] : undefined;
  return <TemplatePage id={null} template={known ?? BLANK} workspace={workspace} />;
}
