import Link from "next/link";
import { Logo } from "@/components/logo";
import { CONTACT_EMAIL, REPO_URL } from "@/lib/site";

const link = "inline-flex min-h-11 items-center underline decoration-white/40 hover:decoration-white";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-x-16 gap-y-10 px-4 py-14 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm leading-relaxed text-white/85">
            A class project, built in the open. It can&apos;t send real email. It isn&apos;t connected with any other
            business called Patchmade.
          </p>
        </div>
        <nav aria-label="Project">
          <ul className="space-y-1.5">
            <li>
              <a href={`mailto:${CONTACT_EMAIL}`} className={`${link} break-all`}>
                {CONTACT_EMAIL}
              </a>
            </li>
            <li>
              <a href={REPO_URL} className={link}>
                Code on GitHub
              </a>
            </li>
            <li>
              <Link href="/status" className={link}>
                System status
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Legal">
          <ul className="space-y-1.5">
            <li>
              <Link href="/privacy" className={link}>
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={link}>
                Terms
              </Link>
            </li>
            <li>
              <Link href="/accessibility" className={link}>
                Accessibility
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div aria-hidden="true" className="footer-mark">
        patchmade
      </div>
    </footer>
  );
}
