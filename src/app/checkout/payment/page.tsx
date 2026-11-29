import { redirect } from "next/navigation";
import { CheckoutPaymentClient } from "@/components/checkout/CheckoutPaymentClient";
import { readCheckoutShippingDraft } from "@/lib/checkoutSession";

export const dynamic = "force-dynamic";

export default async function CheckoutPaymentPage() {
  const shippingDraft = await readCheckoutShippingDraft();
  if (!shippingDraft) {
    redirect("/checkout/shipping");
  }

  return <CheckoutPaymentClient shippingDraft={shippingDraft} />;
}
