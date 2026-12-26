import { ViewTransition } from "react";
import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Inter,
  Karla,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#08080d",
};

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-serif-display",
  display: "swap",
});

const karla = Karla({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-sans-luxury",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const config = await getServerSiteConfig();
  return {
    title: {
      default:
        config.seo.defaultTitle ||
        "Suchora - Luxury Fragrances | Essence of the Noir",
      template: config.seo.titleTemplate || "%s | Suchora",
    },
    description:
      config.seo.defaultDescription ||
      "Suchora - Essence of the Noir. Luxury fragrances crafted for those who dare to stand apart.",
    keywords: [
      "Suchora",
      "luxury perfume",
      "eau de parfum",
      "fragrance",
      "noir collection",
    ],
    authors: [{ name: config.brand.name || "Suchora Parfums" }],
    openGraph: {
      title:
        config.seo.defaultTitle ||
        "Suchora - Luxury Fragrances | Essence of the Noir",
      description:
        config.seo.defaultDescription ||
        "Discover Suchora's signature collection of luxury fragrances.",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      site: "@SuchoraParfums",
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteConfig = await getServerSiteConfig();

  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${playfair.variable} ${cormorant.variable} ${karla.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <Providers initialSiteConfig={siteConfig}>
          <ViewTransition>{children}</ViewTransition>
        </Providers>
      </body>
    </html>
  );
}
