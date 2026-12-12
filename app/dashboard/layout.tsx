import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/demo/actions";
import { DashboardNav } from "@/components/dashboard-nav";
import { Logo } from "@/components/logo";
import { requireWorkspace } from "@/lib/workspace";

// Applies to every dashboard page: keep them out of search results.
export const metadata: Metadata = { robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { workspace } = await requireWorkspace();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b border-line bg-wash px-4 pt-4 pb-3 md:border-r md:border-b-0">
        <div className="md:sticky md:top-5">
          <Link href="/" aria-label="Patchmade home" className="inline-block py-1 md:px-2">
            <Logo />
          </Link>
          <p className="mt-1 mb-3 font-semibold break-words text-muted md:mt-5 md:mb-5 md:px-3">{workspace.name}</p>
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
            {/* Guests can't get back in after signing out, so only people with an account see this. */}
            {!workspace.expires_at && (
              <form action={signOut}>
                <button type="submit" className="min-h-8 cursor-pointer font-semibold underline">
                  Sign out
                </button>
              </form>
            )}
          </div>
        )}
        <main id="main" className="px-4 py-8 sm:px-10 md:py-12">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
