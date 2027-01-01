import type { Metadata } from "next";
import PortalPage from "@/components/portal/PortalPage";
import { requireStaff } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage() {
  const profile = await requireStaff("inventory.view");
  return <PortalPage profile={profile} title="Inventory" text="Spare parts and stock come in phase 2." />;
}
