"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Trash2, Eye, X, Plus } from "lucide-react";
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

interface ProductVariant {
  id: string;
  size: string;
  price: number;
  sku: string;
  stock: number;
}

interface ProductFormData {
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  category: string;
  collection: string;
  status: "draft" | "active" | "archived";
  featured: boolean;
  variants: ProductVariant[];
  images: string[];
  seoTitle: string;
  seoDescription: string;
  notes: string[];
}

export function ProductEditorClient({ productId }: { productId?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const isEditing = Boolean(productId);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploaderNonce, setUploaderNonce] = useState(0);
  const [collections, setCollections] = useState<
    Array<{ slug: string; name: string }>
  >([]);

  const [formData, setFormData] = useState<ProductFormData>({
    name: "",
    slug: "",
    description: "",
    shortDescription: "",
    category: "",
    collection: "",
    status: "draft",
    featured: false,
    variants: [{ id: "v0", size: "50ml", price: 0, sku: "", stock: 0 }],
    images: [],
    seoTitle: "",
    seoDescription: "",
    notes: ["", "", ""],
  });

  useEffect(() => {
    fetch("/api/admin/collections")
      .then((res) => res.json())
      .then((payload) => {
        if (payload?.data?.collections) {
          setCollections(payload.data.collections);
        }
      })
      .catch(() => {});

    if (!productId) return;
    let active = true;
    fetch(`/api/admin/products/${productId}`)
      .then((res) => res.json())
      .then((payload) => {
        const p = payload?.data?.product;
        if (!active || !p) return;
        setFormData({
          name: p.name ?? "",
          slug: p.slug ?? "",
          description: p.description ?? "",
          shortDescription: p.shortDescription ?? "",
          category: p.category ?? "",
          collection: p.collection ?? "",
          status:
            p.status === "active" || p.status === "archived"
              ? p.status
              : "draft",
          featured: Boolean(p.featured),
          variants:
            Array.isArray(p.variants) && p.variants.length > 0
              ? p.variants
              : [
                  {
                    id: "v0",
                    size: "50ml",
                    price: Number(p.price) || 0,
                    sku: "",
                    stock: 0,
                  },
                ],
          images: Array.isArray(p.images) ? p.images : [],
          seoTitle: p.seoTitle ?? "",
          seoDescription: p.seoDescription ?? "",
          notes:
            Array.isArray(p.notes) && p.notes.length > 0
              ? p.notes
              : ["", "", ""],
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const updateField = <K extends keyof ProductFormData>(
    field: K,
    value: ProductFormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const updateVariant = (
    index: number,
    field: keyof ProductVariant,
    value: string | number
  ) => {
    const updated = [...formData.variants];
    updated[index] = { ...updated[index], [field]: value };
    updateField("variants", updated);
  };

  const addVariant = () => {
    updateField("variants", [
      ...formData.variants,
      { id: `v_${Date.now()}`, size: "", price: 0, sku: "", stock: 0 },
    ]);
  };

  const removeVariant = (index: number) => {
    if (formData.variants.length > 1) {
      updateField(
        "variants",
        formData.variants.filter((_, i) => i !== index)
      );
    }
  };

  const updateNote = (index: number, value: string) => {
    const updated = [...formData.notes];
    updated[index] = value;
    updateField("notes", updated);
  };

  const generateSlug = (name: string) =>
    name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

  const handleNameChange = (name: string) => {
    updateField("name", name);
    if (!isEditing) {
      updateField("slug", generateSlug(name));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const endpoint = isEditing
        ? `/api/admin/products/${productId}`
        : "/api/admin/products";
      const method = isEditing ? "PUT" : "POST";

      const cleanVariants = formData.variants
        .filter((v) => v.size.trim().length > 0)
        .map((v) => ({
          size: v.size.trim(),
          price: Number(v.price) || 0,
          sku: v.sku.trim() || null,
          stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
        }));

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug,
          description: formData.description || null,
          shortDescription: formData.shortDescription || null,
          category: formData.category || null,
          collectionSlug: formData.collection || null,
          status: formData.status,
          featured: formData.featured,
          variants: cleanVariants,
          price: cleanVariants[0]?.price ?? 0,
          images: formData.images.filter(Boolean),
          seoTitle: formData.seoTitle || null,
          seoDescription: formData.seoDescription || null,
          notes: formData.notes.map((n) => n.trim()).filter(Boolean),
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to save product",
          description: payload?.error?.message || "Check fields and try again.",
          variant: "destructive",
        });
        return;
      }

      toast({ title: isEditing ? "Product updated" : "Product created" });
      router.push("/admin/products");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!productId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "DELETE",
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to delete product",
          description:
            payload?.error?.message || "Permission denied or error occurred.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Product deleted" });
      router.push("/admin/products");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        Loading product...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/admin/products")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display tracking-wider">
              {isEditing ? "Edit Product" : "New Product"}
            </h1>
            <p className="text-muted-foreground mt-1">
              {isEditing
                ? "Update product details"
                : "Add a new perfume to your collection"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {formData.slug && (
            <Link href={`/product/${formData.slug}`} target="_blank">
              <Button variant="outline" className="gap-2">
                <Eye className="h-4 w-4" /> Preview
              </Button>
            </Link>
          )}
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Product"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="name">Product Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g., Suchora Primal"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="slug">URL Slug</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                    placeholder="suchora-primal"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    /product/{formData.slug || "slug"}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="shortDesc">Short Description</Label>
                  <Input
                    id="shortDesc"
                    value={formData.shortDescription}
                    onChange={(e) =>
                      updateField("shortDescription", e.target.value)
                    }
                    placeholder="A bold, sophisticated fragrance..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="description">Full Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Detailed product description..."
                    rows={5}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Fragrance notes */}
          <Card>
            <CardHeader>
              <CardTitle>Fragrance Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.notes.map((note, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={note}
                    onChange={(e) => updateNote(index, e.target.value)}
                    placeholder={`Note ${index + 1} (e.g., Bergamot, Oud, Vanilla)`}
                  />
                  {formData.notes.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        updateField(
                          "notes",
                          formData.notes.filter((_, i) => i !== index)
                        )
                      }
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                variant="outline"
                onClick={() => updateField("notes", [...formData.notes, ""])}
                className="gap-2"
              >
                <Plus className="h-4 w-4" /> Add Note
              </Button>
            </CardContent>
          </Card>

          {/* Variants */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Variants &amp; Pricing</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={addVariant}
                className="gap-2"
              >
                <Plus className="h-4 w-4" /> Add Variant
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {formData.variants.map((variant, index) => (
                  <div
                    key={variant.id}
                    className="relative grid gap-4 sm:grid-cols-4 p-4 border border-border rounded"
                  >
                    {formData.variants.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => removeVariant(index)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                    <div>
                      <Label>Size</Label>
                      <Input
                        value={variant.size}
                        onChange={(e) =>
                          updateVariant(index, "size", e.target.value)
                        }
                        placeholder="e.g., 50ml"
                      />
                    </div>
                    <div>
                      <Label>Price (৳)</Label>
                      <Input
                        type="number"
                        value={variant.price}
                        onChange={(e) =>
                          updateVariant(
                            index,
                            "price",
                            parseFloat(e.target.value) || 0
                          )
                        }
                      />
                    </div>
                    <div>
                      <Label>SKU</Label>
                      <Input
                        value={variant.sku}
                        onChange={(e) =>
                          updateVariant(index, "sku", e.target.value)
                        }
                        placeholder="SUC-PRM-50"
                      />
                    </div>
                    <div>
                      <Label>Stock</Label>
                      <Input
                        type="number"
                        value={variant.stock}
                        onChange={(e) =>
                          updateVariant(
                            index,
                            "stock",
                            parseInt(e.target.value, 10) || 0
                          )
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Images */}
          <Card>
            <CardHeader>
              <CardTitle>Images</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {formData.images.map((img, idx) => (
                    <div
                      key={`${img}-${idx}`}
                      className="relative group aspect-square rounded border border-border overflow-hidden bg-muted"
                    >
                      <img
                        src={img}
                        alt={`Product ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-1 right-1 h-6 w-6"
                        onClick={() =>
                          updateField(
                            "images",
                            formData.images.filter((_, i) => i !== idx)
                          )
                        }
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <ImageUploader
                key={uploaderNonce}
                aspectRatio="square"
                label="Upload Product Image"
                hint="PNG, JPG, WebP up to 5MB. First image is primary."
                onChange={(url) => {
                  if (url) {
                    updateField("images", [...formData.images, url]);
                    setUploaderNonce((n) => n + 1);
                  }
                }}
              />
            </CardContent>
          </Card>

          {/* SEO */}
          <Card>
            <CardHeader>
              <CardTitle>SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="seoTitle">Meta Title</Label>
                <Input
                  id="seoTitle"
                  value={formData.seoTitle}
                  onChange={(e) => updateField("seoTitle", e.target.value)}
                  placeholder="Suchora Primal | Luxury Perfume"
                  maxLength={60}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.seoTitle.length}/60 characters
                </p>
              </div>
              <div>
                <Label htmlFor="seoDesc">Meta Description</Label>
                <Textarea
                  id="seoDesc"
                  value={formData.seoDescription}
                  onChange={(e) =>
                    updateField("seoDescription", e.target.value)
                  }
                  placeholder="Discover Suchora Primal, a bold fragrance..."
                  rows={3}
                  maxLength={160}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.seoDescription.length}/160 characters
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                value={formData.status}
                onValueChange={(v: "draft" | "active" | "archived") =>
                  updateField("status", v)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center justify-between">
                <Label htmlFor="featured">Featured Product</Label>
                <Switch
                  id="featured"
                  checked={formData.featured}
                  onCheckedChange={(v) => updateField("featured", v)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => updateField("category", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="For Him">For Him</SelectItem>
                    <SelectItem value="For Her">For Her</SelectItem>
                    <SelectItem value="Unisex">Unisex</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Collection</Label>
                <Select
                  value={formData.collection}
                  onValueChange={(v) => updateField("collection", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select collection" />
                  </SelectTrigger>
                  <SelectContent>
                    {collections.map((c) => (
                      <SelectItem key={c.slug} value={c.slug}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {isEditing && (
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  variant="destructive"
                  className="w-full gap-2"
                  disabled={deleting}
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  {deleting ? "Deleting..." : "Delete Product"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
