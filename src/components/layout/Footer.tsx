"use client";

import Link from "next/link";
import { useSiteConfig } from "@/contexts/SiteConfigContext";

export const Footer = () => {
  const { config } = useSiteConfig();
  const logoSrc =
    config.brand.logoDarkUrl ||
    config.brand.logoUrl ||
    "/images/zavira-logo.png";

  return (
    <footer className="bg-midnight-surface border-t border-bronze/20">
      <div className="container mx-auto px-4 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-block mb-6">
              <img
                src={logoSrc}
                alt={config.brand.logoAlt || "Zavira"}
                width={128}
                height={32}
                loading="lazy"
                className="h-8 w-auto invert dark:invert-0"
              />
            </Link>
            <p className="text-muted-foreground text-sm max-w-xs leading-relaxed mb-6 font-sans-luxury">
              {config.footer.description}
            </p>
          </div>

          {config.footer.linkGroups.map((group) => (
            <div key={group.title}>
              <h2 className="font-sans-luxury text-xs uppercase tracking-[0.25em] text-bronze mb-6">
                {group.title}
              </h2>
              <ul className="space-y-3">
                {group.links
                  .filter((l) => l.visible)
                  .map((link) => (
                    <li key={link.id}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground hover:text-bronze transition-colors font-sans-luxury"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-bronze/15 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground font-sans-luxury tracking-wide">
            © {new Date().getFullYear()} {config.brand.name} Parfums.{" "}
            {config.footer.copyright}{" "}
            {config.footer.location ? `· ${config.footer.location}` : ""}
          </p>
          <div className="flex items-center gap-6">
            {config.footer.legalLinks
              .filter((l) => l.visible)
              .map((link) => (
                <Link
                  key={link.id}
                  href={link.href}
                  className="text-xs text-muted-foreground hover:text-bronze transition-colors font-sans-luxury tracking-wide"
                >
                  {link.label}
                </Link>
              ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
