import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, X, ArrowRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatBDT } from "@/lib/utils";

interface SearchProduct {
  id: string | number;
  name: string;
  category: string;
  price: number;
  slug: string;
  image: string;
}

const products: SearchProduct[] = [];

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * SearchDialog - Full-screen search modal with live filtering
 * 
 * Features:
 * - Live search filtering as user types
 * - Keyboard navigation (Escape to close)
 * - Product preview with images
 * - Quick links to collections
 * 
 * @param open - Whether the dialog is open
 * @param onOpenChange - Callback when open state changes
 */
export const SearchDialog = ({ open, onOpenChange }: SearchDialogProps) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(products);
  const navigate = useNavigate();

  // Filter products based on search query
  const filterProducts = useCallback((searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults(products);
      return;
    }
    
    const filtered = products.filter((product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setResults(filtered);
  }, []);

  // Debounce search for performance
  useEffect(() => {
    const timer = setTimeout(() => {
      filterProducts(query);
    }, 150);
    return () => clearTimeout(timer);
  }, [query, filterProducts]);

  // Reset search when dialog closes
  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults(products);
    }
  }, [open]);

  const handleProductClick = (slug: string) => {
    onOpenChange(false);
    navigate(`/product/${slug}`);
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
                onClick={() => setQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </DialogHeader>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {/* Quick Links */}
          {!query && (
            <div className="mb-8">
              <h3 className="text-xs font-medium tracking-widest text-muted-foreground uppercase mb-4">
                Quick Links
              </h3>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/shop?category=new"
                  onClick={() => onOpenChange(false)}
                  className="px-4 py-2 bg-card border border-border text-sm hover:bg-accent transition-colors"
                >
                  New Arrivals
                </Link>
                <Link
                  to="/collections"
                  onClick={() => onOpenChange(false)}
                  className="px-4 py-2 bg-card border border-border text-sm hover:bg-accent transition-colors"
                >
                  Collections
                </Link>
                <Link
                  to="/shop?category=bestsellers"
                  onClick={() => onOpenChange(false)}
                  className="px-4 py-2 bg-card border border-border text-sm hover:bg-accent transition-colors"
                >
                  Bestsellers
                </Link>
              </div>
            </div>
          )}

          {/* Search Results */}
          <div>
            <h3 className="text-xs font-medium tracking-widest text-muted-foreground uppercase mb-4">
              {query ? `Results (${results.length})` : "Popular Fragrances"}
            </h3>
            
            {results.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-2">No fragrances found</p>
                <p className="text-sm text-muted-foreground">
                  Try searching for "Primal" or "Rose"
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {results.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => handleProductClick(product.slug)}
                    className="w-full flex items-center gap-4 p-3 hover:bg-card transition-colors group text-left"
                  >
                    <div className="w-16 h-20 bg-card flex-shrink-0 overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.name}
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

        {/* Footer */}
        <div className="p-4 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <span>Press ESC to close</span>
          <Link
            to="/shop"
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
