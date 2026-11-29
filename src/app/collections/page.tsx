import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CollectionsClient } from "@/components/shop/CollectionsClient";
import { getPublicCollections } from "@/lib/catalogServer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collections",
  description:
    "Each collection tells a unique story, crafted to evoke distinct emotions and memories.",
};

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const sort = typeof sp.sort === "string" ? sp.sort : "featured";
  const collections = await getPublicCollections(sort);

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
              Each collection tells a unique story, crafted to evoke distinct emotions and
              memories.
            </p>
          </div>
        </section>

        <Suspense fallback={<div className="py-16 text-center text-muted-foreground">Loading...</div>}>
          <CollectionsClient collections={collections} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
