import type { Metadata } from "next";
import Link from "next/link";
import { addPart } from "@/app/actions/inventory";
import ActionForm from "@/components/portal/ActionForm";
import { Field, fieldClass } from "@/components/portal/form";
import PortalPage from "@/components/portal/PortalPage";
import { Badge, Empty, Fold, Search, StockBadge } from "@/components/portal/ui";
import { LIST_MAX, rows, search, type Part } from "@/lib/portal/db";
import { can } from "@/lib/portal/roles";
import { requireStaff } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Inventory" };

const filters = { all: "All stock", restock: "Needs restocking", low: "Low stock", out: "Out of stock", in: "In stock" };

export default async function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  const profile = await requireStaff("inventory.view");
  const params = await searchParams;
  const q = String(params.q ?? "").trim();
  const show = String(params.show ?? "all");
  let query = adminClient().from("parts").select("id, part_no, name, stock, low_at, stock_status, active");
  if (q) query = query.or(search(q, ["name", "part_no"]));
  if (show === "low" || show === "out" || show === "in") query = query.eq("stock_status", show);
  if (show === "restock") query = query.in("stock_status", ["low", "out"]).eq("active", true);
  const parts = await rows<Part[]>(query.order("name").order("part_no").limit(LIST_MAX));
  return (
    <PortalPage profile={profile} title="Inventory" text="Spare parts, their stock and the machines they fit.">
      <div className="grid gap-4">
        {can(profile.role, "inventory.manage") && (
          <Fold title="Add a spare part" open={params.add === "1"}>
            <ActionForm action={addPart} button="Add spare part">
              <div className="grid gap-4 md:grid-cols-2">
                <Field id="part_no" label="Part number" maxLength={80} required />
                <Field id="name" label="Part name" maxLength={160} required />
                <Field id="stock" label="Quantity in stock now" type="number" min={0} max={9999999} step={1} required defaultValue={0} />
                <Field id="low_at" label="Show as low stock at" type="number" min={0} max={9999999} step={1} required defaultValue={2} />
              </div>
            </ActionForm>
          </Fold>
        )}
        <Search path="/admin/inventory" q={q} label="Search part name or number">
          <select key={show} name="show" defaultValue={show} aria-label="Stock" className={`${fieldClass} !w-auto max-sm:order-last`}>
            {Object.entries(filters).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Search>
        {parts.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-xl bg-white ring-1 ring-line">
            {parts.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/inventory/${p.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-soft sm:px-5">
                  <span className="min-w-0">
                    <span className="block font-medium break-words text-ink">{p.name}</span>
                    <span className="block text-sm break-all text-muted">{p.part_no}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                    {!p.active && <Badge tone="grey">Hidden</Badge>}
                    <StockBadge status={p.stock_status} />
                    <span className="min-w-12 text-right text-lg font-semibold text-ink tabular-nums">{p.stock}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{q || show !== "all" ? "No spare part matches this search." : "No spare parts yet."}</Empty>
        )}
        {parts.length === LIST_MAX && <p className="text-sm text-muted">Showing the first {LIST_MAX}. Search to find the rest.</p>}
      </div>
    </PortalPage>
  );
}
