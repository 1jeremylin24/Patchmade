import { CONTACT_EMAIL } from "@/lib/site";

const questions = ["Do you send email for a group? What kind?", "What got in your way?", "What is missing?"];
// Mail links need \r\n for a new line.
const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Patchmade feedback")}&body=${encodeURIComponent(
  questions.map((question) => `${question}\r\n\r\n\r\n`).join(""),
)}`;

/** Opens an email to us. The address is shown too, because some in-app browsers can't open a mail link. */
export function FeedbackLink({ children = "Tell us what's missing" }: { children?: string }) {
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-1.5">
      <a href={href} className="inline-flex min-h-11 items-center font-semibold underline">
        {children}
      </a>
      <span className="min-w-0 wrap-anywhere">({CONTACT_EMAIL})</span>
    </span>
  );
}

/** The question to ask right after someone has sent, undone or finished a practice campaign. */
export function FeedbackPrompt({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <p className="font-bold">What would stop your group using it?</p>
      <FeedbackLink />
    </div>
  );
}
