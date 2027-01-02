import type { ReactNode } from "react";
import Form from "next/form";
import { showDate, underWarranty } from "@/lib/portal/dates";
import { requestStatus, type RequestStatus, type StockStatus } from "@/lib/portal/db";
import { fieldClass } from "./form";

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl bg-white p-5 ring-1 ring-line sm:p-6 ${className}`}>
      {title && <h2 className="mb-5 text-2xl leading-none text-ink">{title}</h2>}
      {children}
    </section>
  );
}

/** A card that opens when tapped, so long pages start with the list. */
export function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-xl bg-white ring-1 ring-line">
      <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-display text-2xl leading-none font-bold text-ink uppercase sm:px-6 [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-3xl leading-none transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="border-t border-line p-5 sm:p-6">{children}</div>
    </details>
  );
}

const tones = {
  green: "bg-green-50 text-green-800",
  amber: "bg-amber-100 text-amber-900",
  red: "bg-red-50 text-red-700",
  blue: "bg-blue-50 text-blue-800",
  grey: "bg-soft text-muted",
};
export function Badge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}

export function StockBadge({ status }: { status: StockStatus }) {
  if (status === "in") return <Badge tone="green">In stock</Badge>;
  return status === "low" ? <Badge tone="amber">Low stock</Badge> : <Badge tone="red">Out of stock</Badge>;
}

export function WarrantyBadge({ until, now }: { until: string | null; now: string }) {
  if (until === null) return <Badge tone="grey">No warranty</Badge>;
  return underWarranty(until, now) ? <Badge tone="green">Under warranty</Badge> : <Badge tone="red">Warranty ended</Badge>;
}

/** "Sold on 3 Dec 2026. Warranty until 29 Oct 2027" */
export const saleText = (soldOn: string, until: string | null, verb = "Sold") =>
  `${verb} on ${showDate(soldOn)}${until ? `. Warranty until ${showDate(until)}` : ""}`;

const statusTones = { new: "amber", in_progress: "blue", done: "green", cancelled: "grey" } as const;
export const RequestBadge = ({ status }: { status: RequestStatus }) => <Badge tone={statusTones[status]}>{requestStatus[status]}</Badge>;

export function Search({ path, q, label, children }: { path: string; q: string; label: string; children?: ReactNode }) {
  return (
    <Form action={path} role="search" className="flex flex-wrap gap-2">
      <input key={q} type="search" name="q" defaultValue={q} aria-label={label} placeholder={label} className={`${fieldClass} !w-auto min-w-0 grow basis-48`} />
      {children}
      <button className="btn-dark !px-5 !py-2.5">Search</button>
    </Form>
  );
}

export function Area({ id, label, value, max }: { id: string; label: string; value?: string; max: number }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <textarea id={id} name={id.split(":", 1)[0]} rows={2} maxLength={max} defaultValue={value} className={fieldClass} />
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl bg-white px-6 py-12 text-center text-muted ring-1 ring-line">{children}</p>
);
