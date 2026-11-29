"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, MoreHorizontal, Edit, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface AdminCollection {
  id: string;
  name: string;
  slug: string;
  description: string;
  productCount: number;
  image: string;
  status: string;
}

export default function AdminCollectionsPage() {
  const { toast } = useToast();
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCollections = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/collections");
      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.data?.collections) {
        setCollections(payload.data.collections);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/collections/${id}`, { method: "DELETE" });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      toast({
        title: "Failed to delete collection",
        description: payload?.error?.message || "Try again.",
        variant: "destructive",
      });
      return;
    }
    setCollections((prev) => prev.filter((c) => c.id !== id));
    toast({ title: "Collection deleted" });
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= collections.length) return;
    const next = [...collections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setCollections(next);
    await fetch("/api/admin/collections/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: next.map((c) => c.id) }),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display tracking-wider">Collections</h1>
          <p className="text-muted-foreground mt-1">
            Organize your products into collections
          </p>
        </div>
        <Link href="/admin/collections/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Add Collection
          </Button>
        </Link>
      </div>

      {/* Collections grid */}
      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Loading collections...
          </CardContent>
        </Card>
      ) : collections.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No collections created yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection, index) => (
            <Card key={collection.id} className="overflow-hidden">
              <div className="relative h-40">
                <img
                  src={collection.image}
                  alt={collection.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                <div className="absolute top-2 left-2 flex gap-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="h-7 w-7"
                    disabled={index === 0}
                    onClick={() => handleMove(index, -1)}
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="h-7 w-7"
                    disabled={index === collections.length - 1}
                    onClick={() => handleMove(index, 1)}
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </div>
                <div className="absolute top-2 right-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="secondary" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link
                          href={`/admin/collections/${collection.id}/edit`}
                          className="flex items-center gap-2"
                        >
                          <Edit className="h-4 w-4" /> Edit
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="gap-2 text-destructive"
                        onClick={() => handleDelete(collection.id)}
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-lg">{collection.name}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {collection.description}
                    </p>
                  </div>
                  <Badge
                    variant="secondary"
                    className={
                      collection.status === "active"
                        ? "bg-emerald-500/10 text-emerald-500"
                        : "bg-muted text-muted-foreground"
                    }
                  >
                    {collection.status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-3">
                  {collection.productCount} products
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
