"use client";

import Link from "next/link";
import { useReveal } from "@/hooks/useReveal";
import type { SiteConfig } from "@/lib/siteConfig";

interface BrandStoryProps {
  config?: SiteConfig["homepage"]["brandStory"];
}

export const BrandStory = ({ config }: BrandStoryProps) => {
  const { ref, cls } = useReveal(0.25);

  if (config && !config.enabled) return null;

  return (
    <section className="relative bg-midnight text-ivory py-24 md:py-32 px-6 md:px-12 overflow-hidden">
      <div
        ref={ref}
        className={`relative max-w-4xl mx-auto text-center flex flex-col items-center ${cls}`}
      >
        <div className="w-px h-24 bg-gradient-to-b from-bronze to-transparent mb-12" />

        <span className="font-sans-luxury text-[10px] uppercase tracking-[0.4em] text-bronze mb-10 block">
          {config?.tagline || "The Suchora Manifesto"}
        </span>

        <blockquote className="font-serif-display text-3xl md:text-5xl lg:text-6xl font-light italic leading-[1.2] text-ivory max-w-3xl">
          &ldquo;
          {config?.quote ||
            "Fragrance is a silent poem, a memory captured in a vessel of glass, waiting for skin to give it a voice."}
          &rdquo;
        </blockquote>

        <div className="mt-14 flex items-center justify-center gap-6">
          <div className="h-px w-10 bg-bronze-deep" />
          <span className="font-sans-luxury uppercase text-[10px] tracking-[0.4em] text-bronze">
            {config?.signature || "Dhaka · Fine Fragrance"}
          </span>
          <div className="h-px w-10 bg-bronze-deep" />
        </div>

        <Link
          href={config?.ctaButtonLink || "/story"}
          className="group mt-14 inline-flex items-center gap-4"
        >
          <span className="font-sans-luxury uppercase tracking-[0.3em] text-[11px] text-ivory/80 group-hover:text-bronze transition-colors">
            {config?.ctaButtonText || "Read the full manifesto"}
          </span>
          <span className="h-px w-10 origin-left bg-bronze-deep group-hover:scale-x-150 group-hover:bg-bronze transition-[transform,background-color] duration-500" />
        </Link>
      </div>
    </section>
  );
};
