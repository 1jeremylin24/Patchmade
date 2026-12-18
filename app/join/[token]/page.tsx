import type { Metadata } from "next";
import { SimplePage } from "@/components/simple-page";
import { getSignupPageName } from "@/lib/signups";
import { JoinForm } from "./join-form";

export const metadata: Metadata = {
  title: "Join the email list",
  robots: { index: false },
  referrer: "no-referrer", // the address holds a private token, so don't pass it to other sites
};

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }): Promise<React.JSX.Element> {
  const { token } = await params;
  const name = await getSignupPageName(token);

  if (!name) {
    return (
      <SimplePage title="This link doesn't work">
        <p className="mt-4 text-lg leading-relaxed text-muted">
          The sign-up page may be closed, or part of the address may be missing. Ask whoever sent it for a new link.
        </p>
      </SimplePage>
    );
  }
  return (
    <SimplePage title={`Join ${name}'s email list`}>
      <p className="mt-4 text-lg leading-relaxed text-muted">Fill this in to ask to be added. It takes a few seconds.</p>
      <JoinForm token={token} name={name} />
    </SimplePage>
  );
}
