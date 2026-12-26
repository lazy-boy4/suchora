import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { buttonVariants } from "@/components/ui/button";

const commitments = [
  {
    title: "Small-Batch Restraint",
    description:
      "Producing in measured batches prevents excess stock sitting in warehouses and keeps every bottle fresh when shipped.",
  },
  {
    title: "Durable Glass Vessels",
    description:
      "Heavyweight glass flacons shield fragrance oils from UV light and thermal swings without needless disposable inserts.",
  },
  {
    title: "Thoughtful Fulfillment",
    description:
      "Protective paper cushioning and recyclable outer cartons keep deliveries secure across courier routes in Bangladesh.",
  },
];

export default function SustainabilityPage() {
  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-24 lg:py-32 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <p className="text-xs font-sans-luxury uppercase tracking-[0.35em] text-bronze mb-4">
              Responsible Practice
            </p>
            <h1 className="font-display text-4xl md:text-6xl font-medium mb-6">
              Sustainability
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Luxury lasts longer when it is deliberate. We focus on durable
              packaging, measured batches, and avoiding unnecessary waste.
            </p>
          </div>
        </section>

        <section className="py-16 lg:py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
            <h2 className="font-display text-3xl font-medium mb-12 text-center">
              Where We Focus Today
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {commitments.map((item) => (
                <div
                  key={item.title}
                  className="p-8 bg-card border border-border"
                >
                  <h3 className="font-display text-xl font-medium mb-3">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 lg:py-24 bg-card">
          <div className="container mx-auto px-4 lg:px-8 max-w-4xl space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="relative aspect-[4/3] bg-muted border border-bronze/20 overflow-hidden">
                <Image
                  src="/images/product-velvet.jpg"
                  alt="Suchora Velvet flacon"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div>
                <h2 className="font-display text-2xl font-medium mb-4">
                  Honest Communication Over Slogans
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  We publish only verifiable practices rather than speculative
                  future pledges. As our supply chain evolves, this page stays
                  aligned with what we actively operate.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  For specific ingredient or packaging questions, our team is
                  happy to answer you directly through customer support.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="relative lg:order-2 aspect-[4/3] bg-muted border border-bronze/20 overflow-hidden">
                <Image
                  src="/images/product-box.webp"
                  alt="Recyclable Suchora protective box"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="lg:order-1">
                <h2 className="font-display text-2xl font-medium mb-4">
                  Protective Presentation
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  Every flacon travels inside a fitted box engineered to avoid
                  breakage on courier routes while keeping outer wrapping
                  minimal and reusable.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-24 bg-background border-t border-bronze/15">
          <div className="container mx-auto px-4 lg:px-8 text-center max-w-3xl">
            <blockquote className="font-display text-2xl md:text-3xl font-medium italic leading-relaxed mb-6">
              &ldquo;Buy less, choose better, and keep objects built to
              endure.&rdquo;
            </blockquote>
            <cite className="text-muted-foreground not-italic block mb-8">
              Suchora Atelier
            </cite>
            <Link
              href="/contact?subject=Sustainability%20%26%20Ingredients"
              className={buttonVariants({
                variant: "luxury-outline",
                size: "lg",
              })}
            >
              Ask About Materials
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
