"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { useToast } from "@/hooks/use-toast";
import { calculateOrderTotals, type DiscountRule } from "@/lib/commerce";
import { formatBDT } from "@/lib/utils";
import { shippingSchema, type ShippingFormData } from "@/lib/validations";

export default function CheckoutShippingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const { items, getSubtotal } = useCart();
  const { config } = useSiteConfig();

  const enabledZones = config.commerce.shipping.zones.filter((z) => z.enabled);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    enabledZones[0]?.id ?? ""
  );
  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<DiscountRule | null>(
    null
  );

  const form = useForm<ShippingFormData>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      address: "",
      apartment: "",
      country: "Bangladesh",
      city: "",
      zipCode: "",
      phone: "",
      newsletter: false,
    },
  });

  useEffect(() => {
    if (user) {
      if (!form.getValues("email")) form.setValue("email", user.email);
      if (!form.getValues("firstName") && user.firstName)
        form.setValue("firstName", user.firstName);
      if (!form.getValues("lastName") && user.lastName)
        form.setValue("lastName", user.lastName);
      if (!form.getValues("phone") && user.phone)
        form.setValue("phone", user.phone);
    }
  }, [form, user]);

  useEffect(() => {
    void fetch("/api/checkout/shipping", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          body: {
            data?: {
              shipping?: ShippingFormData & { shippingZoneId?: string };
            };
          } | null
        ) => {
          const draft = body?.data?.shipping;
          if (draft) {
            form.reset(draft);
            if (draft.shippingZoneId) setSelectedZoneId(draft.shippingZoneId);
          }
        }
      )
      .catch(() => undefined);
  }, [form]);

  const subtotal = getSubtotal();
  const totals = calculateOrderTotals({
    items: items.map((i) => ({
      unitPrice: i.price,
      quantity: i.quantity,
      productId: i.productId,
    })),
    siteConfig: config,
    shippingZoneId: selectedZoneId || undefined,
    discount: appliedDiscount,
  });

  const handleApplyDiscount = async () => {
    if (!discountInput.trim()) return;
    try {
      const res = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: discountInput.trim(), subtotal }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        data?: { discount?: DiscountRule };
        error?: { message?: string };
      };
      if (!res.ok || !body.success || !body.data?.discount) {
        toast({
          title: "Invalid code",
          description:
            body.error?.message || "Discount code could not be applied.",
          variant: "destructive",
        });
        return;
      }
      setAppliedDiscount(body.data.discount);
      toast({
        title: "Discount applied",
        description: `Code ${body.data.discount.code} applied.`,
      });
    } catch {
      toast({
        title: "Error",
        description: "Unable to validate discount code.",
        variant: "destructive",
      });
    }
  };

  const onSubmit = async (data: ShippingFormData) => {
    try {
      const res = await fetch("/api/checkout/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          shippingZoneId: selectedZoneId || undefined,
          discountCode: appliedDiscount?.code,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        toast({
          title: "Could not save shipping",
          description:
            body.error?.message || "Please verify your address fields.",
          variant: "destructive",
        });
        return;
      }
      router.push("/checkout/payment");
    } catch {
      toast({
        title: "Network error",
        description: "Could not continue to payment.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="dark min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4">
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
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 lg:py-12">
        <nav
          className="flex items-center justify-center gap-2 sm:gap-4 mb-12 animate-reveal"
          aria-label="Checkout progress"
        >
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full border border-bronze bg-bronze/10 text-bronze flex items-center justify-center font-serif-display italic text-sm">
              1
            </span>
            <span className="text-xs font-sans-luxury tracking-[0.25em] text-bronze uppercase">
              Shipping
            </span>
          </div>
          <div className="w-6 sm:w-12 h-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full border border-bronze/30 text-ivory/40 flex items-center justify-center font-serif-display italic text-sm">
              2
            </span>
            <span className="hidden sm:inline text-xs font-sans-luxury tracking-[0.25em] text-ivory/40 uppercase">
              Payment
            </span>
          </div>
          <div className="w-6 sm:w-12 h-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full border border-bronze/30 text-ivory/40 flex items-center justify-center font-serif-display italic text-sm">
              3
            </span>
            <span className="hidden sm:inline text-xs font-sans-luxury tracking-[0.25em] text-ivory/40 uppercase">
              Review
            </span>
          </div>
        </nav>

        <div className="lg:grid lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <h1 className="font-display text-3xl md:text-4xl font-medium mb-2">
              Shipping Information
            </h1>
            <p className="text-muted-foreground mb-8">
              Where should we send your essence?
            </p>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="space-y-4">
                <h2 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
                  Contact Details
                </h2>
                <div className="space-y-2">
                  <Label htmlFor="shipping-email">Email Address</Label>
                  <Input
                    id="shipping-email"
                    type="email"
                    placeholder="your@email.com"
                    aria-invalid={Boolean(form.formState.errors.email)}
                    aria-describedby={
                      form.formState.errors.email
                        ? "shipping-email-error"
                        : undefined
                    }
                    {...form.register("email")}
                    className="bg-card border-border"
                    autoComplete="email"
                  />
                  {form.formState.errors.email && (
                    <p
                      id="shipping-email-error"
                      className="text-sm text-destructive"
                    >
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="newsletter"
                    checked={form.watch("newsletter")}
                    onCheckedChange={(checked) =>
                      form.setValue("newsletter", !!checked)
                    }
                  />
                  <Label
                    htmlFor="newsletter"
                    className="text-sm font-normal text-muted-foreground cursor-pointer"
                  >
                    Keep me updated on exclusive offers and new arrivals.
                  </Label>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
                  Shipping Address
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="shipping-firstName">First Name</Label>
                    <Input
                      id="shipping-firstName"
                      type="text"
                      placeholder="First name"
                      aria-invalid={Boolean(form.formState.errors.firstName)}
                      aria-describedby={
                        form.formState.errors.firstName
                          ? "shipping-firstName-error"
                          : undefined
                      }
                      {...form.register("firstName")}
                      className="bg-card border-border"
                      autoComplete="given-name"
                    />
                    {form.formState.errors.firstName && (
                      <p
                        id="shipping-firstName-error"
                        className="text-sm text-destructive"
                      >
                        {form.formState.errors.firstName.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping-lastName">Last Name</Label>
                    <Input
                      id="shipping-lastName"
                      type="text"
                      placeholder="Last name"
                      aria-invalid={Boolean(form.formState.errors.lastName)}
                      aria-describedby={
                        form.formState.errors.lastName
                          ? "shipping-lastName-error"
                          : undefined
                      }
                      {...form.register("lastName")}
                      className="bg-card border-border"
                      autoComplete="family-name"
                    />
                    {form.formState.errors.lastName && (
                      <p
                        id="shipping-lastName-error"
                        className="text-sm text-destructive"
                      >
                        {form.formState.errors.lastName.message}
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shipping-address">Street Address</Label>
                  <Input
                    id="shipping-address"
                    type="text"
                    placeholder="House, road, area"
                    aria-invalid={Boolean(form.formState.errors.address)}
                    aria-describedby={
                      form.formState.errors.address
                        ? "shipping-address-error"
                        : undefined
                    }
                    {...form.register("address")}
                    className="bg-card border-border"
                    autoComplete="street-address"
                  />
                  {form.formState.errors.address && (
                    <p
                      id="shipping-address-error"
                      className="text-sm text-destructive"
                    >
                      {form.formState.errors.address.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shipping-apartment">
                    Apartment, suite, etc. (optional)
                  </Label>
                  <Input
                    id="shipping-apartment"
                    type="text"
                    placeholder="Apartment, floor, landmark"
                    {...form.register("apartment")}
                    className="bg-card border-border"
                    autoComplete="address-line2"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="shipping-country">Country</Label>
                    <Select
                      value={form.watch("country")}
                      onValueChange={(value) => form.setValue("country", value)}
                    >
                      <SelectTrigger
                        id="shipping-country"
                        className="bg-card border-border"
                      >
                        <SelectValue placeholder="Country" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Bangladesh">Bangladesh</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping-city">City</Label>
                    <Input
                      id="shipping-city"
                      type="text"
                      placeholder="City"
                      aria-invalid={Boolean(form.formState.errors.city)}
                      aria-describedby={
                        form.formState.errors.city
                          ? "shipping-city-error"
                          : undefined
                      }
                      {...form.register("city")}
                      className="bg-card border-border"
                      autoComplete="address-level2"
                    />
                    {form.formState.errors.city && (
                      <p
                        id="shipping-city-error"
                        className="text-sm text-destructive"
                      >
                        {form.formState.errors.city.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping-zipCode">Postal code</Label>
                    <Input
                      id="shipping-zipCode"
                      type="text"
                      placeholder="Postal code"
                      aria-invalid={Boolean(form.formState.errors.zipCode)}
                      aria-describedby={
                        form.formState.errors.zipCode
                          ? "shipping-zipCode-error"
                          : undefined
                      }
                      {...form.register("zipCode")}
                      className="bg-card border-border"
                      autoComplete="postal-code"
                    />
                    {form.formState.errors.zipCode && (
                      <p
                        id="shipping-zipCode-error"
                        className="text-sm text-destructive"
                      >
                        {form.formState.errors.zipCode.message}
                      </p>
                    )}
                  </div>
                </div>

                {enabledZones.length > 0 && (
                  <div className="space-y-2">
                    <Label
                      htmlFor="shipping-zone"
                      className="text-xs text-muted-foreground uppercase tracking-widest"
                    >
                      Delivery Zone
                    </Label>
                    <Select
                      value={selectedZoneId}
                      onValueChange={setSelectedZoneId}
                    >
                      <SelectTrigger
                        id="shipping-zone"
                        className="bg-card border-border"
                      >
                        <SelectValue placeholder="Select delivery zone" />
                      </SelectTrigger>
                      <SelectContent>
                        {enabledZones.map((zone) => (
                          <SelectItem key={zone.id} value={zone.id}>
                            {zone.name}
                            {zone.deliveryFee !== null
                              ? `: ${formatBDT(zone.deliveryFee)}`
                              : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="shipping-phone">Phone Number</Label>
                  <Input
                    id="shipping-phone"
                    type="tel"
                    placeholder="+8801..."
                    {...form.register("phone")}
                    className="bg-card border-border"
                    autoComplete="tel"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-8">
                <Link
                  href="/cart"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Return to cart
                </Link>
                <Button
                  type="submit"
                  variant="luxury"
                  size="lg"
                  className="min-w-[200px]"
                  disabled={form.formState.isSubmitting || items.length === 0}
                >
                  {form.formState.isSubmitting
                    ? "Processing..."
                    : "CONTINUE TO PAYMENT"}
                </Button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 mt-12 lg:mt-0">
            <div className="bg-card border border-border p-6 lg:p-8 sticky top-8">
              <h2 className="font-display text-xl font-medium mb-6">
                Order Summary
              </h2>

              <div className="space-y-4 pb-6 border-b border-border">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="relative w-16 h-20 bg-muted flex-shrink-0">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                      <span className="absolute -top-2 -right-2 w-5 h-5 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex-1 flex justify-between">
                      <div>
                        <h3 className="font-display text-sm font-medium tracking-wide">
                          {item.name.toUpperCase()}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          {item.size}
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
                  <Button
                    type="button"
                    variant="outline"
                    className="px-6"
                    onClick={handleApplyDiscount}
                  >
                    Apply
                  </Button>
                </div>
              </div>

              <div className="pt-6 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatBDT(totals.subtotal)}</span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="text-primary">
                      -{formatBDT(totals.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-muted-foreground">
                    {!totals.shippingConfigured
                      ? "Calculated at next step"
                      : totals.shippingCost === 0
                        ? "Free"
                        : formatBDT(totals.shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between pt-4 border-t border-border">
                  <span className="font-medium">Total</span>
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

      <footer className="border-t border-border mt-16">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
            <p>
              © {new Date().getFullYear()}{" "}
              {(config.brand.name || "Suchora").toUpperCase()} Parfums. All
              rights reserved.
            </p>
            <nav className="flex gap-6">
              <Link
                href="/privacy"
                className="hover:text-foreground transition-colors"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="hover:text-foreground transition-colors"
              >
                Terms of Service
              </Link>
              <Link
                href="/shipping"
                className="hover:text-foreground transition-colors"
              >
                Shipping Policy
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
