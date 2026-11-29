import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqCategories = [
  {
    title: "Orders & Shipping",
    items: [
      {
        question: "How long does shipping take?",
        answer:
          "Standard domestic shipping takes 5-7 business days. Express shipping is 3-5 business days, and priority shipping is 1-2 business days. International shipping varies by destination, typically 7-21 business days.",
      },
      {
        question: "Do you offer free shipping?",
        answer:
          "Yes! We offer free standard shipping on all domestic orders over ৳15,000 anywhere in Bangladesh.",
      },
      {
        question: "How can I track my order?",
        answer:
          "Once your order ships, you'll receive an email with tracking information. You can also track your order by logging into your account and viewing your order history.",
      },
      {
        question: "Can I modify or cancel my order?",
        answer:
          "Orders can be modified or cancelled within 2 hours of placement. After that, orders enter our fulfillment process. Please contact customer service immediately if you need to make changes.",
      },
    ],
  },
  {
    title: "Products",
    items: [
      {
        question: "How long do Zavira fragrances last?",
        answer:
          "Our Eau de Parfum formulations are designed to last 6-8 hours on skin. Longevity can vary based on skin type, climate, and application technique. For best results, apply to pulse points after moisturizing.",
      },
      {
        question: "What is the difference between bottle sizes?",
        answer:
          "We offer three sizes: 15ml (travel size), 50ml (standard), and 100ml (full size). The formulation is identical across all sizes. Choose based on your usage frequency and whether you'd like a travel-friendly option.",
      },
      {
        question: "Are your products cruelty-free?",
        answer:
          "Yes, all Zavira products are cruelty-free. We never test on animals and work only with suppliers who share our commitment to ethical practices.",
      },
      {
        question: "How should I store my fragrance?",
        answer:
          "Store your fragrance in a cool, dry place away from direct sunlight and heat. The original box provides ideal protection. Properly stored, our fragrances maintain their quality for 3-5 years.",
      },
    ],
  },
  {
    title: "Returns & Exchanges",
    items: [
      {
        question: "What is your return policy?",
        answer:
          "We accept returns of unopened products within 30 days of delivery. Products must be in their original packaging with all seals intact. See our Shipping & Returns page for complete details.",
      },
      {
        question: "How do I initiate a return?",
        answer:
          "Contact our customer service at returns@zavira.com with your order number. We'll provide a return authorization and instructions. Refunds are processed within 5-10 business days of receiving your return.",
      },
      {
        question: "Can I exchange a fragrance I've opened?",
        answer:
          "Unfortunately, we cannot accept returns or exchanges on opened products due to hygiene and safety standards. We recommend trying our discovery sets before committing to a full bottle.",
      },
    ],
  },
  {
    title: "Account & Payment",
    items: [
      {
        question: "What payment methods do you accept?",
        answer:
          "We accept bKash, Nagad, Rocket, SSLCommerz cards, and Cash on Delivery across Bangladesh.",
      },
      {
        question: "Is my payment information secure?",
        answer:
          "Absolutely. All transactions are encrypted using industry-standard SSL technology. We never store your full card or wallet credentials on our servers.",
      },
      {
        question: "How do I reset my password?",
        answer:
          "Click 'Forgot Password' on the login page and enter your email address. You'll receive a link to reset your password.",
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        {/* Hero */}
        <section className="py-16 lg:py-24 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <h1 className="font-display text-4xl md:text-6xl font-medium mb-4">
              Frequently Asked Questions
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Find answers to common questions about our products, orders, and policies.
            </p>
          </div>
        </section>

        {/* FAQ Content */}
        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
            <div className="space-y-12">
              {faqCategories.map((category, index) => (
                <div key={index}>
                  <h2 className="font-display text-2xl font-medium mb-6">{category.title}</h2>
                  <Accordion type="single" collapsible className="space-y-4">
                    {category.items.map((item, itemIndex) => (
                      <AccordionItem
                        key={itemIndex}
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

            {/* Contact CTA */}
            <div className="mt-16 text-center bg-card border border-border p-8 lg:p-12">
              <h2 className="font-display text-2xl font-medium mb-4">Still Have Questions?</h2>
              <p className="text-muted-foreground mb-6 max-w-lg mx-auto">
                Our concierge team is available to assist you with any questions not covered here.
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center px-8 py-3 bg-primary text-primary-foreground font-medium text-sm uppercase tracking-wider hover:bg-primary/90 transition-colors"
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
