import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Boxes, Forklift, Users, UsersRound, type LucideIcon } from "lucide-react";
import PortalPage from "@/components/portal/PortalPage";
import { can, roleLabels, type Permission } from "@/lib/portal/roles";
import { requireStaff } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "Admin" };

const areas: { href: string; title: string; text: string; permission: Permission; icon: LucideIcon }[] = [
  { href: "/admin/customers", title: "Customers", text: "Customer logins, sold machines and warranty", permission: "customers.view", icon: Users },
  { href: "/admin/machines", title: "Machines", text: "Machine models you sell", permission: "inventory.view", icon: Forklift },
  { href: "/admin/inventory", title: "Inventory", text: "Spare parts, stock and the machines they fit", permission: "inventory.view", icon: Boxes },
  { href: "/admin/team", title: "Team", text: "Team members and their roles", permission: "team.manage", icon: UsersRound },
];

export default async function AdminPage() {
  const profile = await requireStaff();
  return (
    <PortalPage photo profile={profile} title={`Welcome, ${profile.full_name}`} text={`You are signed in as ${roleLabels[profile.role]}.`}>
      <ul className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
        {areas.filter((a) => can(profile.role, a.permission)).map((a) => (
          <li key={a.href}>
            <Link href={a.href} className="group flex h-full flex-col rounded-xl bg-white p-6 ring-1 ring-line transition-shadow hover:shadow-lg hover:shadow-ink/5">
              <span className="grid size-12 place-items-center rounded-lg bg-signal text-ink"><a.icon className="size-6" aria-hidden /></span>
              <h2 className="mt-6 text-3xl leading-none text-ink">{a.title}</h2>
              <p className="mt-2 mb-6 text-muted">{a.text}</p>
              <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-ink">
                Open <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PortalPage>
  );
}
