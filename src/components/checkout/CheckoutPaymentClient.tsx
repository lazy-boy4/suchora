"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreditCard, Smartphone, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCart } from "@/contexts/CartContext";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { useToast } from "@/hooks/use-toast";
import type { CheckoutShippingDraft } from "@/lib/checkoutSession";
import { calculateOrderTotals, validateCodEligibility } from "@/lib/commerce";
import { formatBDT } from "@/lib/utils";
import { paymentSchema, type PaymentFormData } from "@/lib/validations";

export function CheckoutPaymentClient({
  shippingDraft,
}: {
  shippingDraft: CheckoutShippingDraft;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { items, clearCart } = useCart();
  const { config } = useSiteConfig();

  const pm = config.commerce.paymentMethods;
  const availableMobileMethods = [
    pm.bkash ? { id: "bkash" as const, label: "BKASH" } : null,
    pm.nagad ? { id: "nagad" as const, label: "NAGAD" } : null,
    pm.rocket ? { id: "rocket" as const, label: "ROCKET (DBBL)" } : null,
    pm.upay ? { id: "upay" as const, label: "UPAY" } : null,
    pm.uddoktaPay ? { id: "uddoktaPay" as const, label: "UDDOKTA PAY" } : null,
  ].filter(
    (
      x
    ): x is {
      id: "bkash" | "nagad" | "rocket" | "upay" | "uddoktaPay";
      label: string;
    } => Boolean(x)
  );

  const defaultMethod: PaymentFormData["paymentMethod"] = pm.cashOnDelivery
    .enabled
    ? "cod"
    : (availableMobileMethods[0]?.id ?? "mobile");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentFormData["paymentMethod"]>(defaultMethod);
  const [discountInput, setDiscountInput] = useState(
    shippingDraft.discountCode ?? ""
  );

  const form = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paymentMethod: defaultMethod,
      cardNumber: "",
      cardExpiry: "",
      cardCvc: "",
      cardName: "",
    },
  });

  const totals = calculateOrderTotals({
    items: items.map((i) => ({
      unitPrice: i.price,
      quantity: i.quantity,
      productId: i.productId,
    })),
    siteConfig: config,
    shippingZoneId: shippingDraft.shippingZoneId,
    shippingRegion: shippingDraft.city,
    paymentMethod,
  });

  const codCheck = validateCodEligibility(
    config,
    totals.subtotal,
    shippingDraft.city
  );

  const onSubmit = async () => {
    const orderItems = items.filter((i) => i.productId);
    if (orderItems.length === 0) {
      toast({
        title: "No orderable catalog items",
        description:
          "Your bag must contain active catalog items before placing an order.",
        variant: "destructive",
      });
      return;
    }

    if (paymentMethod === "cod" && !codCheck.allowed) {
      toast({
        title: "Cash on delivery unavailable",
        description: codCheck.reason,
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items: orderItems.map((i) => ({
            productId: i.productId!,
            variantId: i.variantId ?? null,
            quantity: i.quantity,
          })),
          shipping: shippingDraft,
          shippingZoneId: shippingDraft.shippingZoneId,
          paymentMethod,
          discountCode: discountInput.trim() || undefined,
        }),
      });

      const body = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        data?: { order?: { id: string; orderNumber: string } };
        error?: { message?: string };
      };

      if (!res.ok || !body.success || !body.data?.order) {
        toast({
          title: "Order failed",
          description:
            body.error?.message ||
            "Please try again or choose another payment method.",
          variant: "destructive",
        });
        return;
      }

      clearCart();
      toast({
        title: "Order placed successfully",
        description: `Order #${body.data.order.orderNumber} confirmed.`,
      });
      router.push(`/checkout/confirmation/${body.data.order.id}`);
    } catch {
      toast({
        title: "Payment failed",
        description: "Please try again or use a different payment method.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="dark min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-3 font-display text-2xl tracking-widest"
          >
            <Image
              src={
                config.brand.logoDarkUrl ||
                config.brand.logoUrl ||
                "/images/suchora-logo.webp"
              }
              alt={config.brand.logoAlt || "Suchora"}
              width={36}
              height={36}
              priority
              className="h-9 w-9 shrink-0 object-contain"
            />
            <span>{(config.brand.name || "Suchora").toUpperCase()}</span>
          </Link>
          <nav
            aria-label="Checkout shortcuts"
            className="hidden md:flex items-center gap-8"
          >
            <Link
              href="/shop"
              className="text-sm tracking-wide hover:text-primary transition-colors"
            >
              SHOP
            </Link>
            <Link
              href="/story"
              className="text-sm tracking-wide hover:text-primary transition-colors"
            >
              ABOUT
            </Link>
            <Link
              href="/contact"
              className="text-sm tracking-wide hover:text-primary transition-colors"
            >
              CONTACT
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 lg:py-12">
        <nav
          className="flex items-center justify-center gap-2 sm:gap-4 mb-12 animate-reveal"
          aria-label="Checkout progress"
        >
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full border border-bronze/40 text-bronze/60 flex items-center justify-center font-serif-display italic text-sm">
              1
            </span>
            <span className="text-xs font-sans-luxury tracking-[0.25em] text-ivory/50 uppercase">
              Shipping
            </span>
          </div>
          <div className="w-6 sm:w-12 h-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full border border-bronze bg-bronze/10 text-bronze flex items-center justify-center font-serif-display italic text-sm">
              2
            </span>
            <span className="text-xs font-sans-luxury tracking-[0.25em] text-bronze uppercase">
              Payment
            </span>
          </div>
          <div className="w-6 sm:w-12 h-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full border border-bronze/30 text-ivory/40 flex items-center justify-center font-serif-display italic text-sm">
              3
            </span>
            <span className="text-xs font-sans-luxury tracking-[0.25em] text-ivory/40 uppercase">
              Confirm
            </span>
          </div>
        </nav>

        <div className="lg:grid lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <h1 className="font-display text-3xl md:text-4xl font-medium mb-8">
              Payment Method
            </h1>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <RadioGroup
                value={paymentMethod}
                onValueChange={(value) => {
                  const method = value as PaymentFormData["paymentMethod"];
                  setPaymentMethod(method);
                  form.setValue("paymentMethod", method);
                }}
                className="space-y-4"
              >
                {pm.cashOnDelivery.enabled && (
                  <div
                    className={`border rounded-sm p-6 transition-colors ${
                      paymentMethod === "cod"
                        ? "border-foreground"
                        : "border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <RadioGroupItem
                          value="cod"
                          id="cod"
                          disabled={!codCheck.allowed}
                        />
                        <label
                          htmlFor="cod"
                          className="text-sm font-medium tracking-wide cursor-pointer"
                        >
                          CASH ON DELIVERY (BDT ৳)
                        </label>
                      </div>
                      <Truck className="h-5 w-5 text-muted-foreground" />
                    </div>
                    {!codCheck.allowed && codCheck.reason && (
                      <p className="text-xs text-destructive mt-2 pl-7">
                        {codCheck.reason}
                      </p>
                    )}
                  </div>
                )}

                {availableMobileMethods.map((m) => (
                  <div
                    key={m.id}
                    className={`border rounded-sm p-6 transition-colors ${
                      paymentMethod === m.id
                        ? "border-foreground"
                        : "border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value={m.id} id={m.id} />
                        <label
                          htmlFor={m.id}
                          className="text-sm font-medium tracking-wide cursor-pointer"
                        >
                          {m.label}
                        </label>
                      </div>
                      <Smartphone className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </div>
                ))}

                <div
                  className={`border rounded-sm p-6 transition-colors ${
                    paymentMethod === "mobile"
                      ? "border-foreground"
                      : "border-border"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="mobile" id="mobile" />
                      <label
                        htmlFor="mobile"
                        className="text-sm font-medium tracking-wide cursor-pointer"
                      >
                        MOBILE BANKING (BKASH / NAGAD)
                      </label>
                    </div>
                    <Smartphone className="h-5 w-5 text-muted-foreground" />
                  </div>
                </div>

                <div
                  className={`border rounded-sm p-6 transition-colors ${
                    paymentMethod === "card"
                      ? "border-foreground"
                      : "border-border"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="card" id="card" />
                      <label
                        htmlFor="card"
                        className="text-sm font-medium tracking-wide cursor-pointer"
                      >
                        CREDIT OR DEBIT CARD (GATEWAY)
                      </label>
                    </div>
                    <CreditCard className="h-5 w-5 text-muted-foreground" />
                  </div>
                </div>
              </RadioGroup>

              <div className="pt-6">
                <Button
                  type="submit"
                  variant="luxury"
                  size="xl"
                  className="w-full"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting
                    ? "PROCESSING..."
                    : "PLACE ORDER"}
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-4">
                  By placing your order, you agree to our{" "}
                  <Link
                    href="/terms"
                    className="underline hover:text-foreground"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="underline hover:text-foreground"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 mt-12 lg:mt-0">
            <div className="bg-card border border-border p-6 lg:p-8 sticky top-8">
              <h2 className="font-display text-xl font-medium mb-6">
                Your Order
              </h2>

              <div className="space-y-4 pb-6 border-b border-border">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="relative w-16 h-20 bg-muted flex-shrink-0 overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 flex justify-between">
                      <div>
                        <h3 className="font-display text-sm font-medium">
                          {item.name}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          {item.size}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Qty: {item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-medium">
                        {formatBDT(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="py-6 border-b border-border">
                <div className="flex gap-2">
                  <Input
                    value={discountInput}
                    onChange={(e) =>
                      setDiscountInput(e.target.value.toUpperCase())
                    }
                    placeholder="Gift card or discount code"
                    className="bg-background border-border flex-1"
                  />
                </div>
              </div>

              <div className="pt-6 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatBDT(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-xs tracking-wide text-muted-foreground">
                    {!totals.shippingConfigured
                      ? "TBD"
                      : totals.shippingCost === 0
                        ? "Free"
                        : formatBDT(totals.shippingCost)}
                  </span>
                </div>
                {totals.codFee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">COD Fee</span>
                    <span>{formatBDT(totals.codFee)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-4 border-t border-border">
                  <span className="font-medium tracking-wide">TOTAL</span>
                  <div className="text-right">
                    <span className="text-xs text-muted-foreground mr-2">
                      BDT
                    </span>
                    <span className="text-xl font-display font-medium">
                      {formatBDT(totals.total)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
