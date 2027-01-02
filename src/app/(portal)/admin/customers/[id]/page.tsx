import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addSoldMachine, removeSoldMachine, saveCustomer, saveSoldMachine } from "@/app/actions/customers";
import ActionForm from "@/components/portal/ActionForm";
import { CustomerControls } from "@/components/portal/CustomerForms";
import { Field, fieldClass } from "@/components/portal/form";
import PortalPage from "@/components/portal/PortalPage";
import { Area, Badge, Card, Empty, Fold } from "@/components/portal/ui";
import { showDate, today, underWarranty } from "@/lib/portal/dates";
import { allProducts, isId, rows, type Product } from "@/lib/portal/db";
import { can } from "@/lib/portal/roles";
import { requireStaff, type Profile } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Customer" };

type Customer = Profile & { phone: string; address: string };
type Machine = {
  id: string;
  product_id: string;
  serial_no: string;
  sold_on: string;
  warranty_until: string | null;
  notes: string;
  product: { name: string };
};

function MachineFields({ products, machine }: { products: Product[]; machine?: Machine }) {
  const key = machine ? `:${machine.id}` : "";
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor={`product_id${key}`} className="mb-1.5 block text-sm font-medium text-ink">Machine</label>
          <select id={`product_id${key}`} name="product_id" required defaultValue={machine?.product_id ?? ""} className={fieldClass}>
            <option value="" disabled>Choose a machine</option>
            {products.filter((p) => p.active || p.id === machine?.product_id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <Field id={`serial_no${key}`} name="serial_no" label="Serial number" maxLength={80} required defaultValue={machine?.serial_no} />
        <Field id={`sold_on${key}`} name="sold_on" label="Date of sale" type="date" required defaultValue={machine?.sold_on} />
        <Field id={`warranty_until${key}`} name="warranty_until" label="Warranty until (empty = no warranty)" type="date" defaultValue={machine?.warranty_until ?? ""} />
      </div>
      <Area id={`notes${key}`} label="Notes for the team (optional)" max={500} value={machine?.notes} />
    </>
  );
}

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  const profile = await requireStaff("customers.view");
  const manage = can(profile.role, "customers.manage");
  const { id } = await params;
  if (!isId(id)) notFound();
  const db = adminClient();
  const [[customer], machines, products] = await Promise.all([
    rows<Customer[]>(db.from("profiles").select("id, email, full_name, role, active, phone, address").eq("id", id).eq("role", "customer")),
    rows<Machine[]>(
      db
        .from("sold_machines")
        .select("id, product_id, serial_no, sold_on, warranty_until, notes, product:products(name)")
        .eq("customer_id", id)
        .order("sold_on", { ascending: false })
        .order("serial_no"),
    ),
    manage ? allProducts() : [],
  ]);
  if (!customer) notFound();
  const now = today();
  return (
    <PortalPage profile={profile} title={customer.full_name} text={customer.email} back={{ href: "/admin/customers", label: "All customers" }}>
      <div className="grid gap-4">
        <Card title="Details">
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div><dt className="text-muted">Login</dt><dd className="mt-1"><Badge tone={customer.active ? "green" : "red"}>{customer.active ? "Access on" : "Access off"}</Badge></dd></div>
            <div><dt className="text-muted">Phone</dt><dd className="mt-1 text-ink">{customer.phone || "Not added"}</dd></div>
            <div><dt className="text-muted">Address</dt><dd className="mt-1 whitespace-pre-line text-ink">{customer.address || "Not added"}</dd></div>
          </dl>
          {manage && <div className="mt-5 border-t border-line pt-5"><CustomerControls id={customer.id} active={customer.active} /></div>}
        </Card>
        {manage && (
          <Fold title="Edit details">
            <ActionForm action={saveCustomer.bind(null, customer.id)} button="Save details">
              <div className="grid gap-4 md:grid-cols-2">
                <Field id="name" label="Customer or company name" maxLength={120} required defaultValue={customer.full_name} />
                <Field id="phone" label="Phone" type="tel" maxLength={40} defaultValue={customer.phone} />
              </div>
              <Area id="address" label="Address" max={500} value={customer.address} />
            </ActionForm>
          </Fold>
        )}

        <h2 className="mt-4 text-3xl leading-none text-ink">Machines bought ({machines.length})</h2>
        {manage && (
          <Fold title="Add a machine">
            {products.some((p) => p.active) ? (
              <ActionForm action={addSoldMachine.bind(null, customer.id)} button="Add machine" clear>
                <MachineFields products={products} />
              </ActionForm>
            ) : (
              <p className="text-muted">
                There are no machine models yet.{" "}
                {can(profile.role, "inventory.manage") ? (
                  <Link href="/admin/machines" className="font-medium text-brand hover:underline">Add one in Machines</Link>
                ) : (
                  "Ask an Inventory team member to add them."
                )}
              </p>
            )}
          </Fold>
        )}
        {machines.length === 0 && <Empty>No machines added for this customer.</Empty>}
        {machines.map((m) => (
          <Card key={m.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold break-words text-ink">{m.product.name}</h3>
                <p className="mt-0.5 text-sm break-all text-muted">Serial number {m.serial_no}</p>
              </div>
              {m.warranty_until === null ? (
                <Badge tone="grey">No warranty</Badge>
              ) : underWarranty(m.warranty_until, now) ? (
                <Badge tone="green">Under warranty</Badge>
              ) : (
                <Badge tone="red">Warranty ended</Badge>
              )}
            </div>
            <p className="mt-3 text-sm text-ink">
              Sold on {showDate(m.sold_on)}
              {m.warranty_until && `. Warranty until ${showDate(m.warranty_until)}`}
            </p>
            {m.notes && <p className="mt-2 text-sm whitespace-pre-line text-muted">{m.notes}</p>}
            {manage && (
              <details className="mt-4 border-t border-line pt-4">
                <summary className="cursor-pointer text-sm font-medium text-brand">Edit or remove</summary>
                <div className="mt-4 grid gap-6">
                  <ActionForm action={saveSoldMachine.bind(null, m.id)} button="Save machine">
                    <MachineFields products={products} machine={m} />
                  </ActionForm>
                  <ActionForm
                    action={removeSoldMachine.bind(null, m.id)}
                    button="Remove this machine"
                    small
                    confirm={`Remove ${m.product.name} (${m.serial_no}) from ${customer.full_name}? This can't be undone.`}
                  />
                </div>
              </details>
            )}
          </Card>
        ))}
      </div>
    </PortalPage>
  );
}
