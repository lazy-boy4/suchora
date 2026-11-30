import Image from "next/image";
import Link from "next/link";
import type { SiteConfig } from "@/lib/siteConfig";

interface HeroProps {
  config?: SiteConfig["homepage"]["hero"];
}

export const Hero = ({ config }: HeroProps) => {
  if (config && !config.enabled) return null;

  const tagline = config?.tagline || "Volume I — The Atelier";
  const heading = config?.heading || "Zavira Cinétique";
  const description =
    config?.description ||
    "A masterful blend of cedarwood, amber noir, and the subtle movement of light. Composed for the curated soul who finds beauty in the shadows.";
  const primaryText = config?.primaryButtonText || "Experience the scent";
  const primaryLink = config?.primaryButtonLink || "/shop";
  const secondaryText = config?.secondaryButtonText || "Our Story";
  const secondaryLink = config?.secondaryButtonLink || "/story";
  const bgImage = config?.backgroundImage || "/images/hero-perfume.jpg";

  return (
    <section className="relative min-h-screen w-full bg-midnight text-ivory overflow-hidden flex items-center pt-28 pb-24 px-6 md:px-12 lg:px-24">
      <div className="relative max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-0 items-center">
        <div className="lg:col-span-6 relative order-2 lg:order-1 flex justify-center lg:justify-start">
          <div className="relative z-20 w-full max-w-md">
            <div className="absolute -top-px left-0 z-10 border border-bronze/40 bg-midnight px-4 py-2">
              <p className="font-sans-luxury text-[10px] tracking-[0.25em] text-ivory/70">
                50ML — EXTRAIT DE PARFUM · ৳ BDT
              </p>
            </div>
            <div className="relative aspect-[3/4] w-full overflow-hidden border border-bronze-deep/40 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]">
              <Image
                src={bgImage}
                alt={`${heading} — extrait de parfum`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 450px"
                className="object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(140deg, hsl(var(--midnight)/0.6) 0%, transparent 45%, hsl(var(--midnight)/0.5) 100%)",
                }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col items-start lg:pl-20 order-1 lg:order-2">
          <span className="font-sans-luxury tracking-[0.4em] text-xs uppercase mb-6 text-bronze block">
            {tagline}
          </span>

          <h1 className="font-serif-display text-6xl md:text-7xl lg:text-8xl font-light leading-[0.92] mb-8 text-ivory">
            {heading}
          </h1>

          <p className="font-sans-luxury text-base md:text-lg font-light leading-relaxed text-ivory/60 max-w-md mb-12">
            {description}
          </p>

          <div className="flex flex-wrap gap-4 mb-16">
            <Link
              href={primaryLink}
              className="group relative inline-flex items-center overflow-hidden border border-bronze px-8 py-4 md:px-10 md:py-5 transition-colors duration-500"
            >
              <span className="relative z-10 font-sans-luxury uppercase tracking-[0.3em] text-[11px] text-ivory group-hover:text-midnight transition-colors duration-500">
                {primaryText}
              </span>
              <span
                aria-hidden
                className="absolute inset-0 bg-bronze origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500"
              />
            </Link>
            <Link
              href={secondaryLink}
              className="group inline-flex items-center gap-4 px-2 py-4"
            >
              <span className="font-sans-luxury uppercase tracking-[0.3em] text-[11px] text-ivory/70 group-hover:text-bronze transition-colors">
                {secondaryText}
              </span>
              <span className="h-px w-10 origin-left bg-bronze-deep group-hover:scale-x-150 group-hover:bg-bronze transition-[transform,background-color] duration-500" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-12 w-full max-w-sm">
            <div>
              <span className="block font-sans-luxury text-[9px] uppercase tracking-widest text-muted-foreground mb-2">
                Notes
              </span>
              <p className="font-serif-display text-sm italic text-ivory/80">
                Oud · Saffron · Bergamot
              </p>
            </div>
            <div>
              <span className="block font-sans-luxury text-[9px] uppercase tracking-widest text-muted-foreground mb-2">
                Character
              </span>
              <p className="font-serif-display text-sm italic text-ivory/80">
                Obsidian · Smoke · Velvet
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
