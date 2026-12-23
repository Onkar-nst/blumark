import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Phone, Wrench } from "lucide-react";
import { site, whatsappLink } from "@/data/site";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";

export default function CtaBand({
  title = "Ready to elevate your operations?",
  text = "Get in touch with us for a customized quote tailored to your requirements.",
  children,
}: {
  eyebrow?: string;
  title?: string;
  text?: string;
  /** Replaces the dark quote card on the left (e.g. a product enquiry form). */
  children?: ReactNode;
}) {
  return (
    <section className="container-x py-8 sm:py-12">
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {/* Quote */}
        {children ?? (
        <div className="relative overflow-hidden rounded-lg bg-ink text-white">
          <div className="hazard h-2" aria-hidden />
          <div className="px-6 py-10 sm:px-10 sm:py-12">
            <p className="eyebrow !text-white/60">Get a quote</p>
            <h2 className="mt-4 text-5xl leading-[0.92] sm:text-6xl">{title}</h2>
            <p className="mt-4 max-w-lg text-lg text-white/65">{text}</p>
            {/* Mobile: full-width quote button, then Call + WhatsApp side by side. sm+: one row. */}
            <div className="mt-8 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
              <Link href="/contact" className="btn-primary group col-span-2 justify-center !px-6 !py-3.5">
                Request a quote
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a href={site.phoneHref} aria-label={`Call ${site.phone}`} className="btn-ghost-light justify-center !px-5 !py-3.5 ring-1 ring-white/10">
                <Phone className="size-4" />
                <span className="sm:hidden">Call us</span>
                <span className="hidden sm:inline">{site.phone}</span>
              </a>
              <a
                href={whatsappLink("Hi Blumark Industries, I'd like a quote.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost-light justify-center !px-5 !py-3.5 ring-1 ring-white/10"
              >
                <WhatsAppIcon className="size-4 text-[#25D366]" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
        )}

        {/* Service & support */}
        <Link href="/service-support" className="group relative flex flex-col overflow-hidden rounded-lg bg-signal p-6 pb-10 sm:p-8 sm:pb-12">
          <Wrench
            aria-hidden
            className="pointer-events-none absolute -right-6 -bottom-6 size-44 text-ink/[0.07] transition-transform duration-500 group-hover:-rotate-12"
            strokeWidth={1.5}
          />
          <p className="text-xs font-semibold tracking-[0.16em] text-ink/60 uppercase">Service & support</p>
          <h3 className="mt-3 font-display text-4xl leading-[0.95] font-bold text-ink uppercase">
            Keep your equipment running.
          </h3>
          <ul className="mt-4 space-y-1.5 text-sm font-medium text-ink/80">
            {["Annual Maintenance Contract (AMC)", "Comprehensive Maintenance Contract (CMC)", "Fleet Management"].map((s) => (
              <li key={s} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-ink" aria-hidden />
                {s}
              </li>
            ))}
          </ul>
          {/* Pinned to the bottom with the same padding and size as the quote buttons on the left, so they line up */}
          <div className="mt-6 flex flex-1 items-end">
            <span className="btn-dark !px-6 !py-3.5">
              Explore service plans
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
