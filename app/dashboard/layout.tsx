import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/demo/actions";
import { DashboardNav } from "@/components/dashboard-nav";
import { requireWorkspace } from "@/lib/workspace";

// Applies to every dashboard page: keep them out of search results.
export const metadata: Metadata = { robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { workspace } = await requireWorkspace();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="border-b border-line bg-surface px-4 py-4 md:min-h-dvh md:border-r md:border-b-0 md:py-6">
        <Link href="/" className="inline-block px-3 font-mono text-sm font-semibold">
          patchmade
        </Link>
        <p className="mt-1 mb-4 px-3 text-sm break-words text-muted md:mb-8">{workspace.name}</p>
        <DashboardNav />
      </aside>
      <div className="min-w-0">
        {workspace.is_demo && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line px-4 py-2 text-sm sm:px-8">
            <p>
              <strong>Demo.</strong> No email is sent. Please don&apos;t enter real people&apos;s details.
              {workspace.expires_at && " This workspace is deleted after 24 hours."}
            </p>
            {/* Guests can't get back in after signing out, so only people with an account see this. */}
            {!workspace.expires_at && (
              <form action={signOut}>
                <button type="submit" className="min-h-11 cursor-pointer text-accent-ink underline">
                  Sign out
                </button>
              </form>
            )}
          </div>
        )}
        <main id="main" className="px-4 py-8 sm:px-8 md:py-10">
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
