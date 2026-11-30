import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { getServerSiteConfig } from "@/lib/siteConfigServer";
import { formatBDT } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FAQPage() {
  const config = await getServerSiteConfig();
  const shipping = config.commerce.shipping;
  const activeZones = shipping.zones.filter((zone) => zone.enabled);
  const freeThreshold = shipping.freeShippingThreshold;
  const pm = config.commerce.paymentMethods;

  const enabledPayments: string[] = [];
  if (pm.cashOnDelivery.enabled) enabledPayments.push("Cash on Delivery");
  if (pm.bkash) enabledPayments.push("bKash");
  if (pm.nagad) enabledPayments.push("Nagad");
  if (pm.rocket) enabledPayments.push("Rocket");
  if (pm.upay) enabledPayments.push("Upay");
  if (pm.uddoktaPay) enabledPayments.push("UddoktaPay");

  const deliveryAnswer =
    activeZones.length > 0
      ? activeZones
          .map(
            (zone) =>
              `${zone.name}: ${zone.estimatedDays || "Standard dispatch"}${zone.deliveryFee !== null ? ` (${formatBDT(zone.deliveryFee)})` : ""}`
          )
          .join(". ") + "."
      : "Delivery windows and fees vary by zone and are displayed clearly at checkout.";

  const freeShippingAnswer =
    freeThreshold !== null
      ? `Yes. Domestic orders above ${formatBDT(freeThreshold)} qualify for complimentary shipping across enabled zones in ${config.commerce.countryName}.`
      : `Courier rates depend on your delivery zone and are shown transparently at checkout before payment.`;

  const paymentAnswer =
    enabledPayments.length > 0
      ? `Currently active payment options at checkout: ${enabledPayments.join(", ")}.`
      : "Enabled payment options for your region are shown directly during checkout.";

  const contactSupportNote = config.brand.contactEmail.trim()
    ? `Contact our team at ${config.brand.contactEmail.trim()} or through the Contact page with your order number.`
    : "Use the Contact page with your order number and our team will reply with return instructions.";

  const faqCategories = [
    {
      title: "Orders & Shipping",
      items: [
        {
          question: "How long does shipping take?",
          answer: deliveryAnswer,
        },
        {
          question: "Do you offer free shipping?",
          answer: freeShippingAnswer,
        },
        {
          question: "How can I check my order status?",
          answer:
            "Once your order is placed, you receive a confirmation reference. Signed-in shoppers can also follow order updates from their account profile.",
        },
        {
          question: "Can I modify or cancel an order?",
          answer:
            "Please contact customer support as soon as possible with your order number. Changes can only be handled before dispatch.",
        },
      ],
    },
    {
      title: "Products",
      items: [
        {
          question: "What bottle sizes and concentrations are offered?",
          answer:
            "Each fragrance page displays the currently available bottle sizes, concentrations, and top, heart, and base notes in stock.",
        },
        {
          question: "How should I store my fragrance?",
          answer:
            "Keep your bottle in a cool, dry place away from direct sunlight and heat sources. Keeping the bottle inside its box helps preserve the oils.",
        },
        {
          question: "Where should I apply extrait or eau de parfum?",
          answer:
            "Apply lightly onto clean, moisturized pulse points such as wrists or neck without rubbing, allowing top notes to open naturally.",
        },
      ],
    },
    {
      title: "Returns & Exchanges",
      items: [
        {
          question: "What is your return policy?",
          answer:
            "We accept returns of unopened, factory-sealed products within 30 days of delivery. See our Shipping & Returns page for full conditions.",
        },
        {
          question: "How do I initiate a return?",
          answer: contactSupportNote,
        },
        {
          question: "Can I return a bottle after opening it?",
          answer:
            "For hygiene and product integrity reasons, opened or unsealed fragrance bottles cannot be accepted for return.",
        },
      ],
    },
    {
      title: "Account & Payment",
      items: [
        {
          question: "What payment methods do you accept?",
          answer: paymentAnswer,
        },
        {
          question: "How is my payment and account data protected?",
          answer:
            "Sessions are protected over HTTPS, passwords are hashed, and sensitive credentials are never stored in browser storage.",
        },
        {
          question: "How do I reset my password?",
          answer:
            "Select Forgot password on the Sign In page and enter your account email address.",
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-16 lg:py-24 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <h1 className="font-display text-4xl md:text-6xl font-medium mb-4">
              Frequently Asked Questions
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Clear answers about shipping zones, payments, bottle care, and
              returns.
            </p>
          </div>
        </section>

        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
            <div className="space-y-12">
              {faqCategories.map((category, index) => (
                <div key={category.title}>
                  <h2 className="font-display text-2xl font-medium mb-6">
                    {category.title}
                  </h2>
                  <Accordion type="single" collapsible className="space-y-4">
                    {category.items.map((item, itemIndex) => (
                      <AccordionItem
                        key={item.question}
                        value={`${index}-${itemIndex}`}
                        className="bg-card border border-border px-6"
                      >
                        <AccordionTrigger className="text-left hover:no-underline py-6">
                          <span className="font-medium">{item.question}</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-6 text-muted-foreground leading-relaxed">
                          {item.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              ))}
            </div>

            <div className="mt-16 text-center bg-card border border-border p-8 lg:p-12">
              <h2 className="font-display text-2xl font-medium mb-4">
                Still Have Questions?
              </h2>
              <p className="text-muted-foreground mb-6 max-w-lg mx-auto">
                Our team is available to help with sizing, gifting, or order
                support.
              </p>
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center justify-center px-8 py-3 bg-primary text-primary-foreground font-medium text-sm uppercase tracking-wider hover:bg-primary/90 transition-colors"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
