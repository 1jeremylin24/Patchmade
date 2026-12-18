import { ButtonLink } from "@/components/button-link";

// Inside the dashboard, keep the menu on screen instead of showing the site's full-page version.
export default function DashboardNotFound() {
  return (
    <>
      <h1 className="font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 mb-8 text-lg text-muted">It may have been deleted, or it belongs to another workspace.</p>
      <ButtonLink href="/dashboard/contacts">Go to your contacts</ButtonLink>
    </>
  );
}
