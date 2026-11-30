import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

export const dynamic = "force-dynamic";

export default async function TermsOfServicePage() {
  const config = await getServerSiteConfig();
  const brandName = config.brand.name || "Suchora Parfums";
  const contactEmail = config.brand.contactEmail.trim();
  const address = config.brand.address.trim() || config.commerce.countryName;

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-16 lg:py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
            <header className="mb-12 text-center">
              <h1 className="font-display text-4xl md:text-5xl font-medium mb-4">
                Terms of Service
              </h1>
              <p className="text-muted-foreground">
                Store terms for {brandName}
              </p>
            </header>

            <div className="prose prose-invert prose-lg max-w-none">
              <article className="space-y-8">
                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    1. Acceptance of Terms
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    By accessing and ordering from {brandName}, you agree to
                    these Terms of Service. Please review them carefully before
                    placing an order.
                  </p>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    2. Products &amp; Pricing
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    All catalog editions are listed in{" "}
                    {config.commerce.currencyCode} (
                    {config.commerce.currencySymbol}) and are subject to
                    available inventory. We reserve the right to update product
                    availability or prices prior to order acceptance.
                  </p>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    3. Orders &amp; Payment
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Submitting an order initiates confirmation against current
                    stock and enabled payment options displayed at checkout.
                  </p>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    4. Shipping &amp; Returns
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Delivery timelines are estimates per shipping zone. Unopened
                    bottles in original sealed packaging may be returned within
                    30 days of delivery. See{" "}
                    <Link
                      href="/shipping"
                      className="underline hover:text-foreground"
                    >
                      Shipping &amp; Returns
                    </Link>{" "}
                    for complete details.
                  </p>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    5. User Accounts
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    You are responsible for safeguarding your account password
                    and notifying us promptly if unauthorized access is
                    suspected.
                  </p>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    6. Contact
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    For questions regarding these Terms, contact us via{" "}
                    {contactEmail ? (
                      <a
                        href={`mailto:${contactEmail}`}
                        className="underline hover:text-foreground"
                      >
                        {contactEmail}
                      </a>
                    ) : (
                      <Link
                        href="/contact"
                        className="underline hover:text-foreground"
                      >
                        our Contact page
                      </Link>
                    )}
                    .
                  </p>
                  <address className="text-muted-foreground not-italic mt-4 space-y-1">
                    <p>{brandName}</p>
                    {contactEmail && <p>Email: {contactEmail}</p>}
                    <p>Location: {address}</p>
                  </address>
                </section>
              </article>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
