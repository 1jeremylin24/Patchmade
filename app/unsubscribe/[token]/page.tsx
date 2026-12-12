import type { Metadata } from "next";
import { getUnsubscribeDetails } from "@/lib/unsubscribe";
import { UnsubscribeForm } from "./unsubscribe-form";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false },
  referrer: "no-referrer", // the address holds a personal token, so don't pass it to other sites
};

// Opening this page changes nothing, because email security scanners open every link they see.
// Mail apps with their own Unsubscribe button use /api/unsubscribe instead.
export default async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const details = await getUnsubscribeDetails(token);

  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16 sm:py-24">
      {!details && (
        <>
          <h1 className="text-3xl font-semibold tracking-tight">This link doesn&apos;t work</h1>
          <p className="mt-3 text-muted">
            Part of the address may be missing. Open the link in the email again, or reply to the email and ask to be
            removed.
          </p>
        </>
      )}
      {details && (
        <div role="status">
          <h1 className="text-3xl font-semibold tracking-tight break-words">
            {details.done ? "You're unsubscribed" : `Stop getting email from ${details.sender_name}?`}
          </h1>
          <p className="mt-3 break-words text-muted">
            {details.done
              ? `${details.sender_name} can't email ${details.masked_email} through Patchmade any more.`
              : `This is for ${details.masked_email}. It takes effect straight away.`}
          </p>
        </div>
      )}
      {details && !details.done && <UnsubscribeForm token={token} />}
    </main>
  );
}
