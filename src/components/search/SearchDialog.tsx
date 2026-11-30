"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatBDT } from "@/lib/utils";

interface SearchProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  slug: string;
  image: string;
}

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SearchDialog = ({ open, onOpenChange }: SearchDialogProps) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&type=products&limit=8`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const body = (await res.json()) as {
            data?: { products?: SearchProduct[] };
          };
          setResults(body.data?.products ?? []);
        }
      } catch {
        // Ignore aborted search requests
      } finally {
        setIsLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const handleProductClick = (slug: string) => {
    onOpenChange(false);
    router.push(`/product/${slug}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 gap-0 bg-background border-border">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="sr-only">Search Products</DialogTitle>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search fragrances..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-12 pr-12 py-6 text-lg bg-card border-border focus-visible:ring-1"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Clear search"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </DialogHeader>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {!query && (
            <div className="mb-8">
              <h3 className="text-xs font-medium tracking-widest text-muted-foreground uppercase mb-4">
                Quick Links
              </h3>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/shop?category=new"
                  onClick={() => onOpenChange(false)}
                  className="px-4 py-2 bg-card border border-border text-sm hover:bg-accent transition-colors"
                >
                  New Arrivals
                </Link>
                <Link
                  href="/collections"
                  onClick={() => onOpenChange(false)}
                  className="px-4 py-2 bg-card border border-border text-sm hover:bg-accent transition-colors"
                >
                  Collections
                </Link>
                <Link
                  href="/shop?category=bestsellers"
                  onClick={() => onOpenChange(false)}
                  className="px-4 py-2 bg-card border border-border text-sm hover:bg-accent transition-colors"
                >
                  Bestsellers
                </Link>
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-medium tracking-widest text-muted-foreground uppercase mb-4">
              {query ? `Results (${results.length})` : "Popular Fragrances"}
            </h3>

            {isLoading ? (
              <p className="text-center py-8 text-sm text-muted-foreground">
                Searching...
              </p>
            ) : results.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-2">
                  No fragrances found
                </p>
                <p className="text-sm text-muted-foreground">
                  Try searching for &ldquo;Primal&rdquo; or &ldquo;Oud&rdquo;
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {results.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleProductClick(product.slug)}
                    className="w-full flex items-center gap-4 p-3 hover:bg-card transition-colors group text-left"
                  >
                    <div className="w-16 h-20 bg-card flex-shrink-0 overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.name}
                        width={64}
                        height={80}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-display text-sm font-medium truncate">
                        {product.name}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {product.category}
                      </p>
                      <p className="text-sm font-medium mt-1">
                        {formatBDT(product.price)}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <span>Press ESC to close</span>
          <Link
            href="/shop"
            onClick={() => onOpenChange(false)}
            className="flex items-center gap-1 hover:text-foreground transition-colors"
          >
            View all products
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
};
