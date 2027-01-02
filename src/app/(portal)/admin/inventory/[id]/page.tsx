import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { changeStock, savePart, savePartMachines } from "@/app/actions/inventory";
import ActionForm from "@/components/portal/ActionForm";
import { Field, fieldClass } from "@/components/portal/form";
import PortalPage from "@/components/portal/PortalPage";
import { Badge, Card, Fold, StockBadge } from "@/components/portal/ui";
import { showDate } from "@/lib/portal/dates";
import { allProducts, isId, rows, type Part } from "@/lib/portal/db";
import { can } from "@/lib/portal/roles";
import { requireStaff } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Spare part" };

const HISTORY = 50;
const reasons = { opening: "Opening stock", received: "Received", used: "Used or sold", correction: "Correction" };
type Move = {
  id: number;
  change: number;
  stock_after: number;
  reason: keyof typeof reasons;
  note: string;
  created_at: string;
  person: { full_name: string } | null;
};

export default async function PartPage({ params }: PageProps<"/admin/inventory/[id]">) {
  const profile = await requireStaff("inventory.view");
  const manage = can(profile.role, "inventory.manage");
  const { id } = await params;
  if (!isId(id)) notFound();
  const db = adminClient();
  const [[part], products, moves] = await Promise.all([
    rows<(Part & { fits: { product_id: string }[] })[]>(
      db.from("parts").select("id, part_no, name, stock, low_at, stock_status, active, fits:product_parts(product_id)").eq("id", id),
    ),
    allProducts(),
    rows<Move[]>(
      db
        .from("stock_moves")
        .select("id, change, stock_after, reason, note, created_at, person:profiles(full_name)")
        .eq("part_id", id)
        .order("id", { ascending: false })
        .limit(HISTORY),
    ),
  ]);
  if (!part) notFound();
  const fits = new Set(part.fits.map((f) => f.product_id));
  return (
    <PortalPage profile={profile} title={part.name} text={`Part number ${part.part_no}`} back={{ href: "/admin/inventory", label: "All spare parts" }}>
      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
        <Card title="Stock">
          <div className="flex flex-wrap items-center gap-4">
            <p className="font-display text-6xl leading-none font-bold text-ink tabular-nums">{part.stock}</p>
            <div className="grid justify-items-start gap-1.5">
              <StockBadge status={part.stock_status} />
              <p className="text-sm text-muted">Low stock at {part.low_at}</p>
            </div>
            {!part.active && <Badge tone="grey">Hidden from customers</Badge>}
          </div>
          {manage && (
            <ActionForm action={changeStock.bind(null, part.id)} button="Update stock" clear className="mt-6 grid gap-4 border-t border-line pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reason" className="mb-1.5 block text-sm font-medium text-ink">What happened?</label>
                  <select id="reason" name="reason" required defaultValue="" className={fieldClass}>
                    <option value="" disabled>Choose</option>
                    <option value="received">Received (adds stock)</option>
                    <option value="used">Used or sold (removes stock)</option>
                    <option value="correct-up">Correction: add</option>
                    <option value="correct-down">Correction: remove</option>
                  </select>
                </div>
                <Field id="quantity" label="Quantity" type="number" min={1} max={9999999} step={1} required />
              </div>
              <Field id="note" label="Note (optional), e.g. bill number" maxLength={200} />
            </ActionForm>
          )}
        </Card>

        <Card title="Fits these machines">
          {manage && products.length > 0 ? (
            // key: show the saved choice again after someone else changed it
            <ActionForm key={[...fits].sort().join()} action={savePartMachines.bind(null, part.id)} button="Save machines">
              <fieldset className="max-h-80 overflow-y-auto rounded-md border border-line">
                <legend className="sr-only">Machines this part fits</legend>
                {products.map((p) => (
                  <label key={p.id} className="flex cursor-pointer items-center gap-3 border-b border-line px-3.5 py-3 text-sm text-ink last:border-0 hover:bg-soft">
                    <input type="checkbox" name="product" value={p.id} defaultChecked={fits.has(p.id)} className="size-4 shrink-0 accent-ink" />
                    <span>{p.name} {!p.active && <span className="text-muted">(not sold anymore)</span>}</span>
                  </label>
                ))}
              </fieldset>
            </ActionForm>
          ) : products.length === 0 ? (
            <p className="text-muted">
              There are no machine models yet. {manage && <Link href="/admin/machines" className="font-medium text-brand hover:underline">Add one in Machines</Link>}
            </p>
          ) : (
            <ul className="grid gap-2 text-ink">
              {products.filter((p) => fits.has(p.id)).map((p) => <li key={p.id}>{p.name}</li>)}
              {fits.size === 0 && <li className="text-muted">No machines chosen yet.</li>}
            </ul>
          )}
        </Card>

        {manage && (
          <div className="xl:col-span-2">
            <Fold title="Edit part">
              <ActionForm action={savePart.bind(null, part.id)} button="Save part">
                <div className="grid gap-4 md:grid-cols-3">
                  <Field id="part_no" label="Part number" maxLength={80} required defaultValue={part.part_no} />
                  <Field id="name" label="Part name" maxLength={160} required defaultValue={part.name} />
                  <Field id="low_at" label="Show as low stock at" type="number" min={0} max={9999999} step={1} required defaultValue={part.low_at} />
                </div>
                <label className="flex items-center gap-2.5 text-sm text-ink">
                  <input type="checkbox" name="active" defaultChecked={part.active} className="size-4 accent-ink" /> Show this part to customers
                </label>
              </ActionForm>
            </Fold>
          </div>
        )}

        <Card title="Stock history" className="xl:col-span-2">
          {moves.length ? (
            <ul className="divide-y divide-line">
              {moves.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{reasons[m.reason]}</p>
                    {m.note && <p className="break-words text-ink">{m.note}</p>}
                    <p className="text-muted">{showDate(m.created_at)} · {m.person?.full_name ?? "Deleted account"}</p>
                  </div>
                  <p className="shrink-0 text-right tabular-nums">
                    <span className={`block font-semibold ${m.change > 0 ? "text-green-800" : "text-red-700"}`}>{m.change > 0 ? `+${m.change}` : m.change}</span>
                    <span className="text-muted">{m.stock_after} left</span>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No changes yet.</p>
          )}
          {moves.length === HISTORY && <p className="mt-4 text-sm text-muted">Showing the last {HISTORY} changes.</p>}
        </Card>
      </div>
    </PortalPage>
  );
}
