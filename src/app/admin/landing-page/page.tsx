"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Save,
  Type,
  Link as LinkIcon,
  Plus,
  Trash2,
  GripVertical,
  Eye,
  Palette,
  Layout,
  Megaphone,
} from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { defaultSiteConfig, type SiteConfig } from "@/lib/siteConfig";

const heroSchema = z.object({
  tagline: z.string().max(100),
  heading: z.string().max(150),
  subheading: z.string().max(100),
  description: z.string().max(500),
  primaryButtonText: z.string().max(60),
  primaryButtonLink: z.string(),
  secondaryButtonText: z.string().max(60),
  secondaryButtonLink: z.string(),
  backgroundImage: z.string(),
});

const featuredProductsSchema = z.object({
  tagline: z.string().max(100),
  heading: z.string().max(150),
  description: z.string().max(500),
  ctaButtonText: z.string().max(60),
  ctaButtonLink: z.string(),
  showPrices: z.boolean(),
  productsToShow: z.number().int().min(1).max(12),
});

const brandStorySchema = z.object({
  tagline: z.string().max(100),
  heading: z.string().max(150),
  paragraphs: z.array(z.string().max(1000)),
  quote: z.string().max(500),
  signature: z.string().max(150),
  ctaButtonText: z.string().max(60),
  ctaButtonLink: z.string(),
  image: z.string(),
});

const newsletterSchema = z.object({
  tagline: z.string().max(100),
  heading: z.string().max(150),
  description: z.string().max(500),
  buttonText: z.string().max(60),
  disclaimer: z.string().max(300),
});

