import { NextRequest } from "next/server";
import { fail, handleApiError, ok } from "@/lib/api";
import { getAuthorizedOrderById } from "@/lib/ordersServer";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { order, forbidden } = await getAuthorizedOrderById(id, request);

    if (forbidden) {
      return fail("FORBIDDEN", "You do not have access to this order.", 403);
    }
    if (!order) {
      return fail("NOT_FOUND", "Order not found.", 404);
    }

    return ok({ order });
  } catch (error) {
    return handleApiError(error);
  }
}
