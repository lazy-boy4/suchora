import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProductDetailClient } from "@/components/shop/ProductDetailClient";
import { Button } from "@/components/ui/button";
import { getPublicProductBySlug } from "@/lib/catalogServer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug);
  if (!product) {
    return { title: "Fragrance Not Found" };
  }
  return {
    title: product.name,
    description: product.shortDescription || product.description || product.subtitle,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug);

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        {!product ? (
          <section className="py-24 bg-background">
            <div className="container mx-auto px-4 lg:px-8 text-center">
              <p className="font-sans-luxury text-xs uppercase tracking-[0.35em] text-bronze mb-4">
                The Archive
              </p>
              <h1 className="text-4xl md:text-5xl font-display mb-4">Fragrance Not Found</h1>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                This fragrance is currently unavailable or awaiting catalog integration.
              </p>
              <Link href="/shop">
                <Button variant="luxury">Return to Shop</Button>
              </Link>
            </div>
          </section>
        ) : (
          <ProductDetailClient product={product} />
        )}
      </main>
      <Footer />
    </div>
  );
}