export default function AdminLandingPageEditor() {
  const { toast } = useToast();
  const { refreshConfig } = useSiteConfig();
  const [pageData, setPageData] = useState<SiteConfig["homepage"]>(
    defaultSiteConfig.homepage
  );
  const [activeTab, setActiveTab] = useState("hero");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const heroForm = useForm({
    resolver: zodResolver(heroSchema),
    defaultValues: defaultSiteConfig.homepage.hero,
  });

  const featuredForm = useForm({
    resolver: zodResolver(featuredProductsSchema),
    defaultValues: defaultSiteConfig.homepage.featuredProducts,
  });

  const storyForm = useForm({
    resolver: zodResolver(brandStorySchema),
    defaultValues: defaultSiteConfig.homepage.brandStory,
  });

  const newsletterForm = useForm({
    resolver: zodResolver(newsletterSchema),
    defaultValues: defaultSiteConfig.homepage.newsletter,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/admin/landing-page")
      .then((res) => res.json())
      .then((payload) => {
        const homepage = payload?.data?.homepage as
          | SiteConfig["homepage"]
          | undefined;
        if (!active || !homepage) return;
        setPageData(homepage);
        heroForm.reset(homepage.hero);
        featuredForm.reset(homepage.featuredProducts);
        storyForm.reset(homepage.brandStory);
        newsletterForm.reset(homepage.newsletter);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [heroForm, featuredForm, storyForm, newsletterForm]);

  const toggleSection = (
    section: "hero" | "featuredProducts" | "brandStory" | "newsletter"
  ) => {
    setPageData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        enabled: !prev[section].enabled,
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const heroValues = heroForm.getValues();
      const featuredValues = featuredForm.getValues();
      const storyValues = storyForm.getValues();
      const newsletterValues = newsletterForm.getValues();

      const nextHomepage: SiteConfig["homepage"] = {
        hero: {
          ...pageData.hero,
          ...heroValues,
          enabled: pageData.hero.enabled,
          backgroundImage: pageData.hero.backgroundImage,
        },
        featuredProducts: {
          ...pageData.featuredProducts,
          ...featuredValues,
          enabled: pageData.featuredProducts.enabled,
          showPrices: pageData.featuredProducts.showPrices,
          productsToShow: Number(featuredValues.productsToShow) || 3,
          selectedProducts: pageData.featuredProducts.selectedProducts,
        },
        brandStory: {
          ...pageData.brandStory,
          ...storyValues,
          enabled: pageData.brandStory.enabled,
          paragraphs: storyValues.paragraphs.filter((p) => p.trim().length > 0),
          image: pageData.brandStory.image,
        },
        newsletter: {
          ...pageData.newsletter,
          ...newsletterValues,
          enabled: pageData.newsletter.enabled,
        },
        sectionOrder: pageData.sectionOrder,
      };

      const res = await fetch("/api/admin/landing-page", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homepage: nextHomepage }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to save landing page",
          description: payload?.error?.message || "Please check all fields.",
          variant: "destructive",
        });
        return;
      }

      setPageData(nextHomepage);
      await refreshConfig();
      toast({
        title: "Landing page saved",
        description: "Changes are live on the storefront.",
      });
    } finally {
      setSaving(false);
    }
  };

  const addParagraph = () => {
    const currentParagraphs = storyForm.getValues("paragraphs");
    const updated = [...currentParagraphs, ""];
    storyForm.setValue("paragraphs", updated);
    setPageData((prev) => ({
      ...prev,
      brandStory: { ...prev.brandStory, paragraphs: updated },
    }));
  };

  const removeParagraph = (index: number) => {
    const currentParagraphs = storyForm.getValues("paragraphs");
    const newParagraphs = currentParagraphs.filter((_, i) => i !== index);
    storyForm.setValue("paragraphs", newParagraphs);
    setPageData((prev) => ({
      ...prev,
      brandStory: { ...prev.brandStory, paragraphs: newParagraphs },
    }));
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        Loading landing page configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display tracking-wider">Landing Page</h1>
          <p className="text-muted-foreground mt-1">
            Customize every aspect of your storefront homepage
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" asChild>
            <a href="/" target="_blank" rel="noopener noreferrer">
              <Eye className="h-4 w-4" />
              Preview
            </a>
          </Button>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Section Visibility Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Layout className="h-5 w-5" />
            Section Visibility
          </CardTitle>
          <CardDescription>Toggle homepage sections on or off</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { key: "hero" as const, label: "Hero Section", icon: Megaphone },
              { key: "featuredProducts" as const, label: "Featured Products", icon: Palette },
              { key: "brandStory" as const, label: "Brand Story", icon: Type },
              { key: "newsletter" as const, label: "Newsletter", icon: LinkIcon },
            ].map((section) => (
              <div
                key={section.key}
                className="flex items-center justify-between p-3 border border-border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <section.icon className="h-4 w-4" />
                  <span className="font-medium">{section.label}</span>
                </div>
                <Switch
                  checked={pageData[section.key].enabled}
                  onCheckedChange={() => toggleSection(section.key)}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Section Editors */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="h-auto w-full flex-wrap justify-start sm:grid sm:grid-cols-4">
          <TabsTrigger value="hero" className="gap-2">
            <Megaphone className="h-4 w-4" />
            Hero
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-2">
            <Palette className="h-4 w-4" />
            Products
          </TabsTrigger>
          <TabsTrigger value="story" className="gap-2">
            <Type className="h-4 w-4" />
            Story
          </TabsTrigger>
          <TabsTrigger value="newsletter" className="gap-2">
            <LinkIcon className="h-4 w-4" />
            Newsletter
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hero" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Hero Section</CardTitle>
              <CardDescription>
                The main banner that visitors see first on your homepage
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="hero-tagline">Tagline</Label>
                    <Input id="hero-tagline" {...heroForm.register("tagline")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hero-heading">Main Heading</Label>
                    <Input id="hero-heading" {...heroForm.register("heading")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hero-subheading">Subheading</Label>
                    <Input id="hero-subheading" {...heroForm.register("subheading")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hero-description">Description</Label>
                    <Textarea
                      id="hero-description"
                      {...heroForm.register("description")}
                      rows={4}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <ImageUploader
                    key={pageData.hero.backgroundImage || "hero-empty"}
                    value={pageData.hero.backgroundImage}
                    onChange={(url) => {
                      setPageData((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, backgroundImage: url },
                      }));
                      heroForm.setValue("backgroundImage", url);
                    }}
                    aspectRatio="hero"
                    label="Background Image"
                    hint="Recommended: 1920x1080px for best quality"
                  />

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Primary Button Text</Label>
                      <Input {...heroForm.register("primaryButtonText")} />
                    </div>
                    <div className="space-y-2">
                      <Label>Primary Button Link</Label>
                      <Input {...heroForm.register("primaryButtonLink")} />
                    </div>
                    <div className="space-y-2">
                      <Label>Secondary Button Text</Label>
                      <Input {...heroForm.register("secondaryButtonText")} />
                    </div>
                    <div className="space-y-2">
                      <Label>Secondary Button Link</Label>
                      <Input {...heroForm.register("secondaryButtonLink")} />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Featured Products Section</CardTitle>
              <CardDescription>
                Showcase your signature fragrances on the homepage
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tagline</Label>
                    <Input {...featuredForm.register("tagline")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Heading</Label>
                    <Input {...featuredForm.register("heading")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea {...featuredForm.register("description")} rows={3} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Button Text</Label>
                      <Input {...featuredForm.register("ctaButtonText")} />
                    </div>
                    <div className="space-y-2">
                      <Label>Button Link</Label>
                      <Input {...featuredForm.register("ctaButtonLink")} />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Prices</Label>
                      <p className="text-xs text-muted-foreground">
                        Display product prices in grid
                      </p>
                    </div>
                    <Switch
                      checked={pageData.featuredProducts.showPrices}
                      onCheckedChange={(checked) =>
                        setPageData((prev) => ({
                          ...prev,
                          featuredProducts: {
                            ...prev.featuredProducts,
                            showPrices: checked,
                          },
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Number of Products</Label>
                    <Input
                      type="number"
                      min={1}
                      max={12}
                      {...featuredForm.register("productsToShow", {
                        valueAsNumber: true,
                      })}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="story" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Brand Story Section</CardTitle>
              <CardDescription>
                Share your brand&apos;s heritage and values
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tagline</Label>
                    <Input {...storyForm.register("tagline")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Heading</Label>
                    <Input {...storyForm.register("heading")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Quote</Label>
                    <Textarea {...storyForm.register("quote")} rows={2} />
                  </div>
                  <div className="space-y-2">
                    <Label>Signature</Label>
                    <Input {...storyForm.register("signature")} />
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Paragraphs</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addParagraph}
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Add Paragraph
                      </Button>
                    </div>
                    {pageData.brandStory.paragraphs.map((_, index) => (
                      <div key={index} className="relative">
                        <Textarea
                          {...storyForm.register(`paragraphs.${index}`)}
                          rows={3}
                          placeholder={`Paragraph ${index + 1}`}
                        />
                        {pageData.brandStory.paragraphs.length > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 h-6 w-6"
                            onClick={() => removeParagraph(index)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <ImageUploader
                    key={pageData.brandStory.image || "story-empty"}
                    value={pageData.brandStory.image}
                    onChange={(url) => {
                      setPageData((prev) => ({
                        ...prev,
                        brandStory: { ...prev.brandStory, image: url },
                      }));
                      storyForm.setValue("image", url);
                    }}
                    aspectRatio="square"
                    label="Section Image"
                    hint="Square format recommended"
                  />

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Button Text</Label>
                      <Input {...storyForm.register("ctaButtonText")} />
                    </div>
                    <div className="space-y-2">
                      <Label>Button Link</Label>
                      <Input {...storyForm.register("ctaButtonLink")} />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="newsletter" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Newsletter Section</CardTitle>
              <CardDescription>
                Capture email subscribers with a compelling call to action
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tagline</Label>
                    <Input {...newsletterForm.register("tagline")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Heading</Label>
                    <Input {...newsletterForm.register("heading")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea {...newsletterForm.register("description")} rows={3} />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Button Text</Label>
                    <Input {...newsletterForm.register("buttonText")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Disclaimer Text</Label>
                    <Textarea {...newsletterForm.register("disclaimer")} rows={2} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
