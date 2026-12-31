import type { Metadata } from "next";
import { Forklift } from "lucide-react";
import ComingSoon from "@/components/portal/ComingSoon";
import PortalPage from "@/components/portal/PortalPage";
import { requireCustomer } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "My machines" };

export default async function AccountPage() {
  const profile = await requireCustomer();
  return (
    <PortalPage photo profile={profile} title={`Welcome, ${profile.full_name}`} text="Your Blumark customer account.">
      <ComingSoon icon={Forklift} title="My machines" text="Your machines, warranty and spare parts will appear here soon." />
    </PortalPage>
  );
}
