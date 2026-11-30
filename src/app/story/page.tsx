import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Newsletter } from "@/components/home/Newsletter";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

export const dynamic = "force-dynamic";

const pillars = [
  {
    index: "I",
    title: "Composition",
    description:
      "Each blend opens deliberately and lingers cleanly, balanced around structured wood, resin, and floral accords.",
  },
  {
    index: "II",
    title: "Restraint",
    description:
      "We release small, considered compositions rather than seasonal clutter so every bottle keeps its own signature.",
  },
  {
    index: "III",
    title: "Presence",
    description:
      "Designed to adapt naturally to climate and skin, leaving an unmistakable impression that stays intimate rather than loud.",
  },
];

export default async function StoryPage() {
  const siteConfig = await getServerSiteConfig();
  const brandName = siteConfig.brand.name || "Suchora";

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="relative min-h-[70vh] flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0">
            <img
              src="/images/hero-perfume.jpg"
              alt={`${brandName} flacon in shadow`}
              width={1600}
              height={1067}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-background/80" />
          </div>
          <div className="relative container mx-auto px-4 lg:px-8 text-center">
            <p className="font-sans-luxury text-xs uppercase tracking-[0.35em] text-bronze mb-6">
              Our Heritage
            </p>
            <h1 className="text-6xl md:text-8xl mb-6">The {brandName} Story</h1>
            <p className="text-xl text-muted-foreground font-serif-display italic">
              {siteConfig.brand.tagline ||
                "Nocturnal perfumery composed for presence"}
            </p>
          </div>
        </section>

        <section className="py-24 lg:py-32 bg-card">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="font-display text-3xl md:text-4xl font-medium mb-8">
                A Study in Shadow and Warmth
              </h2>
              <div className="space-y-6 text-muted-foreground leading-relaxed">
                <p>
                  {siteConfig.brand.description ||
                    `${brandName} was created around a quiet conviction: a memorable fragrance should feel intimate, structured, and unhurried from the first spray through its dry-down.`}
                </p>
                <p>
                  The name {brandName} pairs luminescence with mystery, a
                  duality that shapes our dark glass aesthetic, warm bronze
                  finishes, and concentrated aromatic blends.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-24 lg:py-32 bg-background">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="order-2 lg:order-1">
                <p className="text-xs font-sans-luxury uppercase tracking-[0.3em] text-bronze mb-4">
                  Our Craft
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-medium mb-8">
                  Composed Without Hurry
                </h2>
                <div className="space-y-6 text-muted-foreground leading-relaxed">
                  <p>
                    Every composition begins with raw materials chosen for
                    character and tenacity: deep ouds, amber resins, spiced
                    saffron, cedarwood, and delicate florals.
                  </p>
                  <p>
                    Each bottle is formulated for rich sillage in warm South
                    Asian evenings while keeping clarity close to the skin
                    throughout the day.
                  </p>
                </div>
              </div>
              <div className="order-1 lg:order-2">
                <div className="aspect-square overflow-hidden border border-bronze/20 bg-midnight-surface">
                  <img
                    src="/images/product-box.png"
                    alt={`${brandName} presentation box`}
                    width={800}
                    height={800}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-24 lg:py-32 bg-card">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="text-center mb-16">
              <p className="text-xs font-sans-luxury uppercase tracking-[0.3em] text-bronze mb-4">
                What Guides Us
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium">
                House Principles
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 border-t border-bronze/20 pt-12">
              {pillars.map((pillar) => (
                <div key={pillar.index} className="space-y-4">
                  <span className="font-serif-display italic text-2xl text-bronze block">
                    {pillar.index}
                  </span>
                  <h3 className="font-display text-xl font-medium">
                    {pillar.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Newsletter config={siteConfig.homepage.newsletter} />
      </main>
      <Footer />
    </div>
  );
}
