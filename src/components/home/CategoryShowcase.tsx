import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { categories, type CategoryId } from "@/data/products";

// Home page: product CATEGORIES only (no individual products). Each tile opens that category
// on the Products page. Forklifts, the main range, gets the large tile with a real photo; the
// others use product cut-outs on the same blue-grey "sky" as the hero.
const cat = (id: CategoryId) => categories.find((c) => c.id === id)!;

const tiles: { id: CategoryId; image: string; line: string }[] = [
  { id: "pallet-trucks", image: "/images/products/cut-highlift-pallet.webp", line: "Hand, electric and high-lift pallet trucks" },
  { id: "stackers", image: "/images/products/cut-power-stacker.webp", line: "Manual, semi-electric and fully electric" },
  { id: "order-pickers", image: "/images/products/cut-order-picker.webp", line: "Picking from height, safely" },
  { id: "scissor-platforms", image: "/images/products/cut-mini-scissor.webp", line: "Stable vertical access for work at height" },
];

export default function CategoryShowcase() {
  const forklifts = cat("forklifts");

  return (
    <section className="container-x py-8 sm:py-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <SectionHeading eyebrow="Products" title="Explore our core product range." />
        <Link href="/services" className="btn-outline group shrink-0">
          View all products
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 lg:auto-rows-[16.5rem] lg:grid-cols-4">
        {/* Forklifts: the main range, with a real photo */}
        <Link
          href={`/services?category=${forklifts.id}`}
          className="group relative flex min-h-[24rem] flex-col justify-end overflow-hidden rounded-xl bg-ink text-white lg:col-span-2 lg:row-span-2"
        >
          <Image
            src="/images/forklifts/diesel-forklift-1-5-5t.jpg"
            alt="Blumark diesel forklift"
            fill
            sizes="(min-width: 1024px) 600px, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
          <div className="relative flex items-end justify-between gap-4 p-6 sm:p-8">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-signal uppercase">Main range</p>
              <h3 className="mt-2 font-display text-5xl leading-none font-bold uppercase sm:text-6xl">
                {forklifts.name}
              </h3>
              <p className="mt-3 max-w-sm text-white/75">
                Diesel 1.5 to 20 T, lithium-ion 3 to 12 T, plus side loaders.
              </p>
            </div>
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-signal text-ink transition-transform duration-300 group-hover:rotate-45">
              <ArrowUpRight className="size-5" />
            </span>
          </div>
        </Link>

        {tiles.map(({ id, image, line }) => {
          const c = cat(id);
          return (
            <Link
              key={id}
              href={`/services?category=${id}`}
              className="group relative flex min-h-64 overflow-hidden rounded-xl bg-gradient-to-b from-[#a7b6c9] to-[#cfd7e3] p-5 ring-1 ring-ink/5 transition-shadow duration-300 hover:shadow-xl hover:shadow-ink/10"
            >
              <div className="relative z-10 flex max-w-[58%] flex-col">
                <h3 className="font-display text-3xl leading-[0.95] font-bold text-ink uppercase">{c.short}</h3>
                <p className="mt-2 text-sm leading-snug text-ink/70">{line}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                  View range
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
              <div className="absolute top-6 -right-2 bottom-2 w-[58%]">
                <Image
                  src={image}
                  alt={c.name}
                  fill
                  sizes="(min-width: 1024px) 200px, 50vw"
                  className="object-contain object-[right_bottom] drop-shadow-xl transition-transform duration-700 group-hover:scale-[1.06]"
                />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
