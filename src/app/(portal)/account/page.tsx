import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Forklift } from "lucide-react";
import ComingSoon from "@/components/portal/ComingSoon";
import PortalPage from "@/components/portal/PortalPage";
import { saleText, WarrantyBadge } from "@/components/portal/ui";
import { today } from "@/lib/portal/dates";
import { rows } from "@/lib/portal/db";
import { requireCustomer } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "My machines" };

type Machine = { id: string; serial_no: string; sold_on: string; warranty_until: string | null; product: { name: string; category: string } };

export default async function AccountPage() {
  const profile = await requireCustomer();
  const machines = await rows<Machine[]>(
    adminClient()
      .from("sold_machines")
      .select("id, serial_no, sold_on, warranty_until, product:products(name, category)")
      .eq("customer_id", profile.id)
      .order("sold_on", { ascending: false })
      .order("serial_no"),
  );
  const now = today();
  return (
    <PortalPage photo profile={profile} title={`Welcome, ${profile.full_name}`} text="Your machines, their warranty and spare parts.">
      {machines.length ? (
        <>
          <h2 className="text-3xl leading-none text-ink">My machines ({machines.length})</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {machines.map((m) => (
              <li key={m.id}>
                <Link href={`/account/machines/${m.id}`} className="group flex h-full flex-col rounded-xl bg-white p-5 ring-1 ring-line transition-shadow hover:shadow-lg hover:shadow-ink/5 sm:p-6">
                  <span className="flex items-start justify-between gap-3">
                    <span className="grid size-12 place-items-center rounded-lg bg-signal text-ink"><Forklift className="size-6" aria-hidden /></span>
                    <WarrantyBadge until={m.warranty_until} now={now} />
                  </span>
                  <span className="mt-5 text-lg leading-snug font-semibold break-words text-ink">{m.product.name}</span>
                  <span className="mt-1 text-sm break-all text-muted">Serial number {m.serial_no}</span>
                  <span className="mt-3 mb-5 text-sm text-ink">{saleText(m.sold_on, m.warranty_until, "Bought")}</span>
                  <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-ink">
                    See spare parts <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ComingSoon icon={Forklift} title="No machines yet" text="Blumark has not added your machines yet. They will appear here." />
      )}
      <p className="mt-6 text-sm text-muted">
        Something missing or wrong? <Link href="/contact" className="font-medium text-brand hover:underline">Contact Blumark</Link>
      </p>
    </PortalPage>
  );
}
