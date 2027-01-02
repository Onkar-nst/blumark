import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requestPart } from "@/app/actions/requests";
import ActionForm from "@/components/portal/ActionForm";
import { Field } from "@/components/portal/form";
import PortalPage from "@/components/portal/PortalPage";
import { Card, Empty, RequestBadge, saleText, StockBadge, WarrantyBadge } from "@/components/portal/ui";
import { today } from "@/lib/portal/dates";
import { isId, rows, type RequestStatus, type StockStatus } from "@/lib/portal/db";
import { requireCustomer } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "My machine" };

// Customers see only whether a part is available, never the quantity in stock.
type PartRow = { id: string; part_no: string; name: string; stock_status: StockStatus; active: boolean };
type Machine = {
  id: string;
  serial_no: string;
  sold_on: string;
  warranty_until: string | null;
  product: { name: string; product_parts: { part: PartRow }[] };
};

export default async function MachinePage({ params }: PageProps<"/account/machines/[id]">) {
  const profile = await requireCustomer();
  const { id } = await params;
  if (!isId(id)) notFound();
  const db = adminClient();
  const [[machine], open] = await Promise.all([
    rows<Machine[]>(
      db
        .from("sold_machines")
        .select("id, serial_no, sold_on, warranty_until, product:products(name, product_parts(part:parts(id, part_no, name, stock_status, active)))")
        .eq("id", id)
        .eq("customer_id", profile.id),
    ),
    rows<{ part_id: string; status: RequestStatus }[]>(
      db.from("part_requests").select("part_id, status").eq("sold_machine_id", id).eq("customer_id", profile.id).in("status", ["new", "in_progress"]),
    ),
  ]);
  if (!machine) notFound();
  const parts = machine.product.product_parts.map((p) => p.part).filter((p) => p.active).sort((a, b) => a.name.localeCompare(b.name));
  const requested = new Map(open.map((r) => [r.part_id, r.status]));
  return (
    <PortalPage profile={profile} title={machine.product.name} text={`Serial number ${machine.serial_no}`} back={{ href: "/account", label: "My machines" }}>
      <div className="grid gap-4">
        <Card title="Warranty">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <WarrantyBadge until={machine.warranty_until} now={today()} />
            <p className="text-sm text-ink">{saleText(machine.sold_on, machine.warranty_until, "Bought")}</p>
          </div>
        </Card>
        <h2 className="mt-4 text-3xl leading-none text-ink">Spare parts ({parts.length})</h2>
        {parts.length === 0 && <Empty>No spare parts are listed for this machine yet.</Empty>}
        {parts.map((p) => {
          const status = requested.get(p.id);
          return (
            <Card key={p.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold break-words text-ink">{p.name}</h3>
                  <p className="mt-0.5 text-sm break-all text-muted">Part number {p.part_no}</p>
                </div>
                <StockBadge status={p.stock_status} />
              </div>
              {status ? (
                <p className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm text-ink">
                  You requested this part. <RequestBadge status={status} />
                  <Link href="/account/requests" className="font-medium text-brand hover:underline">See my requests</Link>
                </p>
              ) : (
                <details className="mt-4 border-t border-line pt-4">
                  <summary className="cursor-pointer text-sm font-medium text-brand">Request this part</summary>
                  <ActionForm action={requestPart.bind(null, machine.id, p.id)} button="Send request" className="mt-4 grid gap-4">
                    <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
                      <Field id={`quantity:${p.id}`} name="quantity" label="Quantity" type="number" min={1} max={999} step={1} required defaultValue={1} />
                      <Field id={`note:${p.id}`} name="note" label="Note (optional)" maxLength={500} />
                    </div>
                  </ActionForm>
                </details>
              )}
            </Card>
          );
        })}
      </div>
    </PortalPage>
  );
}
