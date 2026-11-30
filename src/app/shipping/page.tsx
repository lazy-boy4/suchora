import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getServerSiteConfig } from "@/lib/siteConfigServer";
import { formatBDT } from "@/lib/utils";
import { Truck, RotateCcw, Package, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ShippingReturnsPage() {
  const config = await getServerSiteConfig();
  const shipping = config.commerce.shipping;
  const activeZones = shipping.zones.filter((zone) => zone.enabled);
  const freeThreshold = shipping.freeShippingThreshold;
  const contactEmail = config.brand.contactEmail.trim();
  const etaSummary =
    activeZones
      .map((zone) => zone.estimatedDays)
      .filter(Boolean)
      .join(" / ") || "Shown at checkout";

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-16 lg:py-24 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <h1 className="font-display text-4xl md:text-6xl font-medium mb-4">
              Shipping &amp; Returns
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Review active delivery zones across Bangladesh and our unopened
              bottle return policy.
            </p>
          </div>
        </section>

        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 lg:px-8">
            <h2 className="sr-only">Delivery Highlights</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="text-center p-6">
                <Truck
                  className="h-8 w-8 mx-auto mb-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <h3 className="font-display text-lg font-medium mb-2">
                  {freeThreshold !== null
                    ? "Free Shipping Tier"
                    : "Zone Delivery"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {freeThreshold !== null
                    ? `Complimentary delivery over ${formatBDT(freeThreshold)}`
                    : "Standard courier fees calculated at checkout"}
                </p>
              </div>
              <div className="text-center p-6">
                <Clock
                  className="h-8 w-8 mx-auto mb-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <h3 className="font-display text-lg font-medium mb-2">
                  Estimated Transit
                </h3>
                <p className="text-sm text-muted-foreground">{etaSummary}</p>
              </div>
              <div className="text-center p-6">
                <Package
                  className="h-8 w-8 mx-auto mb-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <h3 className="font-display text-lg font-medium mb-2">
                  Protective Packaging
                </h3>
                <p className="text-sm text-muted-foreground">
                  Signature cushioned presentation box
                </p>
              </div>
              <div className="text-center p-6">
                <RotateCcw
                  className="h-8 w-8 mx-auto mb-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <h3 className="font-display text-lg font-medium mb-2">
                  Unopened Returns
                </h3>
                <p className="text-sm text-muted-foreground">
                  30-day sealed return window
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 bg-card">
          <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
            <div className="space-y-12">
              <div>
                <h2 className="font-display text-3xl font-medium mb-8">
                  Shipping Information
                </h2>

                <div className="bg-background border border-border p-6">
                  <h3 className="font-display text-xl font-medium mb-4">
                    Domestic Shipping ({config.commerce.countryName})
                  </h3>
                  {activeZones.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Delivery zone rates are calculated at checkout before you
                      place your order.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {activeZones.map((zone) => (
                        <div
                          key={zone.id}
                          className="flex flex-wrap justify-between items-center gap-2 py-2 border-b border-border last:border-0"
                        >
                          <span>
                            {zone.name}
                            {zone.estimatedDays
                              ? ` (${zone.estimatedDays})`
                              : ""}
                          </span>
                          <span className="font-medium tabular-nums">
                            {zone.deliveryFee !== null
                              ? formatBDT(zone.deliveryFee)
                              : "Calculated at checkout"}
                          </span>
                        </div>
                      ))}
                      <p className="text-sm text-muted-foreground mt-4">
                        {freeThreshold !== null
                          ? `Orders reaching ${formatBDT(freeThreshold)} qualify for complimentary standard shipping across enabled zones.`
                          : "Final shipping totals appear clearly at checkout before confirming payment."}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h2 className="font-display text-3xl font-medium mb-8">
                  Returns &amp; Exchanges
                </h2>

                <div className="bg-background border border-border p-6 space-y-6">
                  <div>
                    <h3 className="font-display text-xl font-medium mb-3">
                      Return Policy
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">
                      We accept returns of unopened, unused products within 30
                      days of delivery. Bottles must remain in their original
                      packaging with seals intact.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-medium mb-3">
                      How to Return
                    </h3>
                    <ol className="list-decimal list-inside text-muted-foreground space-y-2">
                      <li>
                        Reach out via{" "}
                        {contactEmail ? (
                          <a
                            href={`mailto:${contactEmail}`}
                            className="underline hover:text-foreground"
                          >
                            {contactEmail}
                          </a>
                        ) : (
                          <Link
                            href="/contact"
                            className="underline hover:text-foreground"
                          >
                            our contact desk
                          </Link>
                        )}{" "}
                        with your order number
                      </li>
                      <li>
                        Receive return confirmation and dispatch instructions
                      </li>
                      <li>
                        Pack items securely in their original presentation box
                      </li>
                      <li>
                        Send via approved courier using the provided
                        instructions
                      </li>
                      <li>
                        Approved refunds are processed after inspection upon
                        receipt
                      </li>
                    </ol>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-medium mb-3">
                      Exchanges
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">
                      For exchanges, return the unopened bottle for a refund and
                      place a new order for your preferred fragrance.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-medium mb-3">
                      Non-Returnable Items
                    </h3>
                    <ul className="list-disc list-inside text-muted-foreground space-y-1">
                      <li>Opened or unsealed fragrances</li>
                      <li>
                        Items missing original packaging or protective seals
                      </li>
                      <li>Items marked final sale at purchase</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
