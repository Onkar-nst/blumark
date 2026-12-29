import Link from "next/link";
import { Plus } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";

const faqs = [
  {
    q: "What types of material handling equipment do you offer?",
    a: "We offer a comprehensive range of material handling equipment, including electric and diesel forklifts, reach trucks, pallet trucks, stackers, scissor lifts and other warehouse equipment. We also provide customized solutions based on your operational requirements.",
  },
  {
    q: "Why should I choose Blumark Industries?",
    a: "With over 50 years of industry experience, Blumark Industries combines technical expertise, quality equipment and dependable after-sales support. We focus on delivering reliable, cost-effective material handling solutions backed by experienced service teams and customer-focused support.",
  },
  {
    q: "How quickly can you arrange spare parts when our equipment breaks down?",
    a: "We understand that every hour of equipment downtime affects productivity. With our spare parts network and technical team, we work towards prompt identification and sourcing of required components, helping minimize waiting time and restore operations faster.",
  },
  {
    q: "Can Blumark manage the maintenance of our entire forklift fleet, even if it includes different brands?",
    a: "Absolutely. We offer multi-brand maintenance and fleet management solutions, allowing businesses to manage different makes and models through one service partner. This simplifies maintenance coordination, spare parts procurement, service planning and equipment management.",
  },
];

export default function Faq() {
  return (
    <section className="container-x grid gap-8 py-8 sm:py-12 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
      {/* Heading stays in view (below the sticky navbar) while the questions scroll past */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <SectionHeading eyebrow="FAQ" title="Questions we hear often." />
        <p className="mt-4 text-muted">
          Something else?{" "}
          <Link href="/contact" className="font-medium text-ink underline underline-offset-4">
            Ask us directly
          </Link>
          .
        </p>
      </div>
      <div className="divide-y divide-line border-y border-line">
        {faqs.map((f, i) => (
          <details key={f.q} className="group py-2" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-medium text-ink [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-soft">
                <Plus className="size-4 transition-transform duration-300 group-open:rotate-45" />
              </span>
            </summary>
            <p className="pr-14 pb-4 leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
