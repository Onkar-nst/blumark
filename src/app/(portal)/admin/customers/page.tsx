import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { addCustomer } from "@/app/actions/customers";
import ActionForm from "@/components/portal/ActionForm";
import Avatar from "@/components/portal/Avatar";
import { Field } from "@/components/portal/form";
import PortalPage from "@/components/portal/PortalPage";
import { Area, Badge, Empty, Fold, Search } from "@/components/portal/ui";
import { LIST_MAX, rows, search } from "@/lib/portal/db";
import { can } from "@/lib/portal/roles";
import { requireStaff, type Profile } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Customers" };

type Row = Profile & { phone: string; machines: [{ count: number }] };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  const profile = await requireStaff("customers.view");
  const params = await searchParams;
  const q = String(params.q ?? "").trim();
  let query = adminClient()
    .from("profiles")
    .select("id, email, full_name, role, active, phone, machines:sold_machines!customer_id(count)")
    .eq("role", "customer");
  if (q) query = query.or(search(q, ["full_name", "email", "phone"]));
  const customers = await rows<Row[]>(query.order("full_name").limit(LIST_MAX));
  return (
    <PortalPage profile={profile} title="Customers" text="Customer logins, the machines they bought and their warranty.">
      <div className="grid gap-4">
        {can(profile.role, "customers.manage") && (
          <Fold title="Add a customer" open={params.add === "1"}>
            <ActionForm action={addCustomer} button="Add and send login email" clear>
              <div className="grid gap-4 md:grid-cols-3">
                <Field id="name" label="Customer or company name" maxLength={120} required />
                <Field id="email" label="Email" type="email" required />
                <Field id="phone" label="Phone (optional)" type="tel" maxLength={40} />
              </div>
              <Area id="address" label="Address (optional)" max={500} />
            </ActionForm>
          </Fold>
        )}
        <Search path="/admin/customers" q={q} label="Search name, email or phone" />
        {customers.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-xl bg-white ring-1 ring-line">
            {customers.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/customers/${c.id}`} className="flex items-center gap-3.5 p-4 hover:bg-soft sm:px-5">
                  <Avatar name={c.full_name} className={c.active ? "bg-navy-900 text-white" : "bg-soft text-muted"} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-ink">
                      {c.full_name} {!c.active && <Badge tone="red">Access off</Badge>}
                    </span>
                    <span className="block text-sm break-all text-muted">{c.email}</span>
                  </span>
                  <span className="shrink-0 text-sm text-muted">
                    {c.machines[0].count} {c.machines[0].count === 1 ? "machine" : "machines"}
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted max-sm:hidden" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{q ? `No customer matches "${q}".` : "No customers yet."}</Empty>
        )}
        {customers.length === LIST_MAX && <p className="text-sm text-muted">Showing the first {LIST_MAX}. Search to find the rest.</p>}
      </div>
    </PortalPage>
  );
}
