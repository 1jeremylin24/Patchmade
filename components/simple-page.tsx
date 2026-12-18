import Link from "next/link";
import { Logo } from "@/components/logo";

/** The frame for small standalone pages: demo, sign in, status, unsubscribe and errors. */
export function SimplePage({ title, aside, children }: { title?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  const width = aside ? "max-w-6xl sm:px-8" : "max-w-xl";
  return (
    <div className="flex min-h-dvh flex-col border-t-8 border-accent">
      <header className={`mx-auto w-full px-4 pt-6 ${width}`}>
        <Link href="/" aria-label="Patchmade home" className="inline-block py-1">
          <Logo />
        </Link>
      </header>
      <main
        id="main"
        className={`mx-auto w-full flex-1 px-4 pt-12 pb-20 sm:pt-16 ${width} ${aside ? "grid grid-cols-1 items-start gap-x-16 gap-y-12 lg:grid-cols-2" : ""}`}
      >
        <div className="min-w-0">
        {title && (
          <h1 className="font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight break-words sm:text-5xl">{title}</h1>
        )}
        {children}
        </div>
        {aside}
      </main>
      <footer className={`mx-auto w-full px-4 pb-8 ${width}`}>
        <ul className="flex flex-wrap gap-x-6 border-t border-line pt-4 text-sm text-muted">
          {(
            [
              ["/privacy", "Privacy"],
              ["/terms", "Terms"],
              ["/accessibility", "Accessibility"],
            ] as const
          ).map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="inline-flex min-h-11 items-center underline decoration-ink/30 hover:decoration-ink">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
