"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, Phone, MapPin, Clock } from "lucide-react";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { useToast } from "@/hooks/use-toast";
import {
  contactSchema,
  ContactFormData,
  sanitizeInput,
} from "@/lib/validations";

function ContactPageContent() {
  const { toast } = useToast();
  const { config } = useSiteConfig();
  const searchParams = useSearchParams();
  const [submitted, setSubmitted] = useState(false);

  const initialSubject = searchParams.get("subject")?.trim() || "";

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: initialSubject,
      message: "",
    },
  });

  useEffect(() => {
    if (initialSubject && !form.getValues("subject")) {
      form.setValue("subject", initialSubject);
    }
  }, [initialSubject, form]);

  const onSubmit = async (data: ContactFormData) => {
    try {
      const sanitizedData = {
        name: sanitizeInput(data.name),
        email: data.email.toLowerCase().trim(),
        subject: sanitizeInput(data.subject),
        message: sanitizeInput(data.message),
      };

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sanitizedData),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to send message",
          description: payload?.error?.message || "Please try again later.",
          variant: "destructive",
        });
        return;
      }

      setSubmitted(true);
      toast({
        title: "Message sent",
        description:
          "Thank you for writing. Our team will respond within 24-48 hours.",
      });
    } catch {
      toast({
        title: "Failed to send message",
        description: "Please try again later.",
        variant: "destructive",
      });
    }
  };

  const brandName = config.brand.name || "Suchora Parfums";
  const contactEmail = config.brand.contactEmail.trim();
  const phone = config.brand.phone.trim();
  const address = config.brand.address.trim() || config.commerce.countryName;

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-16 lg:py-24 bg-card">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <h1 className="font-display text-4xl md:text-6xl font-medium mb-4">
              Contact Us
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Reach our concierge team with order questions, private
              consultations, or inquiries.
            </p>
          </div>
        </section>

        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
              <div>
                <h2 className="font-display text-2xl font-medium mb-8">
                  Send a Message
                </h2>

                {submitted ? (
                  <div className="bg-card border border-border p-8 text-center">
                    <h3 className="font-display text-xl font-medium mb-4">
                      Message Sent
                    </h3>
                    <p className="text-muted-foreground mb-6">
                      Thank you for contacting us. We will respond within 24-48
                      hours.
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSubmitted(false);
                        form.reset({
                          name: "",
                          email: "",
                          subject: initialSubject,
                          message: "",
                        });
                      }}
                    >
                      Send Another Message
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          type="text"
                          placeholder="Your name"
                          aria-invalid={Boolean(form.formState.errors.name)}
                          aria-describedby={
                            form.formState.errors.name
                              ? "contact-name-error"
                              : undefined
                          }
                          {...form.register("name")}
                          className="bg-card border-border"
                          autoComplete="name"
                        />
                        {form.formState.errors.name && (
                          <p
                            id="contact-name-error"
                            className="text-sm text-destructive"
                          >
                            {form.formState.errors.name.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="your@email.com"
                          aria-invalid={Boolean(form.formState.errors.email)}
                          aria-describedby={
                            form.formState.errors.email
                              ? "contact-email-error"
                              : undefined
                          }
                          {...form.register("email")}
                          className="bg-card border-border"
                          autoComplete="email"
                        />
                        {form.formState.errors.email && (
                          <p
                            id="contact-email-error"
                            className="text-sm text-destructive"
                          >
                            {form.formState.errors.email.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="subject">Subject</Label>
                      <Input
                        id="subject"
                        type="text"
                        placeholder="How can we help?"
                        aria-invalid={Boolean(form.formState.errors.subject)}
                        aria-describedby={
                          form.formState.errors.subject
                            ? "contact-subject-error"
                            : undefined
                        }
                        {...form.register("subject")}
                        className="bg-card border-border"
                      />
                      {form.formState.errors.subject && (
                        <p
                          id="contact-subject-error"
                          className="text-sm text-destructive"
                        >
                          {form.formState.errors.subject.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="message">Message</Label>
                      <Textarea
                        id="message"
                        placeholder="Your message..."
                        aria-invalid={Boolean(form.formState.errors.message)}
                        aria-describedby={
                          form.formState.errors.message
                            ? "contact-message-error"
                            : undefined
                        }
                        {...form.register("message")}
                        className="bg-card border-border min-h-[150px]"
                      />
                      {form.formState.errors.message && (
                        <p
                          id="contact-message-error"
                          className="text-sm text-destructive"
                        >
                          {form.formState.errors.message.message}
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      variant="luxury"
                      size="lg"
                      className="w-full sm:w-auto"
                      disabled={form.formState.isSubmitting}
                    >
                      {form.formState.isSubmitting
                        ? "Sending..."
                        : "Send Message"}
                    </Button>
                  </form>
                )}
              </div>

              <div>
                <h2 className="font-display text-2xl font-medium mb-8">
                  Get in Touch
                </h2>

                <div className="space-y-8">
                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-card border border-border flex items-center justify-center flex-shrink-0">
                      <Mail
                        className="h-5 w-5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <h3 className="font-display font-medium mb-1">Email</h3>
                      {contactEmail ? (
                        <p className="text-muted-foreground">
                          <a
                            href={`mailto:${contactEmail}`}
                            className="hover:text-foreground transition-colors"
                          >
                            {contactEmail}
                          </a>
                        </p>
                      ) : (
                        <p className="text-muted-foreground">
                          Use the inquiry form to reach our concierge directly.
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground mt-1">
                        We respond within 24-48 hours
                      </p>
                    </div>
                  </div>

                  {phone && (
                    <div className="flex gap-4">
                      <div className="w-12 h-12 bg-card border border-border flex items-center justify-center flex-shrink-0">
                        <Phone
                          className="h-5 w-5 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </div>
                      <div>
                        <h3 className="font-display font-medium mb-1">Phone</h3>
                        <p className="text-muted-foreground">
                          <a
                            href={`tel:${phone}`}
                            className="hover:text-foreground transition-colors"
                          >
                            {phone}
                          </a>
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Bangladesh Standard Time (BST)
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-card border border-border flex items-center justify-center flex-shrink-0">
                      <MapPin
                        className="h-5 w-5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <h3 className="font-display font-medium mb-1">
                        Location
                      </h3>
                      <address className="text-muted-foreground not-italic">
                        {brandName}
                        <br />
                        {address}
                      </address>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-card border border-border flex items-center justify-center flex-shrink-0">
                      <Clock
                        className="h-5 w-5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <h3 className="font-display font-medium mb-1">
                        Concierge Hours
                      </h3>
                      <div className="text-muted-foreground space-y-1">
                        <p>Saturday to Thursday: 10:00 AM - 7:00 PM BST</p>
                        <p>Online inquiries monitored daily</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-12 p-6 bg-card border border-border">
                  <h3 className="font-display font-medium mb-3">Quick Links</h3>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>
                      <Link
                        href="/faq"
                        className="hover:text-foreground transition-colors"
                      >
                        Frequently Asked Questions
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/shipping"
                        className="hover:text-foreground transition-colors"
                      >
                        Shipping &amp; Returns
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/stores"
                        className="hover:text-foreground transition-colors"
                      >
                        Find a Store
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="min-h-screen dark bg-background" />}>
      <ContactPageContent />
    </Suspense>
  );
}
