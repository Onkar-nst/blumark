import type { Metadata } from "next";
import Link from "next/link";
import { saveProduct } from "@/app/actions/inventory";
import ActionForm from "@/components/portal/ActionForm";
import { Field } from "@/components/portal/form";
import PortalPage from "@/components/portal/PortalPage";
import { Badge, Card, Empty, Fold } from "@/components/portal/ui";
import { rows, type Product } from "@/lib/portal/db";
import { can } from "@/lib/portal/roles";
import { requireStaff } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Machines" };

type Row = Product & { parts: { id: string; part_no: string; name: string }[]; sold: [{ count: number }] };

export default async function MachinesPage() {
  const profile = await requireStaff("inventory.view");
  const manage = can(profile.role, "inventory.manage");
  const products = await rows<Row[]>(
    adminClient().from("products").select("id, name, category, active, parts(id, part_no, name), sold:sold_machines(count)").order("category").order("name"),
  );
  return (
    <PortalPage profile={profile} title="Machines" text="The machine models you sell, and the spare parts that fit them. This list is separate from the public website.">
      <div className="grid gap-4">
        {manage && (
          <Fold title="Add a machine model">
            <ActionForm action={saveProduct.bind(null, null)} button="Add machine model" clear>
              <div className="grid gap-4 md:grid-cols-2">
                <Field id="name" label="Name or model" maxLength={160} required />
                <Field id="category" label="Type (optional), e.g. Forklift" maxLength={80} />
              </div>
            </ActionForm>
          </Fold>
        )}
        {products.length === 0 && <Empty>No machine models yet.</Empty>}
        {products.map((p) => (
          <Card key={p.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-2xl leading-none break-words text-ink">{p.name}</h2>
                <p className="mt-2 text-sm text-muted">{[p.category, `${p.sold[0].count} sold`].filter(Boolean).join(" · ")}</p>
              </div>
              {!p.active && <Badge tone="grey">Not sold anymore</Badge>}
            </div>
            <h3 className="mt-4 text-sm font-medium text-ink">Spare parts ({p.parts.length})</h3>
            {p.parts.length ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {p.parts.map((x) => (
                  <li key={x.id}>
                    <Link href={`/admin/inventory/${x.id}`} className="inline-block rounded-md bg-soft px-2.5 py-1.5 text-sm text-ink hover:bg-line">
                      {x.name} <span className="text-muted">{x.part_no}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-muted">None yet. Open a part in Inventory to choose its machines.</p>
            )}
            {manage && (
              <details className="mt-4 border-t border-line pt-4">
                <summary className="cursor-pointer text-sm font-medium text-brand">Edit</summary>
                <ActionForm action={saveProduct.bind(null, p.id)} button="Save" className="mt-4 grid gap-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field id={`name:${p.id}`} name="name" label="Name or model" maxLength={160} required defaultValue={p.name} />
                    <Field id={`category:${p.id}`} name="category" label="Type" maxLength={80} defaultValue={p.category} />
                  </div>
                  <label className="flex items-center gap-2.5 text-sm text-ink">
                    <input type="checkbox" name="active" defaultChecked={p.active} className="size-4 accent-ink" /> Still sold (can be chosen for new sales)
                  </label>
                </ActionForm>
              </details>
            )}
          </Card>
        ))}
      </div>
    </PortalPage>
  );
}
