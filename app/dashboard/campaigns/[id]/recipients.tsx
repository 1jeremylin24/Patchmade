import { buttonStyles } from "@/components/button";
import { Icon, type IconName } from "@/components/icons";
import { ConfirmResult } from "./confirm-result";
import type { Campaign, Recipient } from "@/lib/campaigns";

const LABELS: Record<Recipient["status"], string> = {
  queued: "Waiting",
  delivered: "Delivered",
  bounced: "Bounced",
  complained: "Marked as spam",
  skipped: "Skipped",
};

const ICONS: Record<Recipient["status"], IconName> = {
  queued: "send",
  delivered: "check",
  bounced: "alert",
  complained: "alert",
  skipped: "close",
};

type Props = { campaign: Campaign; recipients: Recipient[]; canPretend: boolean };

export function Recipients({ campaign, recipients, canPretend }: Props) {
  return (
    <section aria-labelledby="people" className="mt-10">
      <h2 id="people" className="text-2xl font-bold">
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
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <Icon
                name={ICONS[person.status]}
                className={`size-4 ${person.status === "delivered" ? "text-ok" : person.status === "queued" ? "" : "text-bad"}`}
              />
              {LABELS[person.status]}
              {person.unsubscribed && ", then unsubscribed"}
            </p>
            {canPretend && person.status === "delivered" && (
              <div className="-ml-3 mt-1 flex flex-wrap items-center">
                {!person.unsubscribed && (
                  <a
                    href={`/unsubscribe/${person.token}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Unsubscribe page: ${person.email} (new tab)`}
                    className={buttonStyles.quiet}
                  >
                    Unsubscribe page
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
