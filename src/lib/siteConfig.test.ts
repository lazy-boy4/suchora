import { describe, expect, it } from "bun:test";
import { defaultSiteConfig, siteConfigSchema } from "@/lib/siteConfig";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

describe("SiteConfig Bangladesh defaults and server fallback", () => {
  it("validates defaultSiteConfig with Bangladesh commerce defaults and nullable rates", () => {
    const parsed = siteConfigSchema.safeParse(defaultSiteConfig);
    expect(parsed.success).toBe(true);
    expect(defaultSiteConfig.commerce.countryCode).toBe("BD");
    expect(defaultSiteConfig.commerce.countryName).toBe("Bangladesh");
    expect(defaultSiteConfig.commerce.currencyCode).toBe("BDT");
    expect(defaultSiteConfig.commerce.currencySymbol).toBe("৳");
    expect(defaultSiteConfig.commerce.taxRatePercent).toBeNull();
    expect(defaultSiteConfig.commerce.shipping.freeShippingThreshold).toBeNull();
    expect(defaultSiteConfig.commerce.paymentMethods.cashOnDelivery.fee).toBeNull();
  });

  it("rejects non-BD currency or country overrides", () => {
    const invalid = {
      ...defaultSiteConfig,
      commerce: {
        ...defaultSiteConfig.commerce,
        currencyCode: "USD",
      },
    };
    expect(siteConfigSchema.safeParse(invalid).success).toBe(false);
  });

  it("falls back cleanly to defaultSiteConfig when DATABASE_URL is unset", async () => {
    const previousUrl = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      const cfg = await getServerSiteConfig();
      expect(cfg.commerce.countryCode).toBe("BD");
      expect(cfg.commerce.shipping.zones.length).toBeGreaterThanOrEqual(3);
    } finally {
      if (previousUrl !== undefined) {
        process.env.DATABASE_URL = previousUrl;
      }
    }
  });
});
