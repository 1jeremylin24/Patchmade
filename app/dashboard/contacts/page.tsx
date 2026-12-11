import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Contacts" };

export default function ContactsPage() {
  return (
    <>
      <PageHeader title="Contacts" description="People you can email, grouped into lists." />
      <EmptyState
        title="No contacts yet"
        description="Upload a CSV with at least an email column to create your first list."
        actionLabel="Upload CSV"
      />
    </>
  );
}
