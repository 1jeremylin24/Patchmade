import type { Metadata } from "next";
import { headers } from "next/headers";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { getSignupToken, listSignupRequests, MAX_WAITING } from "@/lib/signups";
import { requireWorkspace } from "@/lib/workspace";
import { PageSwitch, RequestList } from "./signup-controls";

export const metadata: Metadata = { title: "Sign-up page" };

/** The address people open: this site's own address plus the page's private token. */
async function addressFor(token: string): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}/join/${token}`;
}

export default async function SignupsPage(): Promise<React.JSX.Element> {
  const { supabase, workspace } = await requireWorkspace();
  const [requests, token] = await Promise.all([listSignupRequests(supabase, workspace.id), getSignupToken(supabase, workspace.id)]);
  const canEdit = workspace.role !== "viewer";

  return (
    <>
      <BackLink href="/dashboard/contacts">Back to contacts</BackLink>
      <PageHeader title="Sign-up page" description="Let people ask to join your list. Nobody is added until you say yes." />

      {requests === null ? (
        <p className="rounded-lg bg-wash px-6 py-10 text-center text-muted">
          The sign-up page isn&apos;t switched on for this workspace yet.
        </p>
      ) : (
        <>
          <section aria-labelledby="page-title">
            <h2 id="page-title" className="text-2xl font-bold">
              Share it
            </h2>
            <PageSwitch url={token ? await addressFor(token) : null} canEdit={canEdit} />
          </section>

          <section aria-labelledby="waiting-title" className="mt-12">
            <h2 id="waiting-title" className="text-2xl font-bold">
              Waiting for you ({requests.length})
            </h2>
            <p className="mt-1 text-muted">
              Up to {MAX_WAITING} people can wait at once. Approving someone adds them to a list called Sign-ups, with
              &ldquo;Signed up on a form&rdquo; as the reason they&apos;re on it.
            </p>
            <RequestList requests={requests} canEdit={canEdit} />
          </section>
        </>
      )}
    </>
  );
}
