import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { getCatalog } from "@/lib/catalog";
import { skipOptimizer } from "@/lib/images";

// Home page: product CATEGORIES only (no individual products). Each card opens that category
// on the Products page. Equal photo cards: 2 per row (3 per row on large screens if the sheet
// ever has 3+ categories), so the grid never leaves an empty gap.
export default async function CategoryShowcase() {
  const { categories, products } = await getCatalog();
  if (categories.length === 0) return null;

  const cols = categories.length >= 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2";

  return (
    <section className="container-x py-8 sm:py-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <SectionHeading eyebrow="Products" title="Explore our core product range." />
        <Link href="/products" className="btn-outline group shrink-0">
          View all products
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className={`mt-8 grid gap-4 sm:gap-5 ${cols}`}>
        {categories.map((c) => {
          const count = products.filter((p) => p.category === c.id).length;
          return (
            <Link
              key={c.id}
              href={`/products?category=${c.id}`}
              className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-xl bg-ink text-white sm:aspect-[5/4] md:aspect-[4/5] lg:aspect-[5/4]"
            >
              <Image
                src={c.cover}
                alt={`Blumark ${c.name}`}
                fill
                unoptimized={skipOptimizer(c.cover)}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-transparent" />

              {count > 0 && (
                <span className="absolute top-5 left-5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink backdrop-blur sm:top-6 sm:left-6">
                  {count} {count === 1 ? "model" : "models"}
                </span>
              )}

              <div className="relative flex items-end justify-between gap-4 p-6 sm:p-8">
                <div>
                  <h3 className="font-display text-4xl leading-none font-bold uppercase sm:text-5xl">{c.name}</h3>
                  <p className="mt-3 max-w-md text-white/75">{c.tagline ?? c.description}</p>
                  {c.features.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {c.features.slice(0, 3).map((f) => (
                        <li key={f} className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white/85 ring-1 ring-white/15">
                          {f}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-signal text-ink transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRight className="size-5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
