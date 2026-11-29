import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/home/Hero";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { BrandStory } from "@/components/home/BrandStory";
import { Newsletter } from "@/components/home/Newsletter";
import { getPublicProducts } from "@/lib/catalogServer";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const config = await getServerSiteConfig();
  const { items: featuredProducts } = await getPublicProducts({
    featured: true,
    perPage: config.homepage.featuredProducts.productsToShow,
  });

  const sections = {
    hero: <Hero key="hero" config={config.homepage.hero} />,
    featuredProducts: (
      <FeaturedProducts
        key="featuredProducts"
        products={featuredProducts}
        config={config.homepage.featuredProducts}
      />
    ),
    brandStory: <BrandStory key="brandStory" config={config.homepage.brandStory} />,
    newsletter: <Newsletter key="newsletter" config={config.homepage.newsletter} />,
  };

  return (
    <div className="min-h-screen dark">
      <Header />
      <main>
        {config.homepage.sectionOrder.map((key) => sections[key])}
      </main>
      <Footer />
    </div>
  );
}
