"use client";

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
import type { PublicCollectionItem } from "@/lib/catalogServer";

export function CollectionsClient({
  collections,
}: {
  collections: PublicCollectionItem[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sort = searchParams.get("sort") ?? "featured";

  const onSort = (value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value === "featured") next.delete("sort");
    else next.set("sort", value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between mb-10 pb-4 border-b border-bronze/15">
          <p className="font-serif-display italic text-sm text-ivory/70">
            {collections.length} collection{collections.length === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-4">
            <p className="font-sans-luxury text-[0.65rem] uppercase tracking-[0.3em] text-bronze">
              Arrange
            </p>
            <Select value={sort} onValueChange={onSort}>
              <SelectTrigger className="w-[180px] min-h-11 bg-transparent border-0 border-b border-input rounded-none px-0 font-sans-luxury text-xs uppercase tracking-[0.2em] focus:border-bronze focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="name-asc">Name · A to Z</SelectItem>
                <SelectItem value="name-desc">Name · Z to A</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {collections.length === 0 ? (
          <div className="text-center py-24 border border-bronze/15 bg-midnight-surface/30">
            <p className="font-serif-display italic text-2xl text-ivory/80">
              No collections published yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {collections.map((collection, index) => (
              <Link
                key={collection.id}
                href={`/shop?collection=${collection.slug}`}
                className="group relative aspect-[4/5] overflow-hidden border border-bronze/15"
              >
                <Image
                  src={collection.image}
                  alt={collection.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/40 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-8">
                  <p className="text-[0.65rem] font-sans-luxury uppercase tracking-[0.3em] text-bronze mb-3">
                    Collection {String(index + 1).padStart(2, "0")}
                  </p>
                  <h2 className="text-4xl md:text-5xl mb-3 group-hover:text-bronze transition-colors">
                    <span className="italic">{collection.name}</span>
                  </h2>
                  <p className="text-muted-foreground max-w-sm font-sans-luxury">
                    {collection.description}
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
