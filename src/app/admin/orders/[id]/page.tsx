"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  Mail,
  MapPin,
  CreditCard,
  Clock,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { formatBDT } from "@/lib/utils";

interface OrderDetailData {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  customer: { name: string; email: string; phone: string };
  shipping: {
    address: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    method: string;
    provider?: string | null;
    trackingNumber?: string | null;
  };
  payment: { method: string; status: string };
  items: {
    id: string;
    name: string;
    variant: string;
    price: number;
    quantity: number;
    image: string;
  }[];
  subtotal: number;
  shipping_cost: number;
  tax: number;
  discount: number;
  total: number;
  internalNotes: string;
  timeline: { id: string; event: string; date: string }[];
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-500",
  confirmed: "bg-blue-500/10 text-blue-500",
  processing: "bg-blue-500/10 text-blue-500",
  shipped: "bg-purple-500/10 text-purple-500",
  delivered: "bg-emerald-500/10 text-emerald-500",
  cancelled: "bg-destructive/10 text-destructive",
  refunded: "bg-muted text-muted-foreground",
};

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const { toast } = useToast();
  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [nextStatus, setNextStatus] = useState("pending");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [saving, setSaving] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}`);
      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.data?.order) {
        const fetched: OrderDetailData = payload.data.order;
        setOrder(fetched);
        setNextStatus(fetched.status);
        setTrackingNumber(fetched.shipping.trackingNumber ?? "");
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleStatusUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          trackingNumber: trackingNumber.trim() || undefined,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to update status",
          description: payload?.error?.message || "Try again.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Order status updated" });
      loadOrder();
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async () => {
    if (!id || !noteInput.trim()) return;
    const res = await fetch(`/api/admin/orders/${id}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: noteInput.trim() }),
    });
    if (res.ok) {
      setNoteInput("");
      toast({ title: "Note added" });
      loadOrder();
    }
  };

  const handleRefund = async () => {
    if (!id) return;
    const res = await fetch(`/api/admin/orders/${id}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Admin initiated refund" }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      toast({
        title: "Refund failed",
        description: payload?.error?.message || "Permission denied or error.",
        variant: "destructive",
      });
      return;
    }
    toast({ title: "Order refunded" });
    loadOrder();
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/admin/orders")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display tracking-wider">Order Not Found</h1>
          </div>
        </div>
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <p className="text-muted-foreground">Unable to find this order.</p>
            <Button variant="outline" onClick={() => router.push("/admin/orders")}>
              Back to Orders
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/admin/orders")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-display tracking-wider">
                #{order.orderNumber}
              </h1>
              <Badge
                variant="secondary"
                className={`capitalize ${statusColors[order.status] || "bg-muted text-foreground"}`}
              >
                {order.status}
              </Badge>
            </div>
            <p className="text-muted-foreground mt-1">
              Placed on {new Date(order.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <a href={`mailto:${order.customer.email}`}>
            <Button variant="outline" className="gap-2">
              <Mail className="h-4 w-4" /> Email Customer
            </Button>
          </a>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order items */}
          <Card>
            <CardHeader>
              <CardTitle>Order Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="h-16 w-16 bg-muted rounded overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">{item.variant}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatBDT(item.price)}</p>
                      <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatBDT(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>
                    {order.shipping_cost === 0 ? "Free" : formatBDT(order.shipping_cost)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{formatBDT(order.tax)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>Discount</span>
                    <span>-{formatBDT(order.discount)}</span>
                  </div>
                )}
                <Separator className="my-2" />
                <div className="flex justify-between font-medium text-base">
                  <span>Total</span>
                  <span>{formatBDT(order.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timeline & Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Order Timeline &amp; Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {order.internalNotes && (
                <div className="p-3 rounded bg-muted/50 border border-border text-sm whitespace-pre-wrap">
                  {order.internalNotes}
                </div>
              )}

              <div className="flex gap-2">
                <Textarea
                  placeholder="Add an internal note..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  rows={2}
                />
                <Button variant="outline" onClick={handleAddNote}>
                  Add Note
                </Button>
              </div>

              <div className="space-y-4">
                {order.timeline.map((event, index) => (
                  <div key={event.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <Clock className="h-4 w-4 text-primary" />
                      </div>
                      {index < order.timeline.length - 1 && (
                        <div className="w-px h-full bg-border flex-1 mt-2" />
                      )}
                    </div>
                    <div className="pb-4">
                      <p className="font-medium">{event.event}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(event.date).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Update Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={nextStatus} onValueChange={setNextStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="shipped">Shipped</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <div className="space-y-1">
                <Label htmlFor="trackingNumber">Tracking Number</Label>
                <Input
                  id="trackingNumber"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Courier tracking ID"
                />
              </div>
              <Button className="w-full" onClick={handleStatusUpdate} disabled={saving}>
                {saving ? "Updating..." : "Update Status"}
              </Button>
              {order.status !== "refunded" && (
                <Button
                  variant="outline"
                  className="w-full gap-2 text-destructive"
                  onClick={handleRefund}
                >
                  <RotateCcw className="h-4 w-4" />
                  Issue Refund
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="font-medium">{order.customer.name}</p>
              <p className="text-sm text-muted-foreground">{order.customer.email}</p>
              {order.customer.phone && (
                <p className="text-sm text-muted-foreground">{order.customer.phone}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <MapPin className="h-4 w-4" />
              <CardTitle>Shipping Address</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p>{order.shipping.address}</p>
              <p>
                {order.shipping.city}
                {order.shipping.state ? `, ${order.shipping.state}` : ""} {order.shipping.zip}
              </p>
              <p>{order.shipping.country}</p>
              <p className="text-muted-foreground mt-3">{order.shipping.method}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <CreditCard className="h-4 w-4" />
              <CardTitle>Payment</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p className="uppercase">{order.payment.method}</p>
              <p className="text-muted-foreground capitalize">
                Status: {order.payment.status}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
