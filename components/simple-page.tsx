import Link from "next/link";
import { Logo } from "@/components/logo";

/** The frame for small standalone pages: demo, sign in, status, unsubscribe and errors. */
export function SimplePage({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh border-t-8 border-accent">
      <header className="mx-auto max-w-xl px-4 pt-6">
        <Link href="/" aria-label="Patchmade home" className="inline-block py-1">
          <Logo />
        </Link>
      </header>
      <main id="main" className="mx-auto max-w-xl px-4 pt-12 pb-20 sm:pt-16">
        {title && (
          <h1 className="font-display text-4xl leading-tight font-bold tracking-tight break-words sm:text-5xl">{title}</h1>
        )}
        {children}
      </main>
    </div>
  );
}
