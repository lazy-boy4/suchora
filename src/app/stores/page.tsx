"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { MapPin, Phone, Clock, ExternalLink } from "lucide-react";

interface StoreLocation {
  id: string | number;
  name: string;
  type: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  hours: string;
  image: string;
}

interface RetailerLocation {
  name: string;
  locations: string;
}

const stores: StoreLocation[] = [];

const retailers: RetailerLocation[] = [];

export default function StoreLocatorPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const { config } = useSiteConfig();

  const effectiveStores: StoreLocation[] =
    stores.length > 0
      ? stores
      : config.brand.address.trim()
        ? [
            {
              id: "flagship",
              name: `${config.brand.name || "Suchora"} Flagship Desk`,
              type: "Showroom & Concierge",
              address: config.brand.address.trim(),
              city: config.commerce.countryName || "Bangladesh",
              country: config.commerce.countryName || "Bangladesh",
              phone: config.brand.phone || "",
              hours: "By appointment",
              image: "/images/hero-perfume.jpg",
            },
          ]
        : [];

  const filteredStores = effectiveStores.filter(
    (store) =>
      store.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      store.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
      store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      store.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-16 lg:py-24 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <h1 className="font-display text-4xl md:text-6xl font-medium mb-4">
              Find a Store
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto mb-8">
              Visit or arrange a personal consultation to explore the complete
              Suchora collection.
            </p>

            <div className="max-w-md mx-auto">
              <Label htmlFor="store-search" className="sr-only">
                Search store locations by city or country
              </Label>
              <Input
                id="store-search"
                type="text"
                placeholder="Search by city, address, or country..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-background border-border text-center"
              />
            </div>
          </div>
        </section>

        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 lg:px-8">
            <h2 className="font-display text-2xl font-medium mb-8">
              Suchora Boutiques
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {filteredStores.map((store) => {
                const mapsQuery = encodeURIComponent(
                  `${store.name}, ${store.address}, ${store.city}, ${store.country}`
                );
                return (
                  <div
                    key={store.id}
                    className="bg-card border border-border overflow-hidden"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden">
                      <Image
                        src={store.image}
                        alt={store.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                            {store.type}
                          </p>
                          <h3 className="font-display text-xl font-medium">
                            {store.name}
                          </h3>
                        </div>
                      </div>

                      <div className="space-y-3 text-sm">
                        <div className="flex items-start gap-3">
                          <MapPin
                            className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0"
                            aria-hidden="true"
                          />
                          <div className="text-muted-foreground">
                            <p>{store.address}</p>
                            <p>
                              {store.city}, {store.country}
                            </p>
                          </div>
                        </div>

                        {store.phone && (
                          <div className="flex items-center gap-3">
                            <Phone
                              className="h-4 w-4 text-muted-foreground flex-shrink-0"
                              aria-hidden="true"
                            />
                            <a
                              href={`tel:${store.phone}`}
                              className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                              {store.phone}
                            </a>
                          </div>
                        )}

                        <div className="flex items-start gap-3">
                          <Clock
                            className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0"
                            aria-hidden="true"
                          />
                          <p className="text-muted-foreground">{store.hours}</p>
                        </div>
                      </div>

                      <div className="mt-6 pt-4 border-t border-border">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                            className: "w-full gap-2",
                          })}
                        >
                          <MapPin className="h-4 w-4" aria-hidden="true" />
                          Get Directions
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredStores.length === 0 && (
              <div className="text-center py-12 border border-border bg-card/40">
                <p className="text-muted-foreground">
                  {effectiveStores.length === 0
                    ? "Boutique locations are being updated. Contact us below to book a private consultation."
                    : "No stores found matching your search."}
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="py-16 bg-card">
          <div className="container mx-auto px-4 lg:px-8">
            <h2 className="font-display text-2xl font-medium mb-4">
              Authorized Retailers
            </h2>
            <p className="text-muted-foreground mb-8 max-w-2xl">
              Discover verified partner stockists as retail partnerships expand.
            </p>

            {retailers.length === 0 ? (
              <div className="border border-border bg-background p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Authorized retailer locations are not listed yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {retailers.map((retailer, index) => (
                  <div
                    key={index}
                    className="bg-background border border-border p-6"
                  >
                    <h3 className="font-display font-medium mb-1">
                      {retailer.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {retailer.locations}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 lg:px-8 text-center max-w-2xl">
            <h2 className="font-display text-3xl font-medium mb-4">
              Book a Private Consultation
            </h2>
            <p className="text-muted-foreground mb-8">
              Experience our fragrances in an intimate setting with guidance
              from our fragrance team.
            </p>
            <Link
              href="/contact?subject=Private%20Fragrance%20Consultation"
              className={buttonVariants({ variant: "luxury", size: "lg" })}
            >
              Schedule Appointment
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
