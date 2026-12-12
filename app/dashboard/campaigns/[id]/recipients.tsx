import { ConfirmResult } from "./confirm-result";
import type { Campaign, Recipient } from "@/lib/campaigns";

const LABELS: Record<Recipient["status"], string> = {
  queued: "Waiting",
  delivered: "Delivered",
  bounced: "Bounced",
  complained: "Marked as spam",
  skipped: "Skipped",
};

type Props = { campaign: Campaign; recipients: Recipient[]; canPretend: boolean };

export function Recipients({ campaign, recipients, canPretend }: Props) {
  return (
    <section aria-labelledby="people" className="mt-10">
      <h2 id="people" className="text-lg font-semibold">
        People
      </h2>
      <p className="mt-1 text-sm text-muted">
        {recipients.length < campaign.recipients && `Showing ${recipients.length} of ${campaign.recipients}. `}
        {canPretend && "In the demo, you can open someone's unsubscribe page or pretend something went wrong."}
      </p>
      <ul aria-label="People" className="mt-4 divide-y divide-line border-y border-line">
        {recipients.map((person) => (
          <li key={person.email} className="py-4">
            <p className="font-semibold break-all">{person.email}</p>
            <p className="text-sm text-muted">
              {LABELS[person.status]}
              {person.unsubscribed && ", then unsubscribed"}
            </p>
            {canPretend && person.status === "delivered" && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {!person.unsubscribed && (
                  <a
                    href={`/unsubscribe/${person.token}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open their unsubscribe page: ${person.email} (new tab)`}
                    className="inline-flex min-h-11 items-center pr-3 text-sm text-accent-ink underline"
                  >
                    Open their unsubscribe page
                  </a>
                )}
                <ConfirmResult campaign={campaign.id} email={person.email} result="bounced" />
                <ConfirmResult campaign={campaign.id} email={person.email} result="complained" />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
