"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, MoreHorizontal, Trash2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { DiscountFormModal } from "@/components/admin/DiscountFormModal";
import { useToast } from "@/hooks/use-toast";
import { formatBDT } from "@/lib/utils";

interface AdminDiscount {
  id: string;
  code: string;
  type: "percentage" | "fixed_amount" | "free_shipping";
  value: number;
  usageCount: number;
  usageLimit: number | null;
  status: string;
  isActive: boolean;
  expiresAt: string | null;
}

export default function AdminDiscountsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [discounts, setDiscounts] = useState<AdminDiscount[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadDiscounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/discounts");
      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.data?.discounts) {
        setDiscounts(payload.data.discounts);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDiscounts();
  }, [loadDiscounts]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Copied!",
      description: `Discount code ${code} copied to clipboard.`,
    });
  };

  const handleToggle = async (discount: AdminDiscount, nextActive: boolean) => {
    const res = await fetch(`/api/admin/discounts/${discount.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    if (!res.ok) {
      toast({
        title: "Failed to update discount",
        variant: "destructive",
      });
      return;
    }
    setDiscounts((prev) =>
      prev.map((d) =>
        d.id === discount.id
          ? { ...d, isActive: nextActive, status: nextActive ? "active" : "inactive" }
          : d
      )
    );
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/discounts/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast({ title: "Failed to delete discount", variant: "destructive" });
      return;
    }
    setDiscounts((prev) => prev.filter((d) => d.id !== id));
    toast({ title: "Discount deleted" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display tracking-wider">Discounts</h1>
          <p className="text-muted-foreground mt-1">
            Manage discount codes and promotions
          </p>
        </div>
        <Button className="gap-2" onClick={() => setIsModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Discount
        </Button>
      </div>

      <DiscountFormModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSuccess={loadDiscounts}
      />

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Usage</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    Loading discounts...
                  </TableCell>
                </TableRow>
              ) : discounts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    No discount codes created yet.
                  </TableCell>
                </TableRow>
              ) : (
                discounts.map((discount) => (
                  <TableRow key={discount.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <code className="bg-muted px-2 py-1 rounded text-sm font-mono">
                          {discount.code}
                        </code>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => handleCopyCode(discount.code)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">
                      {discount.type.replace("_", " ")}
                    </TableCell>
                    <TableCell>
                      {discount.type === "percentage" && `${discount.value}%`}
                      {discount.type === "fixed_amount" && formatBDT(discount.value)}
                      {discount.type === "free_shipping" && "Free Shipping"}
                    </TableCell>
                    <TableCell>
                      {discount.usageCount}
                      {discount.usageLimit ? ` / ${discount.usageLimit}` : ""}
                    </TableCell>
                    <TableCell>{discount.expiresAt || "No expiry"}</TableCell>
                    <TableCell>
                      <Switch
                        checked={discount.isActive}
                        onCheckedChange={(checked) => handleToggle(discount, checked)}
                      />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="gap-2 text-destructive"
                            onClick={() => handleDelete(discount.id)}
                          >
                            <Trash2 className="h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
