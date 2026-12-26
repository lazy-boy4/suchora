import crypto from "node:crypto";
import { and, desc, eq, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  analyticsEvents,
  cartItems,
  carts,
  customerProfiles,
  discounts,
  orderEvents,
  orderItems,
  orders,
  productImages,
  products,
  productVariants,
  requireDb,
  storeSettings,
} from "@/db";
import {
  assertAllowedOrigin,
  buildMeta,
  fail,
  getClientIp,
  handleApiError,
  ok,
  parsePagination,
} from "@/lib/api";
import {
  getSessionUser,
  hashToken,
  ORDER_RECEIPT_COOKIE_NAME,
  requireAuth,
  signOrderReceiptToken,
} from "@/lib/auth";
import {
  clearCheckoutShippingCookie,
  readCheckoutShippingDraft,
  toShippingAddressJson,
} from "@/lib/checkoutSession";
import {
  calculateOrderTotals,
  findShippingZone,
  validatePaymentMethodAvailability,
  type DiscountRule,
} from "@/lib/commerce";
import { sendTransactionalEmail } from "@/lib/email";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";
import { getServerSiteConfig } from "@/lib/siteConfigServer";
import { shippingSchema } from "@/lib/validations";

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().optional().nullable(),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1)
    .max(20)
    .optional(),
  shipping: shippingSchema.optional(),
  shippingZoneId: z.string().max(100).optional(),
  paymentMethod: z.enum([
    "cod",
    "bkash",
    "nagad",
    "rocket",
    "upay",
    "uddoktaPay",
    "card",
    "mobile",
  ]),
  discountCode: z.string().trim().max(50).optional(),
  customerNotes: z.string().trim().max(1000).optional(),
});

