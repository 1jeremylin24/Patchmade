import Link from "next/link";
import { Logo } from "@/components/logo";
import { CONTACT_EMAIL, REPO_URL } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="bg-accent text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-10 gap-y-6 px-4 py-10 sm:px-8">
        <Logo markClassName="text-white" />
        <p>A class project, built in the open.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 font-semibold">
          <a href={`mailto:${CONTACT_EMAIL}`} className="py-2 underline decoration-white/50 hover:decoration-white">
            {CONTACT_EMAIL}
          </a>
          <a href={REPO_URL} className="py-2 underline decoration-white/50 hover:decoration-white">
            Code on GitHub
          </a>
          <Link href="/status" className="py-2 underline decoration-white/50 hover:decoration-white">
            System status
          </Link>
        </nav>
      </div>
    </footer>
  );
}
