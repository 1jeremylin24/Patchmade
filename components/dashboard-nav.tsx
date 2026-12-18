"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";

const links = [
  { href: "/dashboard", label: "Start", icon: "flag" },
  { href: "/dashboard/contacts", label: "Contacts", icon: "people" },
  { href: "/dashboard/templates", label: "Templates", icon: "page" },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: "send" },
] as const;

// Client component only because it needs the current URL to highlight the active link.
export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Dashboard"
      className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:border-t max-md:border-white/10 max-md:bg-ink max-md:px-2 max-md:pt-1.5 max-md:pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))]"
    >
      {/* Phones: four tabs at the bottom, within reach of a thumb, or two rows if the text is set very large. Desktop: a vertical list. */}
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(4.4rem,1fr))] gap-1 md:grid-cols-1">
        {links.map(({ href, label, icon }) => {
          const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center justify-center rounded-md px-1 text-sm font-semibold max-md:min-h-14 max-md:flex-col max-md:gap-0.5 max-md:text-[0.8125rem] transition-colors duration-150 md:justify-start md:gap-3 md:px-3 md:text-base ${
                  active ? "bg-accent text-ink" : "text-white hover:bg-white/10"
                }`}
              >
                <Icon name={icon} className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