class OrderTxError extends Error {
  constructor(public response: NextResponse) {
    super("Order transaction aborted");
  }
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `SUC-${year}-${suffix}`;
}

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const { page, perPage, offset } = parsePagination(
      request.nextUrl.searchParams,
      10
    );

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(orders)
      .where(eq(orders.customerId, user.id));

    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.customerId, user.id))
      .orderBy(desc(orders.createdAt))
      .limit(perPage)
      .offset(offset);

    const orderIds = rows.map((r) => r.id);
    const itemsByOrder = new Map<string, (typeof orderItems.$inferSelect)[]>();
    if (orderIds.length > 0) {
      const allItems = await db
        .select()
        .from(orderItems)
        .where(inArray(orderItems.orderId, orderIds));
      for (const item of allItems) {
        const list = itemsByOrder.get(item.orderId) ?? [];
        list.push(item);
        itemsByOrder.set(item.orderId, list);
      }
    }

    const data = rows.map((row) => ({
      id: row.id,
      orderNumber: row.orderNumber,
      status: row.status,
      paymentStatus: row.paymentStatus,
      paymentMethod: row.paymentMethod,
      subtotal: Number(row.subtotal),
      shippingCost: Number(row.shippingCost),
      taxAmount: Number(row.taxAmount),
      discountAmount: Number(row.discountAmount),
      total: Number(row.total),
      currency: row.currency,
      createdAt: row.createdAt.toISOString(),
      items: (itemsByOrder.get(row.id) ?? []).map((item) => ({
        id: item.id,
        name: item.productName,
        variant: item.variantName,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
        imageUrl: item.imageUrl,
      })),
    }));

    return ok(data, buildMeta(page, perPage, total));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`orders:create:${ip}`, {
    limit: 20,
    windowMs: 15 * 60_000,
  });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = createOrderSchema.parse(raw);
    const sessionUser = await getSessionUser(request);
    const cookieDraft = await readCheckoutShippingDraft(request);
    const shippingData = parsed.shipping ?? cookieDraft;
    if (!shippingData) {
      return fail(
        "SHIPPING_REQUIRED",
        "Shipping information is required before placing an order.",
        400
      );
    }

    const siteConfig = await getServerSiteConfig();
    let configuredProviders: Set<string> | undefined;
    if (parsed.paymentMethod !== "cod") {
      const [stored] = await db
        .select({ value: storeSettings.value })
        .from(storeSettings)
        .where(eq(storeSettings.key, "payment_providers"))
        .limit(1);
      configuredProviders = new Set(
        Array.isArray(stored?.value)
          ? (
              stored.value as Array<{
                id?: string;
                enabled?: boolean;
                configured?: boolean;
              }>
            )
              .filter(
                (p) => p.enabled && p.configured && typeof p.id === "string"
              )
              .map((p) => p.id!)
          : []
      );
      const earlyCheck = validatePaymentMethodAvailability(
        siteConfig,
        parsed.paymentMethod,
        0,
        shippingData.city,
        configuredProviders
      );
      if (!earlyCheck.allowed) {
        return fail(
          earlyCheck.code ?? "PAYMENT_METHOD_UNAVAILABLE",
          earlyCheck.reason ??
            "Selected payment method is not currently available.",
          400
        );
      }
    }
    const zoneId = parsed.shippingZoneId ?? cookieDraft?.shippingZoneId;
    const discountCodeInput = (parsed.discountCode ?? cookieDraft?.discountCode)
      ?.trim()
      .toUpperCase();

    const createdOrder = await db.transaction(async (tx) => {
      let requestedItems = parsed.items;
      let userCartId: string | null = null;

      if (sessionUser) {
        const [userCart] = await tx
          .select({ id: carts.id })
          .from(carts)
          .where(eq(carts.userId, sessionUser.id))
          .limit(1);
        userCartId = userCart?.id ?? null;

        if (!requestedItems && userCartId) {
          const dbCartItems = await tx
            .select()
            .from(cartItems)
            .where(eq(cartItems.cartId, userCartId));
          requestedItems = dbCartItems.map((ci) => ({
            productId: ci.productId,
            variantId: ci.variantId,
            quantity: ci.quantity,
          }));
        }
      }

      if (!requestedItems || requestedItems.length === 0) {
        return { error: fail("EMPTY_CART", "Your cart is empty.", 400) };
      }

      const resolvedItems: Array<{
        productId: string;
        variantId: string | null;
        productName: string;
        variantName: string | null;
        sku: string | null;
        imageUrl: string | null;
        quantity: number;
        unitPrice: number;
      }> = [];

      for (const reqItem of requestedItems) {
        const [product] = await tx
          .select()
          .from(products)
          .where(eq(products.id, reqItem.productId))
          .limit(1);

        if (!product || product.status !== "active") {
          return {
            error: fail(
              "PRODUCT_UNAVAILABLE",
              "One or more items in your cart are no longer available.",
              400
            ),
          };
        }

        let variantRow: typeof productVariants.$inferSelect | null = null;
        if (reqItem.variantId) {
          const [v] = await tx
            .select()
            .from(productVariants)
            .where(
              and(
                eq(productVariants.id, reqItem.variantId),
                eq(productVariants.productId, product.id)
              )
            )
            .limit(1);
          if (!v) {
            return {
              error: fail(
                "VARIANT_NOT_FOUND",
                `Selected size for ${product.name} was not found.`,
                400
              ),
            };
          }
          variantRow = v;
        }

        if (product.trackQuantity) {
          const decremented = variantRow
            ? await tx
                .update(productVariants)
                .set({
                  quantity: sql`${productVariants.quantity} - ${reqItem.quantity}`,
                  updatedAt: new Date(),
                })
                .where(
                  and(
                    eq(productVariants.id, variantRow.id),
                    gte(productVariants.quantity, reqItem.quantity)
                  )
                )
                .returning({ id: productVariants.id })
            : await tx
                .update(products)
                .set({
                  quantity: sql`${products.quantity} - ${reqItem.quantity}`,
                  updatedAt: new Date(),
                })
                .where(
                  and(
                    eq(products.id, product.id),
                    gte(products.quantity, reqItem.quantity)
                  )
                )
                .returning({ id: products.id });

          if (decremented.length === 0) {
            throw new OrderTxError(
              fail(
                "INSUFFICIENT_STOCK",
                `Insufficient stock for ${product.name}.`,
                409
              )
            );
          }
        }

        const [primaryImg] = await tx
          .select({ url: productImages.url })
          .from(productImages)
          .where(eq(productImages.productId, product.id))
          .orderBy(desc(productImages.isPrimary), productImages.position)
          .limit(1);

        const unitPrice = Number(variantRow ? variantRow.price : product.price);
        resolvedItems.push({
          productId: product.id,
          variantId: variantRow?.id ?? null,
          productName: product.name,
          variantName:
            variantRow?.name ??
            (product.volumeMl ? `${product.volumeMl}ml` : null),
          sku: variantRow?.sku ?? product.sku,
          imageUrl: primaryImg?.url ?? null,
          quantity: reqItem.quantity,
          unitPrice,
        });
      }

      const rawSubtotal = resolvedItems.reduce(
        (sum, i) => sum + i.unitPrice * i.quantity,
        0
      );

      const paymentCheck = validatePaymentMethodAvailability(
        siteConfig,
        parsed.paymentMethod,
        rawSubtotal,
        shippingData.city,
        configuredProviders
      );
      if (!paymentCheck.allowed) {
        throw new OrderTxError(
          fail(
            paymentCheck.code ?? "PAYMENT_METHOD_UNAVAILABLE",
            paymentCheck.reason ??
              "Selected payment method is not currently available.",
            400
          )
        );
      }

      let appliedDiscount: DiscountRule | null = null;
      let discountIdToIncrement: string | null = null;

      if (discountCodeInput) {
        const [discountRow] = await tx
          .select()
          .from(discounts)
          .where(eq(discounts.code, discountCodeInput))
          .limit(1);

        const now = new Date();
        if (
          !discountRow ||
          !discountRow.isActive ||
          (discountRow.startsAt && discountRow.startsAt > now) ||
          (discountRow.expiresAt && discountRow.expiresAt < now) ||
          (discountRow.maximumUses !== null &&
            discountRow.currentUses >= discountRow.maximumUses)
        ) {
          return {
            error: fail(
              "INVALID_DISCOUNT",
              "Discount code is invalid or expired.",
              400
            ),
          };
        }

        const minPurchase = discountRow.minimumPurchase
          ? Number(discountRow.minimumPurchase)
          : null;
        if (minPurchase !== null && rawSubtotal < minPurchase) {
          return {
            error: fail(
              "DISCOUNT_MINIMUM_NOT_MET",
              `Minimum order of ৳${minPurchase} required for code ${discountRow.code}.`,
              400
            ),
          };
        }

        appliedDiscount = {
          code: discountRow.code,
          type: discountRow.type,
          value: Number(discountRow.value),
          minimumPurchase: minPurchase,
        };
        discountIdToIncrement = discountRow.id;
      }

      const totals = calculateOrderTotals({
        items: resolvedItems,
        siteConfig,
        shippingZoneId: zoneId,
        shippingRegion: shippingData.city,
        paymentMethod: parsed.paymentMethod,
        discount: appliedDiscount,
      });

      const zone = findShippingZone(siteConfig, zoneId, shippingData.city);
      const orderNumber = generateOrderNumber();
      const rawReceiptSecret = crypto.randomBytes(24).toString("hex");

      const [insertedOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          customerId: sessionUser?.id ?? null,
          customerEmail: shippingData.email.toLowerCase(),
          customerPhone: shippingData.phone || null,
          shippingAddress: toShippingAddressJson(shippingData),
          subtotal: totals.subtotal.toFixed(2),
          shippingCost: (totals.shippingCost + totals.codFee).toFixed(2),
          taxAmount: totals.taxAmount.toFixed(2),
          discountAmount: totals.discountAmount.toFixed(2),
          total: totals.total.toFixed(2),
          currency: siteConfig.commerce.currencyCode,
          status: "pending",
          paymentStatus: "pending",
          paymentMethod: parsed.paymentMethod,
          shippingMethod: zone?.name ?? "Standard Delivery",
          discountCode: appliedDiscount?.code ?? null,
          customerNotes: parsed.customerNotes || null,
          receiptTokenHash: hashToken(rawReceiptSecret),
        })
        .returning();

      await tx.insert(orderItems).values(
        resolvedItems.map((item) => ({
          orderId: insertedOrder.id,
          productId: item.productId,
          variantId: item.variantId,
          productName: item.productName,
          variantName: item.variantName,
          sku: item.sku,
          imageUrl: item.imageUrl,
          quantity: item.quantity,
          unitPrice: item.unitPrice.toFixed(2),
          totalPrice: (item.unitPrice * item.quantity).toFixed(2),
        }))
      );

      await tx.insert(orderEvents).values({
        orderId: insertedOrder.id,
        eventType: "order_created",
        description: `Order placed via ${parsed.paymentMethod.toUpperCase()}`,
        createdBy: sessionUser?.id ?? null,
      });

      if (discountIdToIncrement) {
        const claimedDiscount = await tx
          .update(discounts)
          .set({
            currentUses: sql`${discounts.currentUses} + 1`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(discounts.id, discountIdToIncrement),
              or(
                isNull(discounts.maximumUses),
                lt(discounts.currentUses, discounts.maximumUses)
              )
            )
          )
          .returning({ id: discounts.id });

        if (claimedDiscount.length === 0) {
          throw new OrderTxError(
            fail(
              "INVALID_DISCOUNT",
              "Discount code usage limit has been reached.",
              400
            )
          );
        }
      }

      if (userCartId) {
        await tx.delete(cartItems).where(eq(cartItems.cartId, userCartId));
      }

      if (sessionUser) {
        const totalDecimal = totals.total.toFixed(2);
        await tx
          .insert(customerProfiles)
          .values({
            userId: sessionUser.id,
            totalOrders: 1,
            totalSpent: totalDecimal,
            averageOrderValue: totalDecimal,
          })
          .onConflictDoUpdate({
            target: customerProfiles.userId,
            set: {
              totalOrders: sql`${customerProfiles.totalOrders} + 1`,
              totalSpent: sql`${customerProfiles.totalSpent} + ${totalDecimal}::numeric`,
              averageOrderValue: sql`(${customerProfiles.totalSpent} + ${totalDecimal}::numeric) / (${customerProfiles.totalOrders} + 1)`,
              updatedAt: new Date(),
            },
          });
      }

      await tx.insert(analyticsEvents).values({
        eventType: "purchase",
        userId: sessionUser?.id ?? null,
        orderId: insertedOrder.id,
        page: "/checkout/payment",
        country: shippingData.country,
        city: shippingData.city,
        metadata: {
          total: totals.total,
          currency: siteConfig.commerce.currencyCode,
        },
      });

      return {
        order: {
          id: insertedOrder.id,
          orderNumber: insertedOrder.orderNumber,
          customerEmail: insertedOrder.customerEmail,
          total: totals.total,
          currency: insertedOrder.currency,
          status: insertedOrder.status,
          paymentMethod: insertedOrder.paymentMethod,
        },
      };
    });

    if ("error" in createdOrder && createdOrder.error) {
      return createdOrder.error;
    }

    const order = createdOrder.order;
    const receiptJwt = await signOrderReceiptToken(
      order.id,
      order.customerEmail
    );

    await sendTransactionalEmail({
      to: order.customerEmail,
      subject: `Suchora Order Confirmed — ${order.orderNumber}`,
      text: `Thank you for your Suchora order ${order.orderNumber}. Total: ৳${order.total}.`,
    });

    const response = ok({ order }, undefined, 201);
    clearCheckoutShippingCookie(response);
    response.cookies.set(ORDER_RECEIPT_COOKIE_NAME, receiptJwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    if (error instanceof OrderTxError) {
      return error.response;
    }
    return handleApiError(error);
  }
}
