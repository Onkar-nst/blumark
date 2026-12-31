import Link from "next/link";
import { logout } from "@/app/actions/auth";
import Logo from "@/components/ui/Logo";
import { can, roleLabels } from "@/lib/portal/roles";
import type { Profile } from "@/lib/portal/session";

export default function PortalHeader({ profile }: { profile: Profile }) {
  const links =
    profile.role === "customer"
      ? [{ href: "/account", label: "My machines" }]
      : [
          { href: "/admin", label: "Overview" },
          can(profile.role, "customers.view") && { href: "/admin/customers", label: "Customers" },
          can(profile.role, "inventory.view") && { href: "/admin/inventory", label: "Inventory" },
          can(profile.role, "team.manage") && { href: "/admin/team", label: "Team" },
        ].filter((l) => l !== false);
  return (
    <header className="border-b border-line bg-white">
      <div className="container-x flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
        <Logo />
        <div className="flex items-center gap-4">
          <p className="hidden text-right text-sm leading-tight sm:block">
            <span className="block font-medium text-ink">{profile.full_name}</span>
            <span className="text-muted">{roleLabels[profile.role]}</span>
          </p>
          <form action={logout}><button className="btn-outline !px-4 !py-2 !text-sm">Log out</button></form>
        </div>
        <nav aria-label="Portal" className="-mx-3 flex w-full flex-wrap gap-1">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-md px-3 py-2 text-sm font-medium text-ink/70 hover:bg-soft hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
