import type { Metadata } from "next";
import { Users } from "lucide-react";
import ComingSoon from "@/components/portal/ComingSoon";
import { AddCustomerForm, CustomerControls } from "@/components/portal/CustomerForms";
import PersonRow from "@/components/portal/PersonRow";
import PortalPage from "@/components/portal/PortalPage";
import { can } from "@/lib/portal/roles";
import { requireStaff, type Profile } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  const profile = await requireStaff("customers.view");
  const manage = can(profile.role, "customers.manage");
  const { data: customers, error } = await adminClient()
    .from("profiles")
    .select("id, email, full_name, role, active")
    .eq("role", "customer")
    .order("full_name")
    .overrideTypes<Profile[], { merge: false }>();
  if (error) throw new Error(`Could not load customers: ${error.message}`);
  return (
    <PortalPage profile={profile} title="Customers" text="Customers who can log in to see their Blumark account.">
      {manage && <AddCustomerForm />}
      {customers.length ? (
        <ul className="divide-y divide-line rounded-xl bg-white ring-1 ring-line">
          {customers.map((c) => (
            <PersonRow key={c.id} person={c}>{manage && <CustomerControls id={c.id} active={c.active} />}</PersonRow>
          ))}
        </ul>
      ) : (
        <ComingSoon icon={Users} title="No customers yet" text="Customers will be listed here after they are added." />
      )}
    </PortalPage>
  );
}
