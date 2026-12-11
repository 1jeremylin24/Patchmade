import Link from "next/link";

// A link styled as the primary button. Using a link (not <button>) because it navigates.
export function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-ink"
    >
      {children}
    </Link>
  );
}
