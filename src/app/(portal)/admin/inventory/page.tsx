import type { Metadata } from "next";
import { Boxes } from "lucide-react";
import ComingSoon from "@/components/portal/ComingSoon";
import PortalPage from "@/components/portal/PortalPage";
import { requireStaff } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage() {
  const profile = await requireStaff("inventory.view");
  return (
    <PortalPage profile={profile} title="Inventory" text="Spare parts, stock and the products they fit.">
      <ComingSoon icon={Boxes} title="Coming soon" text="You will be able to manage spare parts and stock here." />
    </PortalPage>
  );
}
