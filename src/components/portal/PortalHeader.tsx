import { LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import Logo from "@/components/ui/Logo";
import { can, roleLabels } from "@/lib/portal/roles";
import type { Profile } from "@/lib/portal/session";
import Avatar from "./Avatar";
import PortalNav, { type NavItem } from "./PortalNav";

/** Dark side menu on desktop, bar on top on phones and tablets. */
export default function PortalHeader({ profile }: { profile: Profile }) {
  const { role, full_name } = profile;
  const items: NavItem[] = [];
  if (role === "customer") {
    items.push({ href: "/account", label: "My machines", icon: "machines", under: "/account/machines/" });
    items.push({ href: "/account/requests", label: "My requests", icon: "requests" });
  } else {
    items.push({ href: "/admin", label: "Overview", icon: "overview" });
    if (can(role, "customers.view")) items.push({ href: "/admin/customers", label: "Customers", icon: "customers", under: "/admin/customers/" });
    if (can(role, "inventory.view")) items.push({ href: "/admin/machines", label: "Machines", icon: "machines" });
    if (can(role, "inventory.view")) items.push({ href: "/admin/inventory", label: "Inventory", icon: "inventory", under: "/admin/inventory/" });
    if (can(role, "requests.view")) items.push({ href: "/admin/requests", label: "Requests", icon: "requests" });
    if (can(role, "team.manage")) items.push({ href: "/admin/team", label: "Team", icon: "team" });
  }
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 bg-navy-950 px-4 pt-4 pb-3 text-white lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:overflow-y-auto lg:px-4 lg:py-6">
      <Logo light className="lg:px-3" />
      <PortalNav items={items} />
      <div className="order-2 ml-auto flex min-w-0 items-center gap-3 lg:order-3 lg:mt-auto lg:ml-0 lg:border-t lg:border-white/10 lg:pt-5">
        <Avatar name={full_name} className="bg-white/10 text-white max-sm:hidden" />
        <div className="min-w-0 flex-1 text-sm leading-tight max-sm:hidden">
          <p className="truncate font-medium">{full_name}</p>
          <p className="mt-0.5 text-white/60">{roleLabels[role]}</p>
        </div>
        <form action={logout}>
          <button title="Log out" className="flex items-center gap-2 rounded-md p-2.5 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white">
            <LogOut className="size-[18px]" aria-hidden />
            <span className="lg:sr-only">Log out</span>
          </button>
        </form>
      </div>
    </header>
  );
}
