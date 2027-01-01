import type { Metadata } from "next";
import PortalPage from "@/components/portal/PortalPage";
import { requireCustomer } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "My machines" };

export default async function AccountPage() {
  const profile = await requireCustomer();
  return (
    <PortalPage profile={profile} title="My machines" text="Your machines, warranty and spare parts will appear here soon." />
  );
}
