import type { Metadata } from "next";
import PortalPage from "@/components/portal/PortalPage";
import { Empty, RequestBadge } from "@/components/portal/ui";
import { showDate } from "@/lib/portal/dates";
import { LIST_MAX, rows, type RequestStatus } from "@/lib/portal/db";
import { requireCustomer } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "My requests" };

type Row = {
  id: string;
  quantity: number;
  note: string;
  status: RequestStatus;
  created_at: string;
  part: { name: string; part_no: string };
  machine: { serial_no: string; product: { name: string } } | null;
};

export default async function MyRequestsPage() {
  const profile = await requireCustomer();
  const requests = await rows<Row[]>(
    adminClient()
      .from("part_requests")
      .select("id, quantity, note, status, created_at, part:parts(name, part_no), machine:sold_machines(serial_no, product:products(name))")
      .eq("customer_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(LIST_MAX),
  );
  return (
    <PortalPage profile={profile} title="My requests" text="Spare parts you asked for. To request a part, open one of your machines.">
      {requests.length ? (
        <ul className="divide-y divide-line rounded-xl bg-white ring-1 ring-line">
          {requests.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-4 p-4 sm:p-5">
              <div className="min-w-0 text-sm">
                <p className="text-base font-medium break-words text-ink">{r.part.name} <span className="text-muted">× {r.quantity}</span></p>
                <p className="break-words text-muted">Part number {r.part.part_no}</p>
                {r.machine && <p className="break-words text-muted">For {r.machine.product.name} ({r.machine.serial_no})</p>}
                {r.note && <p className="mt-1 break-words text-ink">{r.note}</p>}
                <p className="mt-1 text-muted">{showDate(r.created_at)}</p>
              </div>
              <RequestBadge status={r.status} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty>You have not requested any parts yet.</Empty>
      )}
    </PortalPage>
  );
}
