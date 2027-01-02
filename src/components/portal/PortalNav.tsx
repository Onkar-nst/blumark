"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, Forklift, LayoutDashboard, Users, UsersRound } from "lucide-react";

const icons = { overview: LayoutDashboard, customers: Users, inventory: Boxes, team: UsersRound, machines: Forklift };
export type NavItem = { href: string; label: string; icon: keyof typeof icons };

export default function PortalNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Portal" className="no-scrollbar order-3 -mx-4 flex w-[calc(100%+2rem)] sm:gap-1 overflow-x-auto px-4 lg:order-2 lg:mx-0 lg:mt-6 lg:w-full lg:flex-col lg:px-0">
      {items.map(({ href, label, icon }) => {
        const Icon = icons[icon];
        const current = path === href || (href !== "/admin" && path.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2.5 rounded-md px-2 py-2.5 text-sm font-medium transition-colors sm:px-3 lg:gap-3 lg:text-[15px] ${
              current ? "bg-signal text-ink" : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className="size-[18px] max-sm:hidden" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
