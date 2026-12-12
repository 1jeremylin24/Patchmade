import type { Metadata } from "next";
import { SimplePage } from "@/components/simple-page";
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

  if (!details) {
    return (
      <SimplePage title="This link doesn't work">
        <p className="mt-4 text-lg leading-relaxed text-muted">
          Part of the address may be missing. Open the link in the email again, or reply to the email and ask to be
          removed.
        </p>
      </SimplePage>
    );
  }
  return (
    <SimplePage title={details.done ? "You're unsubscribed" : `Stop getting email from ${details.sender_name}?`}>
      <p role="status" className="mt-4 text-lg leading-relaxed break-words text-muted">
        {details.done
          ? `${details.sender_name} can't email ${details.masked_email} through Patchmade any more.`
          : `This is for ${details.masked_email}. It takes effect straight away.`}
      </p>
      {!details.done && <UnsubscribeForm token={token} />}
    </SimplePage>
  );
}
