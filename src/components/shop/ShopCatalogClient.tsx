"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import type { PublicProductSummary } from "@/lib/catalogServer";
import { formatBDT } from "@/lib/utils";

const categories = ["All", "For Him", "For Her", "Unisex"];
const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price · Low to High" },
  { value: "price-desc", label: "Price · High to Low" },
  { value: "name-asc", label: "Name · A to Z" },
] as const;

const PRICE_MIN = 0;
const PRICE_MAX = 50000;

interface ShopCatalogClientProps {
  initialProducts: PublicProductSummary[];
}

export function ShopCatalogClient({ initialProducts }: ShopCatalogClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeCategory = searchParams.get("category") ?? "All";
  const activeCollection = searchParams.get("collection") ?? "";
  const sort = searchParams.get("sort") ?? "featured";
  const min = Number(searchParams.get("min") ?? PRICE_MIN);
  const max = Number(searchParams.get("max") ?? PRICE_MAX);

  const [products, setProducts] =
    useState<PublicProductSummary[]>(initialProducts);
  const [isLoading, setIsLoading] = useState(false);
  const queryKey = `${activeCategory}|${activeCollection}|${sort}|${min}|${max}`;
  const lastFetchedKeyRef = useRef(queryKey);

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(patch)) {
        if (val === null || val === "" || val === "All" || val === "featured") {
          next.delete(key);
        } else {
          next.set(key, val);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    if (lastFetchedKeyRef.current === queryKey) return;
    lastFetchedKeyRef.current = queryKey;
    const controller = new AbortController();
    const fetchFiltered = async () => {
      setIsLoading(true);
      try {
        const apiParams = new URLSearchParams();
        if (activeCategory && activeCategory !== "All")
          apiParams.set("category", activeCategory);
        if (activeCollection) apiParams.set("collection", activeCollection);
        if (sort && sort !== "featured") apiParams.set("sort", sort);
        if (min > PRICE_MIN) apiParams.set("min_price", String(min));
        if (max < PRICE_MAX) apiParams.set("max_price", String(max));

        const res = await fetch(`/api/products?${apiParams.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const body = (await res.json()) as {
            data?: { products?: PublicProductSummary[] };
          };
          setProducts(body.data?.products ?? []);
        }
      } catch {
        // Ignore aborted fetches
      } finally {
        setIsLoading(false);
      }
    };

    void fetchFiltered();
    return () => controller.abort();
  }, [activeCategory, activeCollection, sort, min, max, queryKey]);

  const resetFilters = () => router.replace(pathname, { scroll: false });

  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="mb-12 border border-bronze/20 bg-midnight-surface/50 p-6 lg:p-8">
          <div className="grid gap-8 lg:grid-cols-3">
            <div>
              <p className="font-sans-luxury text-[0.65rem] uppercase tracking-[0.3em] text-bronze mb-3">
                Family
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {categories.map((category) => {
                  const active = activeCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => updateParams({ category })}
                      className={`relative min-h-11 inline-flex items-center px-1 font-sans-luxury text-xs uppercase tracking-[0.2em] pb-1 transition-colors ${
                        active
                          ? "text-bronze"
                          : "text-ivory/60 hover:text-ivory"
                      }`}
                    >
                      {category}
                      {active && (
                        <span
                          aria-hidden
                          className="absolute left-0 right-0 bottom-1 h-px bg-bronze"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <p className="font-sans-luxury text-[0.65rem] uppercase tracking-[0.3em] text-bronze">
                  Price
                </p>
                <p className="text-sm text-ivory/80 tabular-nums">
                  {formatBDT(min)} - {formatBDT(max)}
                </p>
              </div>
              <Slider
                value={[min, max]}
                min={PRICE_MIN}
                max={PRICE_MAX}
                step={500}
                onValueChange={([lo, hi]) =>
                  updateParams({
                    min: lo === PRICE_MIN ? null : String(lo),
                    max: hi === PRICE_MAX ? null : String(hi),
                  })
                }
                className="[&_[role=slider]]:border-bronze"
              />
            </div>

            <div>
              <p className="font-sans-luxury text-[0.65rem] uppercase tracking-[0.3em] text-bronze mb-3">
                Arrange
              </p>
              <Select
                value={sort}
                onValueChange={(v) => updateParams({ sort: v })}
              >
                <SelectTrigger className="min-h-11 bg-transparent border-0 border-b border-input rounded-none px-0 font-sans-luxury text-xs uppercase tracking-[0.2em] focus:border-bronze focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-midnight-surface">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-6 mt-6 border-t border-bronze/15">
            <p className="text-sm text-ivory/70 tabular-nums">
              {isLoading
                ? "Updating..."
                : `${products.length} composition${products.length === 1 ? "" : "s"}`}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-11 inline-flex items-center px-2 font-sans-luxury text-[0.65rem] uppercase tracking-[0.3em] text-bronze hover:text-ivory transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-24 border border-bronze/15 bg-midnight-surface/30">
            <p className="font-serif-display italic text-2xl text-ivory/80 mb-4">
              No compositions match this arrangement.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-11 inline-flex items-center px-3 font-sans-luxury text-xs uppercase tracking-[0.3em] text-bronze hover:text-ivory transition-colors"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12">
            {products.map((product) => (
              <Link
                key={product.id}
                href={`/product/${product.slug}`}
                className="group"
              >
                <div className="relative aspect-[3/4] mb-6 overflow-hidden bg-midnight-surface">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-midnight/0 group-hover:bg-midnight/20 transition-colors duration-500" />
                </div>
                <div className="text-center">
                  <p className="text-[0.65rem] font-sans-luxury uppercase tracking-[0.3em] text-bronze mb-3">
                    {product.category}
                  </p>
                  <h3 className="text-2xl mb-1 group-hover:text-bronze transition-colors">
                    {product.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-2 font-sans-luxury">
                    {product.size}
                  </p>
                  <p className="text-lg text-bronze tabular-nums">
                    {formatBDT(product.price)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
