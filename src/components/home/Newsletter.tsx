"use client";

import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useReveal } from "@/hooks/useReveal";
import type { SiteConfig } from "@/lib/siteConfig";

interface NewsletterProps {
  config?: SiteConfig["homepage"]["newsletter"];
}

export const Newsletter = ({ config }: NewsletterProps) => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { ref, cls } = useReveal(0.2);

  if (config && !config.enabled) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        toast({
          title: "Subscription failed",
          description:
            body.error?.message || "Please check your email and try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Welcome to Suchora",
        description:
          "You are now part of the inner circle. Watch your inbox for the next dispatch.",
      });
      setEmail("");
    } catch {
      toast({
        title: "Network error",
        description: "Could not subscribe right now. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="relative bg-midnight text-ivory py-32 md:py-40 px-6 md:px-12 overflow-hidden">
      <div ref={ref} className={`relative max-w-3xl mx-auto ${cls}`}>
        <div className="relative border border-bronze-deep/50 bg-midnight-surface/50 px-8 py-16 md:px-16 md:py-20">
          <div className="text-center">
            <span className="font-sans-luxury text-[10px] uppercase tracking-[0.4em] text-bronze mb-6 block">
              {config?.tagline || "Correspondence"}
            </span>
            <h2 className="font-serif-display text-4xl md:text-5xl font-light leading-tight text-ivory mb-6">
              {config?.heading || "Join the Inner Circle"}
            </h2>
            <p className="font-sans-luxury text-base font-light text-ivory/60 max-w-md mx-auto mb-12">
              {config?.description ||
                "Private dispatches on new compositions, atelier notes, and invitations to intimate scent salons."}
            </p>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-6 sm:gap-0 max-w-md mx-auto items-stretch"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                autoComplete="email"
                placeholder="your@email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 min-h-11 bg-transparent border-0 border-b border-input focus:border-bronze focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-midnight-surface px-2 py-3 font-sans-luxury text-ivory placeholder:text-muted-foreground text-sm tracking-wide"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="group relative min-h-11 sm:ml-4 overflow-hidden border border-bronze px-8 py-3 transition-colors duration-500 disabled:opacity-60"
              >
                <span className="relative z-10 font-sans-luxury uppercase tracking-[0.3em] text-[11px] text-ivory group-hover:text-midnight transition-colors duration-500">
                  {config?.buttonText || "Subscribe"}
                </span>
                <span
                  aria-hidden
                  className="absolute inset-0 bg-bronze origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500"
                />
              </button>
            </form>

            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground mt-10">
              {config?.disclaimer ||
                "Contact us anytime to opt out · Private correspondence only"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
