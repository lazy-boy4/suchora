import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { buttonVariants } from "@/components/ui/button";

const craftStages = [
  {
    step: "Stage I",
    title: "Raw Material Selection",
    image: "/images/hero-perfume.jpg",
    alt: "Suchora perfume flacon illuminated in dark studio",
    body: "Each fragrance starts with expressive aromatics chosen for purity and balance, pairing dark woods, amber accords, spice, and crisp botanical top notes.",
  },
  {
    step: "Stage II",
    title: "Trial & Architecture",
    image: "/images/product-essence.jpg",
    alt: "Essence glass bottle highlighting warm amber tone",
    body: "Top, heart, and base notes are proportioned across repeated skin trials so the opening brightness transitions smoothly into a deep, lasting trail.",
  },
  {
    step: "Stage III",
    title: "Patient Maturation",
    image: "/images/product-midnight.jpg",
    alt: "Midnight fragrance bottle on dark surface",
    body: "Blended oils rest in cool dark storage before bottling so individual aromatics integrate evenly and avoid sharp alcohol edges on first application.",
  },
  {
    step: "Stage IV",
    title: "Inspection & Presentation",
    image: "/images/product-primal.jpg",
    alt: "Primal flacon packaged for dispatch",
    body: "Finished flacons are inspected, sealed, and packed inside protective rigid presentation boxes built for safe delivery across Bangladesh.",
  },
];

export default function CraftsmanshipPage() {
  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-24 lg:py-32 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <p className="text-xs font-sans-luxury uppercase tracking-[0.35em] text-bronze mb-4">
              The Art of Perfumery
            </p>
            <h1 className="font-display text-4xl md:text-6xl font-medium mb-6">
              Craftsmanship
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Every bottle in our collection follows a disciplined path from raw
              accord study to protected presentation.
            </p>
          </div>
        </section>

        <section className="py-16 lg:py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
            <h2 className="font-display text-3xl font-medium mb-14 text-center">
              How Every Edition Takes Form
            </h2>

            <div className="space-y-16">
              {craftStages.map((stage, index) => {
                const reverse = index % 2 === 1;
                return (
                  <div
                    key={stage.step}
                    className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center"
                  >
                    <div
                      className={`relative aspect-[4/3] bg-card border border-bronze/20 overflow-hidden ${
                        reverse ? "lg:order-2" : ""
                      }`}
                    >
                      <Image
                        src={stage.image}
                        alt={stage.alt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </div>
                    <div className={reverse ? "lg:order-1 lg:pr-8" : "lg:pl-8"}>
                      <span className="text-xs font-sans-luxury uppercase tracking-[0.3em] text-bronze">
                        {stage.step}
                      </span>
                      <h3 className="font-display text-2xl font-medium mt-2 mb-4">
                        {stage.title}
                      </h3>
                      <p className="text-muted-foreground leading-relaxed">
                        {stage.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-24 bg-card border-t border-bronze/15">
          <div className="container mx-auto px-4 lg:px-8 text-center max-w-3xl">
            <blockquote className="font-display text-2xl md:text-3xl font-medium italic leading-relaxed mb-6">
              &ldquo;Good perfumery respects time. Every accord deserves room to
              settle before it ever reaches the skin.&rdquo;
            </blockquote>
            <cite className="text-muted-foreground not-italic block mb-8">
              Suchora Atelier
            </cite>
            <Link
              href="/shop"
              className={buttonVariants({
                variant: "luxury-outline",
                size: "lg",
              })}
            >
              Explore the Collection
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
