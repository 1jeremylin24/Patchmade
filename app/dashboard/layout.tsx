import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/demo/actions";
import { DashboardNav } from "@/components/dashboard-nav";
import { FeedbackLink } from "@/components/feedback-link";
import { Logo } from "@/components/logo";
import { requireWorkspace } from "@/lib/workspace";

// Applies to every dashboard page: keep them out of search results.
export const metadata: Metadata = { robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { workspace } = await requireWorkspace();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b border-white/10 bg-ink px-4 py-2.5 text-white md:border-r md:border-b-0 md:pt-4">
        <div className="max-md:flex max-md:flex-wrap max-md:items-center max-md:justify-between max-md:gap-x-4 md:sticky md:top-5">
          <Link href="/" aria-label="Patchmade home" className="inline-block shrink-0 py-1 md:px-2">
            <Logo />
          </Link>
          <p className="min-w-0 truncate text-sm max-md:grow max-md:basis-24 max-md:text-right font-semibold text-white/70 md:mt-5 md:mb-5 md:px-3 md:text-base md:break-words md:whitespace-normal">{workspace.name}</p>
          <DashboardNav />
        </div>
      </aside>
      <div className="min-w-0">
        {workspace.is_demo && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-ink px-4 py-2.5 text-sm text-white sm:px-10">
            <p>
              <strong>Demo.</strong> No email is sent. Please don&apos;t enter real people&apos;s details.
              {workspace.expires_at && " This workspace is deleted after 24 hours."}
            </p>
            <FeedbackLink />
            {/* Guests can't get back in after signing out, so only people with an account see this. */}
            {!workspace.expires_at && (
              <form action={signOut}>
                <button type="submit" className="min-h-11 cursor-pointer font-semibold underline">
                  Sign out
                </button>
              </form>
            )}
          </div>
        )}
        <main id="main" className="px-4 pt-8 pb-28 sm:px-10 md:py-12">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
