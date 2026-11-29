import { Link } from "react-router-dom";
import { useReveal } from "@/hooks/useReveal";

type Band = {
  index: string;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  slug: string;
  image: string;
  imageSide: "left" | "right";
};

const bands: Band[] = [];

/**
 * FeaturedProducts — zigzag gallery of signature fragrances.
 * Alternating image/text bands, quiet index numerals, instant presence.
 */
export const FeaturedProducts = () => {
  return (
    <section className="relative bg-midnight text-ivory py-24 md:py-32 px-6 md:px-12 lg:px-24 overflow-hidden">
      {/* Section header */}
      <div className="max-w-7xl mx-auto mb-20 md:mb-28">
        <span className="font-sans-luxury text-[10px] uppercase tracking-[0.4em] text-bronze-deep mb-6 block">
          The Collection
        </span>
        <h2 className="font-serif-display text-4xl md:text-6xl font-light text-ivory leading-tight">
          Signature Fragrances
        </h2>
      </div>

      <div className="max-w-7xl mx-auto flex flex-col space-y-24 md:space-y-32">
        {bands.length === 0 ? (
          <div className="border border-bronze/15 bg-midnight-surface/30 py-16 px-6 text-center">
            <p className="font-serif-display italic text-2xl text-ivory/80">
              Featured fragrances will appear once catalog data is connected.
            </p>
          </div>
        ) : (
          bands.map((b) => <Band key={b.index} band={b} />)
        )}
      </div>

      {/* Footer CTA */}
      <div className="max-w-7xl mx-auto text-center mt-24 md:mt-32">
        <Link
          to="/shop"
          className="group inline-flex items-center gap-4"
        >
          <span className="h-px w-10 bg-bronze-deep group-hover:w-16 group-hover:bg-bronze transition-all duration-500" />
          <span className="font-sans-luxury uppercase tracking-[0.4em] text-[11px] text-ivory/80 group-hover:text-bronze transition-colors">
            View the entire archive
          </span>
          <span className="h-px w-10 bg-bronze-deep group-hover:w-16 group-hover:bg-bronze transition-all duration-500" />
        </Link>
      </div>
    </section>
  );
};

const Band = ({ band }: { band: Band }) => {
  const { ref, cls } = useReveal(0.2);
  const imageLeft = band.imageSide === "left";

  return (
    <article
      ref={ref}
      className={`grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-center ${cls}`}
    >
      {/* Image */}
      <div
        className={`md:col-span-7 relative group ${
          imageLeft ? "md:order-1" : "md:order-2"
        }`}
      >
        <div className="relative aspect-[4/5] overflow-hidden border border-bronze-deep/40 bg-midnight-surface">
          <img
            src={band.image}
            alt={band.title}
            className="w-full h-full object-cover transition-transform duration-[2200ms] ease-out group-hover:scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(160deg, transparent 50%, hsl(var(--midnight)/0.5) 100%)",
            }}
          />
        </div>
        {/* Ghost numeral */}
        <div
          className={`pointer-events-none absolute select-none font-serif-display italic font-light leading-none text-ivory/[0.045] text-[160px] md:text-[220px] ${
            imageLeft ? "-bottom-8 -right-4" : "-bottom-8 -left-4"
          }`}
        >
          {band.index}
        </div>
      </div>

      {/* Content */}
      <div
        className={`md:col-span-5 ${
          imageLeft ? "md:order-2 md:pl-8" : "md:order-1 md:pr-8"
        }`}
      >
        <span className="font-sans-luxury text-[10px] uppercase tracking-[0.4em] text-bronze mb-6 block">
          {band.eyebrow}
        </span>
        <h3 className="font-serif-display text-4xl md:text-5xl font-light leading-[1.1] text-ivory mb-8">
          {band.title}
        </h3>
        <p className="font-sans-luxury text-base md:text-lg font-light leading-relaxed text-ivory/60 max-w-md mb-10">
          {band.body}
        </p>
        <Link
          to={`/product/${band.slug}`}
          className="group inline-flex items-center gap-4"
        >
          <span className="font-sans-luxury uppercase tracking-[0.3em] text-[11px] text-ivory group-hover:text-bronze transition-colors">
            {band.cta}
          </span>
          <span className="h-px w-10 bg-bronze group-hover:w-20 transition-all duration-500" />
        </Link>
      </div>
    </article>
  );
};
