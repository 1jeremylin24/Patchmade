import Link from "next/link";
import { buttonStyles } from "@/components/button";

// A link styled as the primary button. Using a link (not <button>) because it navigates.
export function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={buttonStyles.primary}>
      {children}
    </Link>
  );
}
