import { describe, expect, it } from "bun:test";
import {
  calculateOrderTotals,
  validateCodEligibility,
  validatePaymentMethodAvailability,
} from "@/lib/commerce";
import { defaultSiteConfig, type SiteConfig } from "@/lib/siteConfig";

function makeConfiguredSiteConfig(): SiteConfig {
  return {
    ...defaultSiteConfig,
    commerce: {
      ...defaultSiteConfig.commerce,
      taxRatePercent: 5,
      paymentMethods: {
        ...defaultSiteConfig.commerce.paymentMethods,
        cashOnDelivery: {
          enabled: true,
          fee: 30,
          minimumOrder: 500,
          maximumOrder: 20000,
          restrictedAreas: ["Teknaf"],
        },
      },
      shipping: {
        freeShippingThreshold: 15000,
        zones: [
          {
            id: "dhaka-metro",
            name: "Dhaka Metro",
            regions: ["Dhaka Metro", "Dhaka"],
            deliveryFee: 80,
            freeShippingThreshold: 10000,
            estimatedDays: "1-2 days",
            enabled: true,
          },
          {
            id: "outside-dhaka",
            name: "Outside Dhaka",
            regions: ["Chittagong"],
            deliveryFee: 150,
            freeShippingThreshold: null,
            estimatedDays: "3-5 days",
            enabled: true,
          },
        ],
        carriers: ["Steadfast"],
      },
    },
  };
}

describe("calculateOrderTotals", () => {
  it("preserves null tax, shipping, and COD rates as zero until configured", () => {
    const res = calculateOrderTotals({
      items: [{ unitPrice: 4500, quantity: 2 }],
      siteConfig: defaultSiteConfig,
      shippingZoneId: "dhaka-metro",
      paymentMethod: "cod",
    });

    expect(res.subtotal).toBe(9000);
    expect(res.shippingConfigured).toBe(false);
    expect(res.shippingCost).toBe(0);
    expect(res.taxConfigured).toBe(false);
    expect(res.taxAmount).toBe(0);
    expect(res.codFee).toBe(0);
    expect(res.total).toBe(9000);
  });

  it("computes zone shipping, COD fee, percentage discount, and BDT tax", () => {
    const cfg = makeConfiguredSiteConfig();
    const res = calculateOrderTotals({
      items: [{ unitPrice: 5000, quantity: 1 }],
      siteConfig: cfg,
      shippingRegion: "Dhaka",
      paymentMethod: "cod",
      discount: {
        code: "EID10",
        type: "percentage",
        value: 10,
        minimumPurchase: 2000,
      },
    });

    expect(res.subtotal).toBe(5000);
    expect(res.discountAmount).toBe(500);
    expect(res.shippingConfigured).toBe(true);
    expect(res.shippingCost).toBe(80);
    expect(res.codFee).toBe(30);
    expect(res.taxConfigured).toBe(true);
    expect(res.taxAmount).toBe(225); // 5% of (5000 - 500)
    expect(res.total).toBe(4500 + 80 + 30 + 225);
  });

  it("applies free shipping threshold and free_shipping discount", () => {
    const cfg = makeConfiguredSiteConfig();
    const overThreshold = calculateOrderTotals({
      items: [{ unitPrice: 12000, quantity: 1 }],
      siteConfig: cfg,
      shippingZoneId: "dhaka-metro",
    });
    expect(overThreshold.shippingCost).toBe(0);

    const promoFree = calculateOrderTotals({
      items: [{ unitPrice: 3000, quantity: 1 }],
      siteConfig: cfg,
      shippingZoneId: "outside-dhaka",
      discount: {
        code: "FREESHIP",
        type: "free_shipping",
        value: 0,
        minimumPurchase: null,
      },
    });
    expect(promoFree.shippingCost).toBe(0);
  });

  it("enforces COD minimum, maximum, and restricted area rules", () => {
    const cfg = makeConfiguredSiteConfig();
    expect(validateCodEligibility(cfg, 300, "Dhaka").allowed).toBe(false);
    expect(validateCodEligibility(cfg, 25000, "Dhaka").allowed).toBe(false);
    expect(validateCodEligibility(cfg, 2000, "Teknaf").allowed).toBe(false);
    expect(validateCodEligibility(cfg, 2000, "Dhaka").allowed).toBe(true);
  });

  it("allows only enabled and configured payment methods and rejects card/mobile", () => {
    const cfg = makeConfiguredSiteConfig();
    expect(
      validatePaymentMethodAvailability(cfg, "cod", 2000, "Dhaka").allowed
    ).toBe(true);
    expect(
      validatePaymentMethodAvailability(cfg, "card", 2000, "Dhaka").allowed
    ).toBe(false);
    expect(
      validatePaymentMethodAvailability(cfg, "mobile", 2000, "Dhaka").allowed
    ).toBe(false);
    expect(
      validatePaymentMethodAvailability(cfg, "bkash", 2000, "Dhaka").allowed
    ).toBe(false);

    const withBkash = {
      ...cfg,
      commerce: {
        ...cfg.commerce,
        paymentMethods: { ...cfg.commerce.paymentMethods, bkash: true },
      },
    };
    expect(
      validatePaymentMethodAvailability(
        withBkash,
        "bkash",
        2000,
        "Dhaka",
        new Set()
      ).allowed
    ).toBe(false);
    expect(
      validatePaymentMethodAvailability(
        withBkash,
        "bkash",
        2000,
        "Dhaka",
        new Set(["bkash"])
      ).allowed
    ).toBe(true);
  });
});
