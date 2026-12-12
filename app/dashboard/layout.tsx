import type { Metadata } from "next";
import Link from "next/link";
import { DashboardNav } from "@/components/dashboard-nav";

// Applies to every dashboard page: keep them out of search results.
export const metadata: Metadata = { robots: { index: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[14rem_1fr]">
      <aside className="border-b border-line bg-surface px-4 py-4 md:min-h-dvh md:border-b-0 md:border-r md:py-6">
        <Link href="/" className="mb-4 inline-block px-3 font-mono text-sm font-semibold md:mb-8">
          patchmade
        </Link>
        <DashboardNav />
      </aside>
      <main id="main" className="px-4 py-8 sm:px-8 md:py-10">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
