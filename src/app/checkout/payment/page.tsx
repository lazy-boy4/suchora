import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckoutPaymentClient } from "@/components/checkout/CheckoutPaymentClient";
import { readCheckoutShippingDraft } from "@/lib/checkoutSession";

async function CheckoutPaymentLoader() {
  const shippingDraft = await readCheckoutShippingDraft();
  if (!shippingDraft) {
    redirect("/checkout/shipping");
  }

  return <CheckoutPaymentClient shippingDraft={shippingDraft} />;
}

export default function CheckoutPaymentPage() {
  return (
    <Suspense fallback={<div className="dark min-h-screen bg-background" />}>
      <CheckoutPaymentLoader />
    </Suspense>
  );
}
