"use client";

import { useState } from "react";
import Link from "next/link";
import {
  HelpCircle,
  Book,
  MessageSquare,
  Video,
  FileText,
  ExternalLink,
  Mail,
  Phone,
  Search,
  Keyboard,
  Zap,
  Shield,
  Package,
  Users,
  BarChart3,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const quickStartGuides = [
  {
    icon: Package,
    title: "Adding Your First Product",
    description: "Learn how to add products with variants, images, and pricing",
    duration: "5 min read",
    link: "/admin/products/new",
  },
  {
    icon: Users,
    title: "Managing Orders",
    description: "Process orders, update statuses, and handle returns",
    duration: "4 min read",
    link: "/admin/orders",
  },
  {
    icon: BarChart3,
    title: "Understanding Analytics",
    description: "Track sales, revenue, and customer behavior",
    duration: "6 min read",
    link: "/admin/analytics",
  },
  {
    icon: Shield,
    title: "Setting Up Payments",
    description: "Configure bKash, Nagad, and other payment methods",
    duration: "3 min read",
    link: "/admin/payments",
  },
];

const faqs = [
  {
    category: "Products",
    questions: [
      {
        q: "How do I add product variants (sizes, colors)?",
        a: "When editing a product, scroll to the 'Variants' section. Click 'Add Variant' to create new options like size. Each variant can have its own price, SKU, and stock quantity.",
      },
      {
        q: "Can I duplicate a product?",
        a: "Yes! From the Products list, click the three-dot menu on any product and select 'Duplicate'. This creates a copy with all details as a draft.",
      },
      {
        q: "How do I set up inventory tracking?",
        a: "Set your variant stock levels in the product editor. Product availability is synced automatically during order checkout.",
      },
    ],
  },
  {
    category: "Orders",
    questions: [
      {
        q: "How do I process a new order?",
        a: "Go to Orders, click on the order to view details. Update the status to 'Processing' when preparing, then 'Shipped' when dispatched. Add tracking information if available.",
      },
      {
        q: "How do I handle refunds?",
        a: "Open the order and click 'Issue Refund' in the status sidebar to record the refund and timeline event.",
      },
      {
        q: "Can I export orders to CSV?",
        a: "Yes! On the Orders page, click the 'Export CSV' button in the top right.",
      },
    ],
  },
  {
    category: "Shipping",
    questions: [
      {
        q: "How do I set up Steadfast or Pathao delivery?",
        a: "Go to Delivery Tracking -> API Configuration tab to configure Steadfast, Pathao, or RedX credentials.",
      },
      {
        q: "Can I offer free shipping?",
        a: "Yes! In Shipping settings, enable Free Shipping Threshold and enter the confirmed BDT amount.",
      },
    ],
  },
  {
    category: "Payments",
    questions: [
      {
        q: "How do I set up bKash/Nagad payments?",
        a: "Go to Payments, configure the provider credentials, and toggle it active.",
      },
      {
        q: "Is Cash on Delivery available?",
        a: "Yes! COD is enabled by default. Configure COD fee, min/max limits, or restricted areas in Payments -> Cash on Delivery.",
      },
    ],
  },
];

const keyboardShortcuts = [
  { keys: ["⌘", "K"], action: "Open search" },
  { keys: ["⌘", "N"], action: "Create new product" },
  { keys: ["⌘", "S"], action: "Save current page" },
  { keys: ["Esc"], action: "Close modal/dialog" },
];

export default function AdminHelpPage() {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  const filteredFaqs = faqs
    .map((category) => ({
      ...category,
      questions: category.questions.filter(
        (q) =>
          !normalized ||
          q.q.toLowerCase().includes(normalized) ||
          q.a.toLowerCase().includes(normalized)
      ),
    }))
    .filter((category) => category.questions.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display tracking-wider">Help Center</h1>
        <p className="text-muted-foreground mt-1">
          Guides, FAQs, and support resources
        </p>
      </div>

      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search help articles..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 h-12"
        />
      </div>

      <section>
        <h2 className="text-lg font-display tracking-wide mb-4">
          Quick Start Guides
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickStartGuides.map((guide) => (
            <Link key={guide.title} href={guide.link}>
              <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer group">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <guide.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium group-hover:text-primary transition-colors">
                        {guide.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {guide.description}
                      </p>
                      <Badge variant="secondary" className="mt-3">
                        {guide.duration}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2">
                <HelpCircle className="h-5 w-5" />
                Frequently Asked Questions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {filteredFaqs.map((category) => (
                  <div key={category.category}>
                    <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wider mb-3">
                      {category.category}
                    </h3>
                    <Accordion type="single" collapsible className="space-y-2">
                      {category.questions.map((faq, index) => (
                        <AccordionItem
                          key={index}
                          value={`${category.category}-${index}`}
                          className="border border-border rounded-lg px-4"
                        >
                          <AccordionTrigger className="hover:no-underline text-left">
                            {faq.q}
                          </AccordionTrigger>
                          <AccordionContent className="text-muted-foreground">
                            {faq.a}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Contact Support</CardTitle>
              <CardDescription>Get help from our team</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                variant="outline"
                className="w-full justify-start gap-3"
                asChild
              >
                <Link href="/contact">
                  <MessageSquare className="h-4 w-4" />
                  Support Desk
                  <Badge variant="secondary" className="ml-auto">
                    Available
                  </Badge>
                </Link>
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start gap-3"
                asChild
              >
                <a href="mailto:concierge@suchora.com">
                  <Mail className="h-4 w-4" />
                  Email Support
                </a>
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start gap-3"
                disabled
              >
                <Phone className="h-4 w-4" />
                Concierge Line
              </Button>
              <Separator />
              <p className="text-xs text-muted-foreground text-center">
                Support available: Sun-Thu, 9AM-6PM (BST)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2">
                <Keyboard className="h-5 w-5" />
                Keyboard Shortcuts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {keyboardShortcuts.map((shortcut) => (
                  <div
                    key={shortcut.action}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm text-muted-foreground">
                      {shortcut.action}
                    </span>
                    <div className="flex gap-1">
                      {shortcut.keys.map((key) => (
                        <kbd
                          key={key}
                          className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded border border-border font-mono"
                        >
                          {key}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display">Resources</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: "Documentation", icon: Book },
                { label: "Video Tutorials", icon: Video },
                { label: "API Reference", icon: FileText },
                { label: "Changelog", icon: Zap },
              ].map((item) => (
                <Link
                  key={item.label}
                  href="/admin/settings"
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors"
                >
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{item.label}</span>
                  <ExternalLink className="h-3 w-3 ml-auto text-muted-foreground" />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
