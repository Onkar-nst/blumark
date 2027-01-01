import type { LucideIcon } from "lucide-react";

export default function ComingSoon({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="grid justify-items-center rounded-xl bg-white px-6 py-16 text-center ring-1 ring-line sm:py-24">
      <span className="grid size-14 place-items-center rounded-lg bg-signal text-ink"><Icon className="size-7" aria-hidden /></span>
      <h2 className="mt-5 text-3xl leading-none text-ink">{title}</h2>
      <p className="mt-3 max-w-sm text-muted">{text}</p>
    </div>
  );
}
