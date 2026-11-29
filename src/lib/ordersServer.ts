import { desc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getDb, orderEvents, orderItems, orders } from "@/db";
import {
  getSessionUser,
  ORDER_RECEIPT_COOKIE_NAME,
  verifyOrderReceiptToken,
  type AuthUser,
} from "@/lib/auth";

export interface SerializedOrderItem {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  variantName: string | null;
  sku: string | null;
  imageUrl: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface SerializedOrderEvent {
  id: string;
  eventType: string;
  description: string | null;
  createdAt: string;
}

export interface SerializedOrder {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customerEmail: string;
  customerPhone: string | null;
  shippingAddress: Record<string, string>;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  currency: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  shippingMethod: string | null;
  deliveryProvider: string | null;
  trackingNumber: string | null;
  discountCode: string | null;
  createdAt: string;
  items: SerializedOrderItem[];
  events: SerializedOrderEvent[];
}

export async function getAuthorizedOrderById(
  orderId: string,
  request?: NextRequest,
): Promise<{ order: SerializedOrder | null; forbidden: boolean }> {
  const db = getDb();
  if (!db) return { order: null, forbidden: false };

  const [orderRow] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!orderRow) return { order: null, forbidden: false };

  const user: AuthUser | null = await getSessionUser(request);
  const isAdmin =
    user !== null && (user.role === "owner" || user.role === "manager" || user.role === "staff");
  const isOwner = user !== null && orderRow.customerId === user.id;

  let hasReceiptAccess = false;
  if (!isAdmin && !isOwner) {
    let receiptToken: string | undefined;
    if (request) {
      receiptToken = request.cookies.get(ORDER_RECEIPT_COOKIE_NAME)?.value;
    } else {
      const cookieStore = await cookies();
      receiptToken = cookieStore.get(ORDER_RECEIPT_COOKIE_NAME)?.value;
    }
    if (receiptToken) {
      const verified = await verifyOrderReceiptToken(receiptToken);
      if (
        verified &&
        verified.orderId === orderRow.id &&
        verified.email === orderRow.customerEmail.toLowerCase()
      ) {
        hasReceiptAccess = true;
      }
    }
  }

  if (!isAdmin && !isOwner && !hasReceiptAccess) {
    return { order: null, forbidden: true };
  }

  const [itemsRows, eventRows] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, orderRow.id)),
    db
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, orderRow.id))
      .orderBy(desc(orderEvents.createdAt)),
  ]);

  return {
    forbidden: false,
    order: {
      id: orderRow.id,
      orderNumber: orderRow.orderNumber,
      customerId: orderRow.customerId,
      customerEmail: orderRow.customerEmail,
      customerPhone: orderRow.customerPhone,
      shippingAddress: orderRow.shippingAddress,
      subtotal: Number(orderRow.subtotal),
      shippingCost: Number(orderRow.shippingCost),
      taxAmount: Number(orderRow.taxAmount),
      discountAmount: Number(orderRow.discountAmount),
      total: Number(orderRow.total),
      currency: orderRow.currency,
      status: orderRow.status,
      paymentStatus: orderRow.paymentStatus,
      paymentMethod: orderRow.paymentMethod,
      shippingMethod: orderRow.shippingMethod,
      deliveryProvider: orderRow.deliveryProvider,
      trackingNumber: orderRow.trackingNumber,
      discountCode: orderRow.discountCode,
      createdAt: orderRow.createdAt.toISOString(),
      items: itemsRows.map((item) => ({
        id: item.id,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        variantName: item.variantName,
        sku: item.sku,
        imageUrl: item.imageUrl,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
      })),
      events: eventRows.map((ev) => ({
        id: ev.id,
        eventType: ev.eventType,
        description: ev.description,
        createdAt: ev.createdAt.toISOString(),
      })),
    },
  };
}
