import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requireWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  await requireWorkspace();
  return (
    <>
      <PageHeader title="Campaigns" description="A template sent to a contact list." />
      <EmptyState
        title="No campaigns yet"
        description="You'll need a contact list and a template before you can send a campaign."
        actionLabel="New campaign"
      />
    </>
  );
}
