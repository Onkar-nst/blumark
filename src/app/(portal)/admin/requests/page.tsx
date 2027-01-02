import type { Metadata } from "next";
import Link from "next/link";
import { updateRequest } from "@/app/actions/requests";
import ActionForm from "@/components/portal/ActionForm";
import PortalPage from "@/components/portal/PortalPage";
import { Card, Empty, RequestBadge, StockBadge } from "@/components/portal/ui";
import { showDate } from "@/lib/portal/dates";
import { LIST_MAX, requestStatus, rows, type RequestStatus, type StockStatus } from "@/lib/portal/db";
import { can } from "@/lib/portal/roles";
import { requireStaff } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Requests" };

type Row = {
  id: string;
  quantity: number;
  note: string;
  status: RequestStatus;
  created_at: string;
  customer: { id: string; full_name: string; email: string; phone: string };
  part: { id: string; name: string; part_no: string; stock: number; stock_status: StockStatus };
  machine: { serial_no: string; product: { name: string } } | null;
};

export default async function RequestsPage({ searchParams }: PageProps<"/admin/requests">) {
  const profile = await requireStaff("requests.view");
  const closed = (await searchParams).show === "closed";
  const requests = await rows<Row[]>(
    adminClient()
      .from("part_requests")
      .select(
        "id, quantity, note, status, created_at, customer:profiles(id, full_name, email, phone), part:parts(id, name, part_no, stock, stock_status), machine:sold_machines(serial_no, product:products(name))",
      )
      .in("status", closed ? ["done", "cancelled"] : ["new", "in_progress"])
      .order("created_at", { ascending: !closed }) // open: longest waiting first
      .limit(LIST_MAX),
  );
  const tab = (active: boolean) => `rounded-md px-4 py-2 text-sm font-medium ${active ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-line hover:bg-soft"}`;
  const link = "font-medium text-brand hover:underline";
  return (
    <PortalPage profile={profile} title="Requests" text="Spare parts customers asked for. Completing a request does not change the stock: update it on the part's page.">
      <nav aria-label="Requests" className="mb-4 flex gap-2">
        <Link href="/admin/requests" aria-current={closed ? undefined : "page"} className={tab(!closed)}>Open</Link>
        <Link href="/admin/requests?show=closed" aria-current={closed ? "page" : undefined} className={tab(closed)}>Closed</Link>
      </nav>
      <div className="grid gap-4">
        {requests.length === 0 && <Empty>{closed ? "No closed requests yet." : "No open requests."}</Empty>}
        {requests.map((r) => (
          <Card key={r.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-sans text-lg font-semibold tracking-tight break-words text-ink normal-case">{r.part.name} <span className="text-muted">× {r.quantity}</span></h2>
                <p className="mt-0.5 text-sm break-all text-muted">Part number {r.part.part_no}</p>
              </div>
              <RequestBadge status={r.status} />
            </div>
            <dl className="mt-4 grid gap-4 text-sm text-ink sm:grid-cols-3">
              <div className="min-w-0">
                <dt className="text-muted">Customer</dt>
                <dd className="mt-1 break-words">
                  {can(profile.role, "customers.view") ? <Link href={`/admin/customers/${r.customer.id}`} className={link}>{r.customer.full_name}</Link> : r.customer.full_name}
                  <span className="block break-all">{r.customer.email}</span>
                  {r.customer.phone}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">Machine</dt>
                <dd className="mt-1 break-words">{r.machine ? `${r.machine.product.name} (${r.machine.serial_no})` : "Machine was removed"}</dd>
              </div>
              <div>
                <dt className="text-muted">In stock</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  {r.part.stock} <StockBadge status={r.part.stock_status} />
                  {can(profile.role, "inventory.view") && <Link href={`/admin/inventory/${r.part.id}`} className={link}>Open part</Link>}
                </dd>
              </div>
            </dl>
            {r.note && <p className="mt-4 rounded-md bg-soft px-3 py-2 text-sm break-words whitespace-pre-line text-ink">{r.note}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-sm text-muted">Asked on {showDate(r.created_at)}</p>
              {can(profile.role, "requests.manage") && (
                <ActionForm action={updateRequest.bind(null, r.id)} button="Save status" small className="flex flex-wrap items-center gap-2">
                  <select key={r.status} name="status" defaultValue={r.status} aria-label={`Status of ${r.part.name} for ${r.customer.full_name}`} className="rounded-md border border-line bg-white px-3 py-2 text-base sm:text-sm">
                    {Object.entries(requestStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </ActionForm>
              )}
            </div>
          </Card>
        ))}
      </div>
    </PortalPage>
  );
}
