import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/ui/PageHero";
import Catalog from "@/components/services/Catalog";
import { redirect } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { listingProducts } from "@/lib/listingProducts";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Forklifts, pallet trucks, manual & electric stackers, order pickers and scissor type work platforms from Blumark Industries.",
};

async function CatalogFromParams({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  const [sp, { categories, products }] = await Promise.all([searchParams, getCatalog()]);
  const defaultCategory = categories[0]?.id ?? "forklifts";
  const category =
    typeof sp.category === "string" && categories.some((c) => c.id === sp.category)
      ? sp.category
      : defaultCategory;

  // Old links opened a product popup via ?product=slug; send them to the product page instead.
  if (typeof sp.product === "string" && products.some((p) => p.slug === sp.product)) {
    redirect(`/products/${sp.product}`);
  }
  return <Catalog key={category} categories={categories} products={listingProducts(products)} initialCategory={category} />;
}

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const { categories, products } = await getCatalog();
  const defaultCategory = categories[0]?.id ?? "forklifts";

  return (
    <>
      <PageHero
        label="Products"
        title={<>Our <span className="text-brand">products</span></>}
        text="Sales, rental and service. Pick a category to see the models we offer, open any machine for photos and full specifications, or ask us for a quote."
      />

      <Suspense fallback={<Catalog categories={categories} products={listingProducts(products)} initialCategory={defaultCategory} />}>
        <CatalogFromParams searchParams={searchParams} />
      </Suspense>

    </>
  );
}
