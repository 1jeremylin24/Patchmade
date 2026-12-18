import Link from "next/link";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { CONTACT_EMAIL } from "@/lib/site";

type Props = { title: string; updated: string; summary: React.ReactNode; children: React.ReactNode };

/** The frame for privacy, terms and accessibility: the short version first, then the detail. */
export function LegalPage({ title, updated, summary, children }: Props) {
  return (
    <>
      <div className="border-t-8 border-accent">
        <header className="mx-auto max-w-3xl px-4 pt-6 sm:px-8">
          <Link href="/" aria-label="Patchmade home" className="inline-block py-1">
            <Logo />
          </Link>
        </header>
        <main id="main" className="mx-auto max-w-3xl wrap-break-word px-4 pt-12 pb-24 sm:px-8 sm:pt-16">
          <h1 className="font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight sm:text-6xl">{title}</h1>
          <p className="mt-3 text-muted">Last updated {updated}</p>
          <div className="mt-8 rounded-xl bg-accent-soft p-6 text-lg leading-relaxed sm:p-8">{summary}</div>
          <div className="legal mt-10 max-w-[68ch] leading-relaxed">{children}</div>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}

export function ContactLink() {
  return <a href={`mailto:${CONTACT_EMAIL}`} className="wrap-anywhere">{CONTACT_EMAIL}</a>;
}
