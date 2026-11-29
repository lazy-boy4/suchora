"use client";

import { useEffect, useState } from "react";
import { FileText, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

interface ContentEntry {
  slug: string;
  title: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
  status: "draft" | "published";
}

const contentTypes = [
  { id: "privacy", label: "Privacy Policy" },
  { id: "terms", label: "Terms of Service" },
  { id: "shipping", label: "Shipping & Returns" },
  { id: "faq", label: "FAQ" },
  { id: "about", label: "About / Story" },
];

export default function AdminContentPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("privacy");
  const [pagesMap, setPagesMap] = useState<Record<string, ContentEntry>>(() =>
    Object.fromEntries(
      contentTypes.map((t) => [
        t.id,
        {
          slug: t.id,
          title: t.label,
          content: "",
          metaTitle: "",
          metaDescription: "",
          status: "draft",
        },
      ])
    )
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/content")
      .then((res) => res.json())
      .then((payload) => {
        if (!active || !Array.isArray(payload?.data?.pages)) return;
        setPagesMap((prev) => {
          const next = { ...prev };
          for (const row of payload.data.pages as Array<{
            slug: string;
            title?: string;
            content?: string;
            metaTitle?: string | null;
            metaDescription?: string | null;
            status?: string;
          }>) {
            if (next[row.slug]) {
              next[row.slug] = {
                slug: row.slug,
                title: row.title || next[row.slug].title,
                content: row.content ?? "",
                metaTitle: row.metaTitle ?? "",
                metaDescription: row.metaDescription ?? "",
                status: row.status === "published" ? "published" : "draft",
              };
            }
          }
          return next;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateCurrent = (patch: Partial<ContentEntry>) => {
    setPagesMap((prev) => ({
      ...prev,
      [activeTab]: { ...prev[activeTab], ...patch },
    }));
  };

  const handleSave = async () => {
    const entry = pagesMap[activeTab];
    if (!entry) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: entry.slug,
          title: entry.title,
          content: entry.content,
          metaTitle: entry.metaTitle || null,
          metaDescription: entry.metaDescription || null,
          status: entry.status,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to save content",
          description: payload?.error?.message || "Try again.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: `${entry.title} saved` });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display tracking-wider">Content</h1>
          <p className="text-muted-foreground mt-1">Edit site content and policies</p>
        </div>
        <Button className="gap-2" onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Current Page"}
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6 h-auto max-w-full flex-wrap justify-start">
              {contentTypes.map((type) => (
                <TabsTrigger key={type.id} value={type.id} className="gap-2">
                  <FileText className="h-4 w-4" /> {type.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {contentTypes.map((type) => {
              const entry = pagesMap[type.id];
              return (
                <TabsContent key={type.id} value={type.id}>
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <p className="text-sm text-muted-foreground">
                        Edit the {type.label.toLowerCase()} content. Markdown is supported.
                      </p>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={entry.status === "published"}
                          onCheckedChange={(checked) =>
                            updateCurrent({ status: checked ? "published" : "draft" })
                          }
                        />
                        <Label>Published</Label>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Page Title</Label>
                        <Input
                          value={entry.title}
                          onChange={(e) => updateCurrent({ title: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>SEO Title</Label>
                        <Input
                          maxLength={60}
                          value={entry.metaTitle}
                          onChange={(e) => updateCurrent({ metaTitle: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Content</Label>
                      <Textarea
                        rows={18}
                        value={entry.content}
                        onChange={(e) => updateCurrent({ content: e.target.value })}
                        placeholder={`Enter ${type.label} content...`}
                        className="font-mono text-sm"
                      />
                    </div>
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
