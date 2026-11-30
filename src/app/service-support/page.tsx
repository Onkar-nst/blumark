import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Clock,
  Gauge,
  IndianRupee,
  PiggyBank,
  ShieldCheck,
  Timer,
  TrendingDown,
  Truck,
  Wrench,
  Phone,
  ZapOff,
} from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import SectionHeading from "@/components/ui/SectionHeading";
import { site } from "@/data/site";

export const metadata: Metadata = {
  title: "Service & Support",
  description:
    "Annual Maintenance Contracts (AMC), Comprehensive Maintenance Contracts (CMC) and fleet management from Blumark Industries. Keep your equipment running and your business moving.",
};

// Copy supplied by Blumark for this page.
const challenges = [
  {
    icon: ZapOff,
    title: "Unexpected Breakdowns",
    text: "Unplanned equipment failures disrupt operations and lead to costly downtime.",
  },
  {
    icon: IndianRupee,
    title: "Rising Repair Costs",
    text: "Neglected maintenance leads to expensive repairs and premature component failure.",
  },
  {
    icon: BarChart3,
    title: "Poor Fleet Utilisation",
    text: "Lack of equipment monitoring and planning results in idle machines and inefficient utilisation.",
  },
  {
    icon: TrendingDown,
    title: "Reduced Productivity",
    text: "Poor equipment condition and maintenance delays affect workflow and operational efficiency.",
  },
];

const services = [
  {
    icon: CalendarCheck,
    tag: "AMC",
    title: "Annual Maintenance Contract",
    text: "Scheduled preventive maintenance, inspections and servicing to identify problems early, prevent breakdowns and extend equipment life.",
  },
  {
    icon: ShieldCheck,
    tag: "CMC",
    title: "Comprehensive Maintenance Contract",
    text: "Complete maintenance and repair solutions with greater cost predictability and reduced burden of managing equipment upkeep.",
  },
  {
    icon: Truck,
    tag: "Fleet",
    title: "Fleet Management",
    text: "End-to-end fleet monitoring, maintenance planning, equipment utilisation tracking and operational support to maximise productivity and minimise equipment downtime.",
  },
];

const benefits = [
  { icon: Timer, title: "Reduced Downtime", text: "Minimise unexpected equipment stoppages and operational delays." },
  { icon: PiggyBank, title: "Lower Operating Costs", text: "Reduce avoidable repairs and maintenance expenses." },
  { icon: Gauge, title: "Better Fleet Utilisation", text: "Improve equipment deployment and make the most of your fleet." },
  { icon: Clock, title: "Longer Equipment Life", text: "Protect your investment and maximise equipment lifespan." },
];

const servicePlanHref = "/contact?product=Service%20plan%20(AMC%20%2F%20CMC%20%2F%20Fleet%20Management)";

export default function ServiceSupportPage() {
  return (
    <>
      <PageHero
        label="Service & Support"
        title={
          <>
            Keep your equipment running. <span className="text-brand">Keep your business moving.</span>
          </>
        }
        text="Equipment breakdowns, rising repair costs and poor fleet management can disrupt daily operations and affect your bottom line."
      />

      {/* Intro + the challenges */}
      <section className="container-x py-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <SectionHeading eyebrow="The challenges we solve" title="What slows a fleet down." />
            <p className="mt-6 text-lg leading-relaxed text-muted">
              <strong className="font-semibold text-ink">Blumark</strong> helps businesses maintain equipment
              reliability, improve operational efficiency and reduce unnecessary expenses through professional
              maintenance and fleet management solutions.
            </p>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-ink">
            <Image
              src="/images/site/warehouse-floor.webp"
              alt="Two service engineers in hard hats inspecting an industrial site"
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              className="object-cover"
            />
          </div>
        </div>

        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {challenges.map((c, i) => (
            <li key={c.title} className="group relative rounded-xl border border-line bg-white p-6 transition-colors hover:border-ink/20">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-lg bg-[#fdecec] text-[#c2410c]">
                  <c.icon className="size-5" />
                </span>
                <span className="font-display text-3xl font-bold text-ink/10">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-ink">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{c.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Our services */}
      <section className="bg-ink py-12 text-white sm:py-16">
        <div className="container-x">
          <SectionHeading
            light
            eyebrow="Our services"
            title="Maintenance and fleet care, under one contract."
          />
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {services.map((s) => (
              <article
                key={s.title}
                className="group flex flex-col rounded-xl bg-white/[0.04] p-7 ring-1 ring-white/10 transition-colors hover:bg-white/[0.07] sm:p-8"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-lg bg-signal text-ink">
                    <s.icon className="size-6" />
                  </span>
                  <span className="rounded-full px-3 py-1 text-xs font-semibold tracking-[0.14em] text-signal uppercase ring-1 ring-signal/40">
                    {s.tag}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-3xl leading-none font-bold uppercase">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-white/65">{s.text}</p>
                <Link
                  href={`/contact?product=${encodeURIComponent(s.title)}`}
                  className="mt-auto inline-flex items-center gap-2 pt-7 text-sm font-semibold text-signal"
                >
                  Enquire about {s.tag === "Fleet" ? "fleet management" : s.tag}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why it matters */}
      <section className="container-x grid gap-10 py-10 sm:py-14 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-16">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-ink lg:aspect-[4/5]">
          <Image
            src="/images/hero/warehouse.jpg"
            alt="A forklift moving pallets of stock through a warehouse"
            fill
            sizes="(min-width: 1024px) 560px, 100vw"
            className="object-cover"
            style={{ objectPosition: "35% center" }}
          />
        </div>
        <div>
          <SectionHeading eyebrow="Why it matters" title="What you gain." />
          <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2">
            {benefits.map((b) => (
              <li key={b.title} className="border-t-2 border-brand pt-5">
                <b.icon className="size-6 text-brand" />
                <h3 className="mt-4 text-lg font-semibold text-ink">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="container-x pb-12 sm:pb-16">
        <div className="relative overflow-hidden rounded-xl bg-signal px-6 py-10 sm:px-12 sm:py-14">
          <Wrench
            aria-hidden
            className="pointer-events-none absolute -right-8 -bottom-10 size-64 text-ink/[0.07] lg:hidden"
            strokeWidth={1.4}
          />
          {/* Photo fills the right side on large screens, fading into the yellow */}
          <div className="absolute inset-y-0 right-0 hidden w-[42%] lg:block">
            <Image
              src="/images/site/hero-warehouse.webp"
              alt=""
              fill
              sizes="540px"
              className="object-cover"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-signal via-signal/20 to-transparent" />
          </div>
          <div className="relative max-w-2xl lg:max-w-[55%]">
            <h2 className="text-5xl leading-[0.92] text-ink sm:text-6xl">Your equipment. Our responsibility.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink/75">
              From preventive maintenance to fleet management, Blumark helps you keep your equipment reliable,
              productive and cost-efficient.
            </p>
            <p className="mt-3 text-lg font-semibold text-ink">
              Let us take care of your equipment, so you can take care of your business.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={servicePlanHref} className="btn-dark group !px-6 !py-3.5">
                Request a Service Plan
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a href={site.phoneHref} className="btn !bg-white/70 !px-5 !py-3.5 text-ink hover:!bg-white">
                <Phone className="size-4" /> {site.phone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
