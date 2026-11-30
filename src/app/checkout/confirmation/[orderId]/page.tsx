import Link from "next/link";
import { Banknote, Check, CreditCard, Smartphone } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { getAuthorizedOrderById } from "@/lib/ordersServer";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

const paymentLabel = (method: string) => {
  switch (method) {
    case "cod":
      return "Cash on delivery";
    case "bkash":
      return "bKash";
    case "nagad":
      return "Nagad";
    case "rocket":
      return "Rocket";
    case "upay":
      return "Upay";
    case "uddoktaPay":
      return "Uddokta Pay";
    case "mobile":
      return "Mobile banking";
    default:
      return "Card";
  }
};

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const { order, forbidden } = await getAuthorizedOrderById(orderId);

  if (forbidden || !order) {
    return (
      <div className="dark min-h-screen bg-background">
        <Header />
        <main className="pt-20">
          <section className="py-24">
            <div className="container mx-auto px-4 max-w-2xl text-center">
              <h1 className="font-display text-4xl mb-4">
                {forbidden ? "Sign In to View Order" : "Order Not Found"}
              </h1>
              <p className="text-muted-foreground mb-8">
                {forbidden
                  ? "This order confirmation requires signing in with the customer account that placed it."
                  : "We could not locate this order record."}
              </p>
              <div className="flex justify-center gap-4">
                <Link href="/auth">
                  <Button variant="luxury">Sign In</Button>
                </Link>
                <Link href="/shop">
                  <Button variant="luxury-outline">Return to Shop</Button>
                </Link>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  const s = order.shippingAddress;
  const PayIcon =
    order.paymentMethod === "cod"
      ? Banknote
      : order.paymentMethod === "card"
        ? CreditCard
        : Smartphone;

  return (
    <div className="dark min-h-screen bg-background">
      <Header />

      <main className="pt-20">
        <section className="py-12 lg:py-24">
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto mb-6 rounded-full border-2 border-primary flex items-center justify-center">
                <Check className="w-8 h-8 text-primary" />
              </div>
              <h1 className="font-display text-4xl md:text-5xl font-medium mb-4">
                Order Confirmed
              </h1>
              <p className="text-muted-foreground">
                Thank you for choosing SUCHORA. Your essence is being prepared.
              </p>
              <p className="text-xs text-muted-foreground tracking-widest mt-4">
                ORDER #{order.orderNumber}
              </p>
            </div>

            <div className="bg-card border border-border p-6 lg:p-8 mt-12">
              <div className="pb-6 border-b border-border">
                <h2 className="font-display text-lg font-medium tracking-wide">
                  Shipment Details
                </h2>
              </div>

              {order.items.map((item) => (
                <div key={item.id} className="py-6 border-b border-border">
                  <div className="flex gap-4 sm:gap-6">
                    <div className="w-20 h-24 sm:w-24 sm:h-28 bg-muted flex-shrink-0">
                      <img
                        src={item.imageUrl || "/images/product-essence.jpg"}
                        alt={item.productName}
                        width={96}
                        height={112}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-wrap justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-medium tracking-wide">
                          {item.productName.toUpperCase()}
                        </h3>
                        {item.variantName && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {item.variantName}
                          </p>
                        )}
                        <p className="text-sm text-muted-foreground mt-3">
                          Qty: {item.quantity}
                        </p>
                      </div>
                      <p className="text-lg font-medium tabular-nums">
                        {formatBDT(item.totalPrice)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

              <div className="py-6 border-b border-border space-y-3 tabular-nums">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatBDT(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="text-primary">
                      -{formatBDT(order.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Delivery</span>
                  {order.shippingCost === 0 ? (
                    <span className="text-primary">Complimentary</span>
                  ) : (
                    <span>{formatBDT(order.shippingCost)}</span>
                  )}
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">VAT</span>
                  <span>{formatBDT(order.taxAmount)}</span>
                </div>
                <div className="flex justify-between pt-4 border-t border-border">
                  <span className="font-display text-lg font-medium">
                    Total
                  </span>
                  <span className="text-xl font-display font-medium">
                    {formatBDT(order.total)}
                  </span>
                </div>
              </div>

              <div className="py-6 grid md:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-xs font-medium tracking-widest text-muted-foreground mb-4">
                    SHIPPING ADDRESS
                  </h3>
                  <div className="text-sm space-y-1">
                    <p>{[s.firstName, s.lastName].filter(Boolean).join(" ")}</p>
                    <p className="text-muted-foreground">
                      {[s.address, s.apartment].filter(Boolean).join(", ")}
                    </p>
                    <p className="text-muted-foreground">
                      {[s.city, s.zipCode].filter(Boolean).join(" ")}
                    </p>
                    <p className="text-muted-foreground">{s.country}</p>
                    {s.phone && (
                      <p className="text-muted-foreground">{s.phone}</p>
                    )}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-medium tracking-widest text-muted-foreground mb-4">
                    PAYMENT METHOD
                  </h3>
                  <div className="flex items-center gap-2 text-sm">
                    <PayIcon className="h-4 w-4 text-muted-foreground" />
                    <span>{paymentLabel(order.paymentMethod)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
              <Link href="/shop">
                <Button
                  variant="luxury-outline"
                  size="lg"
                  className="min-w-[200px]"
                >
                  CONTINUE SHOPPING
                </Button>
              </Link>
              <Link href="/profile">
                <Button variant="luxury" size="lg" className="min-w-[200px]">
                  VIEW ORDERS
                </Button>
              </Link>
            </div>

            <div className="text-center mt-8 text-sm text-muted-foreground">
              {order.customerEmail && (
                <p>
                  A confirmation email has been sent to {order.customerEmail}.
                </p>
              )}
              <p className="mt-2">
                Need help?{" "}
                <Link href="/contact" className="text-primary hover:underline">
                  Contact Concierge
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
