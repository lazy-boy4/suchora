import type { SiteConfig } from "@/lib/siteConfig";

export interface CommerceLineItem {
  unitPrice: number;
  quantity: number;
  productId?: string;
}

export interface DiscountRule {
  code: string;
  type: "percentage" | "fixed_amount" | "free_shipping";
  value: number;
  minimumPurchase: number | null;
}

export interface OrderTotalsInput {
  items: CommerceLineItem[];
  siteConfig: SiteConfig;
  shippingZoneId?: string | null;
  shippingRegion?: string | null;
  paymentMethod?: string | null;
  discount?: DiscountRule | null;
}

export interface OrderTotalsResult {
  subtotal: number;
  shippingCost: number;
  shippingConfigured: boolean;
  codFee: number;
  taxAmount: number;
  taxConfigured: boolean;
  discountAmount: number;
  total: number;
  appliedZoneName: string | null;
}

export function roundBDT(amount: number): number {
  return Math.max(0, Math.round(amount * 100) / 100);
}

export function findShippingZone(
  siteConfig: SiteConfig,
  zoneId?: string | null,
  region?: string | null
) {
  const enabledZones = siteConfig.commerce.shipping.zones.filter(
    (z) => z.enabled
  );
  if (zoneId) {
    const byId = enabledZones.find((z) => z.id === zoneId);
    if (byId) return byId;
  }
  if (region) {
    const needle = region.trim().toLowerCase();
    const byRegion = enabledZones.find(
      (z) =>
        z.name.toLowerCase() === needle ||
        z.regions.some((r) => r.toLowerCase() === needle)
    );
    if (byRegion) return byRegion;
  }
  return enabledZones[0] ?? null;
}

export function validateCodEligibility(
  siteConfig: SiteConfig,
  subtotal: number,
  area?: string | null
): { allowed: boolean; reason?: string } {
  const cod = siteConfig.commerce.paymentMethods.cashOnDelivery;
  if (!cod.enabled) {
    return {
      allowed: false,
      reason: "Cash on delivery is currently disabled.",
    };
  }
  if (cod.minimumOrder !== null && subtotal < cod.minimumOrder) {
    return {
      allowed: false,
      reason: `Cash on delivery requires a minimum order of ৳${cod.minimumOrder}.`,
    };
  }
  if (cod.maximumOrder !== null && subtotal > cod.maximumOrder) {
    return {
      allowed: false,
      reason: `Cash on delivery is limited to orders up to ৳${cod.maximumOrder}.`,
    };
  }
  if (area) {
    const needle = area.trim().toLowerCase();
    const restricted = cod.restrictedAreas.some(
      (r) => r.trim().toLowerCase() === needle
    );
    if (restricted) {
      return {
        allowed: false,
        reason: `Cash on delivery is not available in ${area}.`,
      };
    }
  }
  return { allowed: true };
}

const WALLET_KEY_MAP: Record<
  string,
  keyof SiteConfig["commerce"]["paymentMethods"]
> = {
  bkash: "bkash",
  nagad: "nagad",
  rocket: "rocket",
  upay: "upay",
  uddoktaPay: "uddoktaPay",
};

export function validatePaymentMethodAvailability(
  siteConfig: SiteConfig,
  method: string,
  subtotal: number,
  area?: string | null,
  configuredProviders?: ReadonlySet<string>
): {
  allowed: boolean;
  code?: "COD_UNAVAILABLE" | "PAYMENT_METHOD_UNAVAILABLE";
  reason?: string;
} {
  if (method === "cod") {
    const cod = validateCodEligibility(siteConfig, subtotal, area);
    return cod.allowed
      ? { allowed: true }
      : { allowed: false, code: "COD_UNAVAILABLE", reason: cod.reason };
  }

  const configKey = WALLET_KEY_MAP[method];
  if (!configKey || configKey === "cashOnDelivery") {
    return {
      allowed: false,
      code: "PAYMENT_METHOD_UNAVAILABLE",
      reason: "Selected payment method is not currently available.",
    };
  }

  if (!siteConfig.commerce.paymentMethods[configKey]) {
    return {
      allowed: false,
      code: "PAYMENT_METHOD_UNAVAILABLE",
      reason: "Selected payment method is not enabled.",
    };
  }

  const providerId = method === "uddoktaPay" ? "uddoktapay" : method;
  if (configuredProviders && !configuredProviders.has(providerId)) {
    return {
      allowed: false,
      code: "PAYMENT_METHOD_UNAVAILABLE",
      reason: "Selected payment method is not configured yet.",
    };
  }

  return { allowed: true };
}

/**
 * Authoritative BDT order totals calculator shared by client summary and server checkout.
 * Never fabricates unknown rates: null tax/shipping/COD values evaluate to 0 until configured.
 */
export function calculateOrderTotals(
  input: OrderTotalsInput
): OrderTotalsResult {
  const subtotal = roundBDT(
    input.items.reduce(
      (sum, item) =>
        sum +
        Math.max(0, item.unitPrice) * Math.max(0, Math.floor(item.quantity)),
      0
    )
  );

  const zone = findShippingZone(
    input.siteConfig,
    input.shippingZoneId,
    input.shippingRegion
  );
  const storeFreeThreshold =
    input.siteConfig.commerce.shipping.freeShippingThreshold;
  const zoneFreeThreshold = zone?.freeShippingThreshold ?? storeFreeThreshold;
  const zoneFee = zone?.deliveryFee ?? null;

  const shippingConfigured = zoneFee !== null;
  let shippingCost = 0;
  if (subtotal > 0 && zoneFee !== null) {
    const qualifiesFree =
      zoneFreeThreshold !== null && subtotal >= zoneFreeThreshold;
    shippingCost = qualifiesFree ? 0 : roundBDT(zoneFee);
  }

  let discountAmount = 0;
  if (input.discount && subtotal > 0) {
    const meetsMin =
      input.discount.minimumPurchase === null ||
      subtotal >= input.discount.minimumPurchase;
    if (meetsMin) {
      if (input.discount.type === "percentage") {
        discountAmount = roundBDT(
          (subtotal * Math.min(100, Math.max(0, input.discount.value))) / 100
        );
      } else if (input.discount.type === "fixed_amount") {
        discountAmount = roundBDT(
          Math.min(subtotal, Math.max(0, input.discount.value))
        );
      } else if (input.discount.type === "free_shipping") {
        shippingCost = 0;
      }
    }
  }

  const codFee =
    input.paymentMethod === "cod" &&
    input.siteConfig.commerce.paymentMethods.cashOnDelivery.enabled &&
    input.siteConfig.commerce.paymentMethods.cashOnDelivery.fee !== null &&
    subtotal > 0
      ? roundBDT(input.siteConfig.commerce.paymentMethods.cashOnDelivery.fee)
      : 0;

  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxRate = input.siteConfig.commerce.taxRatePercent;
  const taxConfigured = taxRate !== null;
  const taxAmount =
    taxRate !== null && taxableBase > 0
      ? roundBDT((taxableBase * taxRate) / 100)
      : 0;

  const total = roundBDT(taxableBase + shippingCost + codFee + taxAmount);

  return {
    subtotal,
    shippingCost,
    shippingConfigured,
    codFee,
    taxAmount,
    taxConfigured,
    discountAmount,
    total,
    appliedZoneName: zone?.name ?? null,
  };
}
