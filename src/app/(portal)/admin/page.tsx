import type { Metadata } from "next";
import Link from "next/link";
import PortalPage from "@/components/portal/PortalPage";
import { can, roleLabels, type Permission } from "@/lib/portal/roles";
import { requireStaff } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "Admin" };

const areas: { href: string; title: string; text: string; permission: Permission }[] = [
  { href: "/admin/customers", title: "Customers", text: "Customer logins, sold machines and warranty", permission: "customers.view" },
  { href: "/admin/inventory", title: "Inventory", text: "Spare parts, stock and the products they fit", permission: "inventory.view" },
  { href: "/admin/team", title: "Team", text: "Team members and their roles", permission: "team.manage" },
];

export default async function AdminPage() {
  const profile = await requireStaff();
  return (
    <PortalPage profile={profile} title={`Welcome, ${profile.full_name}`} text={`You are signed in as ${roleLabels[profile.role]}.`}>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {areas.filter((a) => can(profile.role, a.permission)).map((a) => (
          <li key={a.href}>
            <Link href={a.href} className="block h-full rounded-xl bg-white p-6 ring-1 ring-line transition-shadow hover:shadow-lg hover:shadow-ink/5">
              <h2 className="text-2xl leading-none text-ink">{a.title}</h2>
              <p className="mt-2 text-sm text-muted">{a.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </PortalPage>
  );
}
