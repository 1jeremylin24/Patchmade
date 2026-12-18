import Link from "next/link";
import { Icon } from "@/components/icons";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="-ml-1 mb-3 inline-flex min-h-11 items-center gap-1.5 px-1 font-semibold text-accent-ink hover:underline">
      <Icon name="arrow" className="size-4 rotate-180" />
      {children}
    </Link>
  );
}
