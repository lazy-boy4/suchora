"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import type { PublicProductDetail } from "@/lib/catalogServer";
import { formatBDT } from "@/lib/utils";

export function ProductDetailClient({
  product,
}: {
  product: PublicProductDetail;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const sizes =
    product.variants.length > 0
      ? product.variants
      : [
          {
            id: null as string | null,
            name: product.size || "50ml",
            price: product.price,
            sku: null,
            quantity: 10,
            volumeMl: product.volumeMl,
          },
        ];

  const activeVariant = sizes[selectedIndex] ?? sizes[0];

  useEffect(() => {
    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "product_view",
        productId: product.id,
        page: `/product/${product.slug}`,
      }),
    }).catch(() => undefined);
  }, [product.id, product.slug]);

  const handleAddToCart = () => {
    addItem({
      id: activeVariant.id ? `${product.id}:${activeVariant.id}` : product.id,
      productId: product.id,
      variantId: activeVariant.id ?? null,
      name: product.name,
      subtitle: product.subtitle,
      size: activeVariant.name,
      price: activeVariant.price,
      image: product.image,
      slug: product.slug,
      quantity,
    });

    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "add_to_cart",
        productId: product.id,
        page: `/product/${product.slug}`,
      }),
    }).catch(() => undefined);

    toast({
      title: "Added to Cart",
      description: `${product.name} (${activeVariant.name}) has been added to your cart.`,
    });
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Sign in to save fragrances to your wishlist.",
      });
      return;
    }

    const method = wishlisted ? "DELETE" : "POST";
    const res = await fetch("/api/wishlist", {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ productId: product.id }),
    });

    if (res.ok) {
      setWishlisted(!wishlisted);
      toast({
        title: wishlisted ? "Removed from Wishlist" : "Saved to Wishlist",
        description: product.name,
      });
    }
  };

  return (
    <section className="py-12 lg:py-24 bg-background">
      <div className="container mx-auto px-4 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm">
          <Link
            href="/shop"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Shop
          </Link>
          <span className="mx-2 text-muted-foreground" aria-hidden="true">
            /
          </span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
          <div className="relative">
            <div className="relative aspect-square bg-midnight-surface overflow-hidden">
              <Image
                src={product.image}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="absolute top-0 left-0 border border-bronze/40 bg-midnight px-4 py-2">
              <p className="font-sans-luxury text-[10px] tracking-[0.25em] text-ivory/70">
                {activeVariant.name.toUpperCase()} ·{" "}
                {product.concentration || "EXTRAIT DE PARFUM"} · ৳ BDT
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <p className="font-sans-luxury text-xs uppercase tracking-[0.35em] text-bronze mb-3">
              {product.subtitle}
            </p>
            <h1 className="text-5xl md:text-6xl mb-4">{product.name}</h1>
            <p className="text-3xl text-bronze tabular-nums mb-8">
              {formatBDT(activeVariant.price)}
            </p>

            <p className="text-muted-foreground mb-8 leading-relaxed font-sans-luxury">
              {product.description || product.shortDescription}
            </p>

            <div className="mb-8">
              <p className="text-sm uppercase tracking-wide mb-4">Size</p>
              <div className="flex flex-wrap gap-3">
                {sizes.map((size, index) => (
                  <Button
                    key={size.name}
                    variant={
                      selectedIndex === index ? "luxury" : "luxury-outline"
                    }
                    size="sm"
                    onClick={() => setSelectedIndex(index)}
                  >
                    {size.name}
                  </Button>
                ))}
              </div>
            </div>

            <div className="mb-8">
              <p className="text-sm uppercase tracking-wide mb-4">Quantity</p>
              <div className="flex items-center border border-border w-fit">
                <button
                  type="button"
                  className="min-h-11 min-w-11 flex items-center justify-center hover:bg-accent transition-colors"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="px-6 py-2.5 font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  className="min-h-11 min-w-11 flex items-center justify-center hover:bg-accent transition-colors"
                  onClick={() => setQuantity(Math.min(10, quantity + 1))}
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex gap-4 mb-12">
              <Button
                variant="luxury"
                size="xl"
                className="flex-1"
                onClick={handleAddToCart}
              >
                Add to Cart
              </Button>
              <Button
                variant="luxury-outline"
                size="icon"
                className="h-16 w-16"
                onClick={handleToggleWishlist}
                aria-label="Toggle wishlist"
              >
                <Heart
                  className={`h-5 w-5 ${wishlisted ? "fill-current text-bronze" : ""}`}
                />
              </Button>
            </div>

            <div className="border-t border-border pt-8">
              <h2 className="font-display text-lg mb-6">Fragrance Notes</h2>
              <table className="w-full text-sm">
                <tbody>
                  {(
                    [
                      ["Top", product.notes.top],
                      ["Heart", product.notes.heart],
                      ["Base", product.notes.base],
                    ] as const
                  ).map(([label, notes]) => (
                    <tr
                      key={label}
                      className="border-b border-border/60 last:border-0"
                    >
                      <td className="py-3 pr-6 align-top text-xs uppercase tracking-wide text-muted-foreground">
                        {label}
                      </td>
                      <td className="py-3 align-top">
                        {notes.length > 0 ? notes.join(" · ") : "Not listed"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
