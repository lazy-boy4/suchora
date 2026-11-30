import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

export const dynamic = "force-dynamic";

export default async function PrivacyPolicyPage() {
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
                Privacy Policy
              </h1>
              <p className="text-muted-foreground">
                Customer privacy notice for {brandName}
              </p>
            </header>

            <div className="prose prose-invert prose-lg max-w-none">
              <article className="space-y-8">
                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    1. Introduction
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    {brandName} is committed to safeguarding your personal
                    information. This notice explains how we collect, use, and
                    protect information when you visit our store or place an
                    order.
                  </p>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    2. Information We Collect
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    We collect information that you provide directly during
                    checkout or account registration, including:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      Name, email address, phone number, and contact details
                    </li>
                    <li>Shipping addresses and delivery instructions</li>
                    <li>Order records and support correspondence</li>
                  </ul>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    3. How We Use Information
                  </h2>
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    <li>
                      Process, pack, and dispatch your orders across Bangladesh
                    </li>
                    <li>
                      Send order status updates and answer customer inquiries
                    </li>
                    <li>Manage newsletter correspondence when you opt in</li>
                    <li>Protect accounts and checkout forms from abuse</li>
                  </ul>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    4. Information Sharing
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    We do not sell or rent customer details. Information is
                    shared only with delivery couriers and payment providers
                    strictly needed to complete your order or as required by
                    applicable law.
                  </p>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    5. Data Security
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Authentication cookies, password hashing, and encrypted
                    HTTPS connections help protect account access and order
                    details stored in our database.
                  </p>
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    6. Your Rights
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    You may request updates to, export of, or deletion of your
                    account details by reaching out via{" "}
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
                </section>

                <section>
                  <h2 className="font-display text-2xl font-medium mb-4">
                    7. Contact
                  </h2>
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
