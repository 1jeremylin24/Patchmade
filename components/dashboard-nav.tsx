"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard/contacts", label: "Contacts" },
  { href: "/dashboard/templates", label: "Templates" },
  { href: "/dashboard/campaigns", label: "Campaigns" },
];

// Client component only because it needs the current URL to highlight the active link.
export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard">
      {/* Phones: a horizontal row that can scroll. Desktop: a vertical list. */}
      <ul className="flex gap-1 overflow-x-auto md:flex-col">
        {links.map(({ href, label }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`block whitespace-nowrap rounded-md px-3 py-2 text-sm ${
                  active
                    ? "bg-accent/10 font-semibold text-accent-ink"
                    : "text-muted hover:bg-paper hover:text-ink"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
