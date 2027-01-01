import type { Metadata } from "next";
import PortalPage from "@/components/portal/PortalPage";
import { requireStaff } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  const profile = await requireStaff("customers.view");
  return <PortalPage profile={profile} title="Customers" text="Customer logins, sold machines and warranty come in phase 2." />;
}
