"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";

const links = [
  { href: "/dashboard/contacts", label: "Contacts", icon: "people" },
  { href: "/dashboard/templates", label: "Templates", icon: "page" },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: "send" },
] as const;

// Client component only because it needs the current URL to highlight the active link.
export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard">
      {/* Phones: three equal tabs. Desktop: a vertical list. */}
      <ul className="grid grid-cols-3 gap-1 md:grid-cols-1">
        {links.map(({ href, label, icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-semibold transition-colors duration-150 md:justify-start md:gap-3 md:px-3 md:text-base ${
                  active ? "bg-accent text-white" : "text-ink hover:bg-ink/8"
                }`}
              >
                <Icon name={icon} className="size-5 max-[380px]:hidden" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
