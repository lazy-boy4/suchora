import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";
import { getPublicProducts } from "@/lib/catalogServer";

export const metadata: Metadata = {
  title: "Shop All Fragrances",
  description:
    "Explore our curated collection of luxury perfumes, each crafted to evoke a unique sensory experience.",
};

async function ShopCatalogLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const category = typeof sp.category === "string" ? sp.category : undefined;
  const collection =
    typeof sp.collection === "string" ? sp.collection : undefined;
  const sort = typeof sp.sort === "string" ? sp.sort : undefined;
  const minPrice = typeof sp.min === "string" ? Number(sp.min) : undefined;
  const maxPrice = typeof sp.max === "string" ? Number(sp.max) : undefined;

  const { items } = await getPublicProducts({
    category,
    collection,
    sort,
    minPrice,
    maxPrice,
    perPage: 50,
  });

  return <ShopCatalogClient initialProducts={items} />;
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-20 lg:py-28 bg-midnight-surface border-b border-bronze/15">
          <div className="container mx-auto px-4 lg:px-8">
            <p className="font-sans-luxury text-xs uppercase tracking-[0.35em] text-bronze mb-6">
              The Catalogue
            </p>
            <h1 className="text-5xl md:text-7xl mb-6">Shop All Fragrances</h1>
            <p className="text-muted-foreground max-w-xl font-sans-luxury">
              Explore our curated collection of luxury perfumes, each crafted to
              evoke a unique sensory experience.
            </p>
          </div>
        </section>

        <Suspense
          fallback={
            <div className="container mx-auto px-4 lg:px-8 py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12 animate-pulse">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-4">
                  <div className="aspect-[3/4] bg-midnight-surface" />
                  <div className="h-3 w-20 mx-auto bg-midnight-surface" />
                  <div className="h-6 w-40 mx-auto bg-midnight-surface" />
                </div>
              ))}
            </div>
          }
        >
          <ShopCatalogLoader searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
