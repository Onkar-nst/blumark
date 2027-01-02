"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, ClipboardList, Forklift, LayoutDashboard, Users, UsersRound } from "lucide-react";

const icons = { overview: LayoutDashboard, customers: Users, inventory: Boxes, team: UsersRound, machines: Forklift, requests: ClipboardList };
export type NavItem = { href: string; label: string; icon: keyof typeof icons; /** Pages below this path belong to the item too. */ under?: string };

export default function PortalNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Portal" className="order-3 flex w-full flex-wrap gap-1 max-sm:-mx-2 lg:order-2 lg:mt-6 lg:flex-col lg:flex-nowrap">
      {items.map(({ href, label, icon, under }) => {
        const Icon = icons[icon];
        const current = path === href || (under !== undefined && path.startsWith(under));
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
