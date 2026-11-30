"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { useToast } from "@/hooks/use-toast";

const collectionSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase with hyphens"),
  description: z.string().max(500).optional(),
  status: z.enum(["active", "draft"]),
  seoTitle: z.string().max(60).optional(),
  seoDescription: z.string().max(160).optional(),
});

type CollectionFormData = z.infer<typeof collectionSchema>;

export function CollectionEditorClient({
  collectionId,
}: {
  collectionId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const isEditing = Boolean(collectionId);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [imageUrl, setImageUrl] = useState<string>("");
  const [isFeatured, setIsFeatured] = useState(false);

  const form = useForm<CollectionFormData>({
    resolver: zodResolver(collectionSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      status: "draft",
      seoTitle: "",
      seoDescription: "",
    },
  });

  useEffect(() => {
    if (!collectionId) return;
    let active = true;
    fetch(`/api/admin/collections/${collectionId}`)
      .then((res) => res.json())
      .then((payload) => {
        const col = payload?.data?.collection;
        if (!active || !col) return;
        form.reset({
          name: col.name ?? "",
          slug: col.slug ?? "",
          description: col.description ?? "",
          status: col.status === "active" ? "active" : "draft",
          seoTitle: col.seoTitle ?? "",
          seoDescription: col.seoDescription ?? "",
        });
        setImageUrl(col.imageUrl ?? "");
        setIsFeatured(Boolean(col.isFeatured));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [collectionId, form]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    form.setValue("name", e.target.value);
    if (!isEditing) {
      const slug = e.target.value
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
      form.setValue("slug", slug);
    }
  };

  const onSubmit = async (data: CollectionFormData) => {
    setSaving(true);
    try {
      const endpoint = isEditing
        ? `/api/admin/collections/${collectionId}`
        : "/api/admin/collections";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          imageUrl: imageUrl || null,
          isFeatured,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to save collection",
          description: payload?.error?.message || "Try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: isEditing ? "Collection updated" : "Collection created",
        description: `${data.name} has been saved successfully.`,
      });
      router.push("/admin/collections");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        Loading collection...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/admin/collections")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-display tracking-wider">
            {isEditing ? "Edit Collection" : "New Collection"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isEditing
              ? "Update collection details"
              : "Create a new product collection"}
          </p>
        </div>
        <Button
          onClick={form.handleSubmit(onSubmit)}
          disabled={saving}
          className="gap-2"
        >
          <Save className="h-4 w-4" />
          {saving
            ? "Saving..."
            : isEditing
              ? "Save Changes"
              : "Create Collection"}
        </Button>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid lg:grid-cols-3 gap-6"
      >
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Collection Name</Label>
                <Input
                  id="name"
                  {...form.register("name")}
                  onChange={handleNameChange}
                  placeholder="e.g., Signature Collection"
                />
                {form.formState.errors.name && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">URL Slug</Label>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">/collections/</span>
                  <Input
                    id="slug"
                    {...form.register("slug")}
                    placeholder="signature-collection"
                    className="flex-1"
                  />
                </div>
                {form.formState.errors.slug && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.slug.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...form.register("description")}
                  placeholder="Write a description for this collection..."
                  rows={4}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display">Collection Image</CardTitle>
            </CardHeader>
            <CardContent>
              <ImageUploader
                key={imageUrl || "empty"}
                value={imageUrl}
                onChange={setImageUrl}
                aspectRatio="landscape"
                label=""
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display">SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="seoTitle">SEO Title</Label>
                <Input
                  id="seoTitle"
                  {...form.register("seoTitle")}
                  placeholder="Collection Name | Suchora"
                  maxLength={60}
                />
                <p className="text-xs text-muted-foreground">
                  {form.watch("seoTitle")?.length || 0}/60 characters
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="seoDescription">SEO Description</Label>
                <Textarea
                  id="seoDescription"
                  {...form.register("seoDescription")}
                  placeholder="Brief description for search engines..."
                  rows={2}
                  maxLength={160}
                />
                <p className="text-xs text-muted-foreground">
                  {form.watch("seoDescription")?.length || 0}/160 characters
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Visibility</Label>
                <Select
                  value={form.watch("status")}
                  onValueChange={(value: "active" | "draft") =>
                    form.setValue("status", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">Featured Collection</p>
                  <p className="text-xs text-muted-foreground">
                    Show on homepage
                  </p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
