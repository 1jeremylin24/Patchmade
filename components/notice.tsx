import { Icon } from "@/components/icons";
import type { Issue } from "@/lib/email";

/** An error message. Put it inside an element with role="alert" that is always on the page. */
export function ErrorNote({ children, className = "mt-4" }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`flex gap-2.5 rounded-md bg-bad/8 px-4 py-3 font-semibold text-bad ${className}`}>
      <Icon name="alert" className="mt-0.5 size-5" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/** One thing to look at. Highlighted when it must be fixed, plain when it's only worth knowing. */
export function CheckRow({ level, children }: { level: Issue["level"] | "info"; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 py-3">
      <Icon
        name={level === "info" ? "people" : "alert"}
        className={`mt-0.5 size-5 ${level === "info" ? "text-muted" : "text-accent"}`}
      />
      <span className="min-w-0 break-words">
        {level === "error" && <strong className="marked">Fix before sending</strong>}
        {level === "warning" && <strong>Worth a look:</strong>}
        {level !== "info" && " "}
        {children}
      </span>
    </li>
  );
}
