import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Boxes, ClipboardList, Forklift, PackageX, Plus, Users, type LucideIcon } from "lucide-react";
import PortalPage from "@/components/portal/PortalPage";
import { RequestBadge, StockBadge } from "@/components/portal/ui";
import { addDays, showDate, today } from "@/lib/portal/dates";
import { rows, type Part, type RequestStatus } from "@/lib/portal/db";
import { can, roleLabels } from "@/lib/portal/roles";
import { requireStaff } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Admin" };

const LIST = 5;
const WARRANTY_DAYS = 60;

type Warranty = { id: string; serial_no: string; warranty_until: string; customer: { id: string; full_name: string }; product: { name: string } };
type Request = { id: string; quantity: number; status: RequestStatus; created_at: string; customer: { full_name: string }; part: { name: string } };

async function count(query: PromiseLike<{ count: number | null; error: { message: string } | null }>): Promise<number> {
  const { count, error } = await query;
  if (error) throw new Error(`Database: ${error.message}`);
  return count ?? 0;
}

function Stat({ href, label, value, icon: Icon, alert = false }: { href: string; label: string; value: number; icon: LucideIcon; alert?: boolean }) {
  return (
    <Link href={href} className="flex flex-col justify-between gap-5 rounded-xl bg-white p-4 max-sm:last:odd:col-span-2 ring-1 ring-line transition-shadow hover:shadow-lg hover:shadow-ink/5 sm:p-5">
      <span className={`grid size-10 place-items-center rounded-lg ${alert && value > 0 ? "bg-signal text-ink" : "bg-soft text-ink"}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block font-display text-5xl leading-none font-bold text-ink tabular-nums">{value}</span>
        <span className="mt-1.5 block text-sm text-muted">{label}</span>
      </span>
    </Link>
  );
}

function Panel({ title, href, empty, children }: { title: string; href: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl bg-white ring-1 ring-line xl:last:odd:col-span-2">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <h2 className="text-2xl leading-none text-ink">{title}</h2>
        <Link href={href} className="shrink-0 text-sm font-medium text-brand hover:underline">See all</Link>
      </div>
      {children.length ? <ul className="divide-y divide-line">{children}</ul> : <p className="px-5 py-8 text-sm text-muted">{empty}</p>}
    </section>
  );
}

function Row({ href, title, text, children }: { href: string; title: string; text: string; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm hover:bg-soft">
        <span className="min-w-0">
          <span className="block truncate font-medium text-ink">{title}</span>
          <span className="block truncate text-muted">{text}</span>
        </span>
        <span className="flex shrink-0 items-center gap-3 text-ink">{children}</span>
      </Link>
    </li>
  );
}

export default async function AdminPage() {
  const profile = await requireStaff();
  const { role } = profile;
  const customers = can(role, "customers.view");
  const inventory = can(role, "inventory.view");
  const db = adminClient();
  const now = today();
  const total = (table: string) => db.from(table).select("*", { count: "exact", head: true });

  const [people, sold, parts, low, open, restock, ending, requests] = await Promise.all([
    customers ? count(total("profiles").eq("role", "customer")) : 0,
    customers ? count(total("sold_machines")) : 0,
    inventory ? count(total("parts").eq("active", true)) : 0,
    inventory ? count(total("parts").eq("active", true).in("stock_status", ["low", "out"])) : 0,
    count(total("part_requests").in("status", ["new", "in_progress"])),
    inventory
      ? rows<Part[]>(
          db.from("parts").select("id, part_no, name, stock, stock_status").eq("active", true).in("stock_status", ["low", "out"]).order("stock").order("name").limit(LIST),
        )
      : [],
    customers
      ? rows<Warranty[]>(
          db
            .from("sold_machines")
            .select("id, serial_no, warranty_until, customer:profiles(id, full_name), product:products(name)")
            .gte("warranty_until", now)
            .lte("warranty_until", addDays(now, WARRANTY_DAYS))
            .order("warranty_until")
            .limit(LIST),
        )
      : [],
    rows<Request[]>(
      db
        .from("part_requests")
        .select("id, quantity, status, created_at, customer:profiles(full_name), part:parts(name)")
        .in("status", ["new", "in_progress"])
        .order("created_at")
        .limit(LIST),
    ),
  ]);

  const action = "btn !px-4 !py-2.5 !text-sm";
  return (
    <PortalPage
      photo
      profile={profile}
      title={`Welcome, ${profile.full_name}`}
      text={`${roleLabels[role]} · ${showDate(now)}`}
      actions={
        <>
          {can(role, "customers.manage") && <Link href="/admin/customers?add=1" className={`${action} bg-signal text-ink hover:bg-signal-600`}><Plus className="size-4" aria-hidden /> Add customer</Link>}
          {can(role, "inventory.manage") && <Link href="/admin/inventory?add=1" className={`${action} bg-white/15 text-white hover:bg-white/25`}><Plus className="size-4" aria-hidden /> Add spare part</Link>}
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] sm:gap-4">
          {customers && <Stat href="/admin/customers" label="Customers" value={people} icon={Users} />}
          {customers && <Stat href="/admin/customers" label="Machines sold" value={sold} icon={Forklift} />}
          {inventory && <Stat href="/admin/inventory" label="Spare parts" value={parts} icon={Boxes} />}
          {inventory && <Stat href="/admin/inventory?show=restock" label="Need restocking" value={low} icon={PackageX} alert />}
          <Stat href="/admin/requests" label="Open requests" value={open} icon={ClipboardList} alert />
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title="Part requests" href="/admin/requests" empty="No open requests.">
            {requests.map((r) => (
              <Row key={r.id} href="/admin/requests" title={`${r.part.name} × ${r.quantity}`} text={`${r.customer.full_name} · ${showDate(r.created_at)}`}>
                <RequestBadge status={r.status} />
              </Row>
            ))}
          </Panel>
          {inventory && (
            <Panel title="Need restocking" href="/admin/inventory?show=restock" empty="Every spare part has enough stock.">
              {restock.map((p) => (
                <Row key={p.id} href={`/admin/inventory/${p.id}`} title={p.name} text={p.part_no}>
                  <StockBadge status={p.stock_status} />
                  <span className="min-w-6 text-right font-semibold tabular-nums">{p.stock}</span>
                </Row>
              ))}
            </Panel>
          )}
          {customers && (
            <Panel title="Warranty ending soon" href="/admin/customers" empty={`No warranty ends in the next ${WARRANTY_DAYS} days.`}>
              {ending.map((m) => (
                <Row key={m.id} href={`/admin/customers/${m.customer.id}`} title={m.customer.full_name} text={`${m.product.name} (${m.serial_no})`}>
                  {showDate(m.warranty_until)}
                </Row>
              ))}
            </Panel>
          )}
        </div>
      </div>
    </PortalPage>
  );
}
