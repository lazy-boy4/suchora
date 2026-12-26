import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CollectionsClient } from "@/components/shop/CollectionsClient";
import { getPublicCollections } from "@/lib/catalogServer";

export const metadata: Metadata = {
  title: "Collections",
  description:
    "Each collection tells a unique story, crafted to evoke distinct emotions and memories.",
};

async function CollectionsLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const sort = typeof sp.sort === "string" ? sp.sort : "featured";
  const collections = await getPublicCollections(sort);
  return <CollectionsClient collections={collections} />;
}

export default function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-20 lg:py-28 bg-midnight-surface border-b border-bronze/15">
          <div className="container mx-auto px-4 lg:px-8 text-center animate-reveal">
            <p className="font-sans-luxury text-xs uppercase tracking-[0.35em] text-bronze mb-6">
              Curated for the Discerning
            </p>
            <h1 className="text-5xl md:text-7xl mb-6">Our Collections</h1>
            <p className="text-muted-foreground max-w-xl mx-auto font-sans-luxury">
              Each collection tells a unique story, crafted to evoke distinct
              emotions and memories.
            </p>
          </div>
        </section>

        <Suspense
          fallback={
            <div className="container mx-auto px-4 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 gap-8 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[4/5] bg-midnight-surface border border-bronze/15"
                />
              ))}
            </div>
          }
        >
          <CollectionsLoader searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
