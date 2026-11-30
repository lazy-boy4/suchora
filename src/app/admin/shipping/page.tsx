"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Package,
  Truck,
  Globe,
  Plus,
  Edit,
  Trash2,
  MoreHorizontal,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { parseNullableNumber } from "@/lib/siteConfigEditor";
import { formatBDT } from "@/lib/utils";
import type { SiteConfig } from "@/lib/siteConfig";

type ShippingZone = SiteConfig["commerce"]["shipping"]["zones"][number];

const shippingZoneSchema = z.object({
  name: z.string().min(1, "Zone name is required").max(100),
  regions: z.string().min(1, "At least one region is required"),
  deliveryFee: z.string().optional(),
  freeShippingThreshold: z.string().optional(),
  estimatedDays: z.string(),
});

type ShippingZoneFormData = z.infer<typeof shippingZoneSchema>;

export default function AdminShippingPage() {
  const { toast } = useToast();
  const { refreshConfig } = useSiteConfig();
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [carriers, setCarriers] = useState<string[]>([]);
  const [globalFreeShippingThreshold, setGlobalFreeShippingThreshold] =
    useState<number | null>(null);
  const [globalFreeShipping, setGlobalFreeShipping] = useState(false);
  const [defaultPackaging, setDefaultPackaging] = useState("box");
  const [processingTime, setProcessingTime] = useState("1-2");
  const [newCarrier, setNewCarrier] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isZoneDialogOpen, setIsZoneDialogOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<ShippingZone | null>(null);

  const form = useForm<ShippingZoneFormData>({
    resolver: zodResolver(shippingZoneSchema),
    defaultValues: {
      name: "",
      regions: "",
      deliveryFee: "",
      freeShippingThreshold: "",
      estimatedDays: "",
    },
  });

  useEffect(() => {
    let active = true;
    fetch("/api/admin/shipping")
      .then((res) => res.json())
      .then((payload) => {
        if (!active || !payload?.data?.shipping) return;
        const shipping = payload.data
          .shipping as SiteConfig["commerce"]["shipping"];
        setZones(shipping.zones ?? []);
        setCarriers(shipping.carriers ?? []);
        setGlobalFreeShippingThreshold(shipping.freeShippingThreshold ?? null);
        setGlobalFreeShipping(shipping.freeShippingThreshold !== null);
        if (payload.data.meta) {
          setDefaultPackaging(payload.data.meta.defaultPackaging ?? "box");
          setProcessingTime(payload.data.meta.processingTime ?? "1-2");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistShipping = async (
    nextZones = zones,
    nextCarriers = carriers,
    nextThreshold = globalFreeShipping ? globalFreeShippingThreshold : null
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/shipping", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shipping: {
            freeShippingThreshold: nextThreshold,
            zones: nextZones,
            carriers: nextCarriers,
          },
          defaultPackaging,
          processingTime,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to save shipping settings",
          description:
            payload?.error?.message || "Owner access required or invalid data.",
          variant: "destructive",
        });
        return;
      }
      await refreshConfig();
      toast({ title: "Shipping settings saved" });
    } finally {
      setSaving(false);
    }
  };

  const openNewZoneDialog = () => {
    setEditingZone(null);
    form.reset({
      name: "",
      regions: "",
      deliveryFee: "",
      freeShippingThreshold: "",
      estimatedDays: "",
    });
    setIsZoneDialogOpen(true);
  };

  const openEditZoneDialog = (zone: ShippingZone) => {
    setEditingZone(zone);
    form.reset({
      name: zone.name,
      regions: zone.regions.join(", "),
      deliveryFee: zone.deliveryFee !== null ? String(zone.deliveryFee) : "",
      freeShippingThreshold:
        zone.freeShippingThreshold !== null
          ? String(zone.freeShippingThreshold)
          : "",
      estimatedDays: zone.estimatedDays,
    });
    setIsZoneDialogOpen(true);
  };

  const onSaveZone = (data: ShippingZoneFormData) => {
    const parsedRegions = data.regions
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);
    const fee = parseNullableNumber(data.deliveryFee ?? "");
    const threshold = parseNullableNumber(data.freeShippingThreshold ?? "");

    const nextZones = editingZone
      ? zones.map((z) =>
          z.id === editingZone.id
            ? {
                ...z,
                name: data.name,
                regions: parsedRegions,
                deliveryFee: fee,
                freeShippingThreshold: threshold,
                estimatedDays: data.estimatedDays,
              }
            : z
        )
      : [
          ...zones,
          {
            id: `zone_${Date.now()}`,
            name: data.name,
            regions: parsedRegions,
            deliveryFee: fee,
            freeShippingThreshold: threshold,
            estimatedDays: data.estimatedDays,
            enabled: true,
          },
        ];

    setZones(nextZones);
    setIsZoneDialogOpen(false);
    persistShipping(nextZones, carriers);
  };

  const deleteZone = (zoneId: string) => {
    const nextZones = zones.filter((z) => z.id !== zoneId);
    setZones(nextZones);
    persistShipping(nextZones, carriers);
  };

  const toggleZoneActive = (zoneId: string) => {
    const nextZones = zones.map((z) =>
      z.id === zoneId ? { ...z, enabled: !z.enabled } : z
    );
    setZones(nextZones);
  };

  const addCarrier = () => {
    const trimmed = newCarrier.trim();
    if (!trimmed || carriers.includes(trimmed)) return;
    setCarriers([...carriers, trimmed]);
    setNewCarrier("");
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        Loading shipping settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display tracking-wider">Shipping</h1>
          <p className="text-muted-foreground mt-1">
            Configure Bangladesh delivery zones, rates (৳), and carriers
          </p>
        </div>
        <Button
          onClick={() => persistShipping()}
          disabled={saving}
          className="gap-2"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      {/* Global shipping settings */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Global Settings
          </CardTitle>
          <CardDescription>
            Configure storewide free delivery and fulfillment defaults
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Enable Free Shipping Threshold</p>
              <p className="text-sm text-muted-foreground">
                Offer free delivery on orders above a confirmed BDT amount
              </p>
            </div>
            <Switch
              checked={globalFreeShipping}
              onCheckedChange={(checked) => {
                setGlobalFreeShipping(checked);
                if (!checked) setGlobalFreeShippingThreshold(null);
              }}
            />
          </div>

          {globalFreeShipping && (
            <div className="pl-4 border-l-2 border-primary/20">
              <Label htmlFor="threshold">Free Shipping Threshold (৳)</Label>
              <Input
                id="threshold"
                type="number"
                value={globalFreeShippingThreshold ?? ""}
                onChange={(e) =>
                  setGlobalFreeShippingThreshold(
                    parseNullableNumber(e.target.value)
                  )
                }
                className="mt-2 max-w-[200px]"
                placeholder="Unset"
              />
              <p className="text-sm text-muted-foreground mt-1">
                {globalFreeShippingThreshold !== null
                  ? `Orders at or above ${formatBDT(globalFreeShippingThreshold)} qualify for free shipping`
                  : "Leave blank until a threshold is confirmed."}
              </p>
            </div>
          )}

          <Separator />

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Default Packaging</Label>
              <Select
                value={defaultPackaging}
                onValueChange={setDefaultPackaging}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select packaging" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="box">Standard Box</SelectItem>
                  <SelectItem value="gift">Signature Gift Box</SelectItem>
                  <SelectItem value="envelope">Padded Mailer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Order Processing Time</Label>
              <Select value={processingTime} onValueChange={setProcessingTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Select processing time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="same">Same Day</SelectItem>
                  <SelectItem value="1-2">1-2 Business Days</SelectItem>
                  <SelectItem value="2-3">2-3 Business Days</SelectItem>
                  <SelectItem value="3-5">3-5 Business Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Shipping zones */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle className="font-display flex items-center gap-2">
              <Package className="h-5 w-5" />
              Delivery Zones
            </CardTitle>
            <CardDescription>
              Define BDT delivery fees for Bangladesh regions
            </CardDescription>
          </div>
          <Button onClick={openNewZoneDialog} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Zone
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table aria-label="Shipping zones">
            <TableHeader>
              <TableRow>
                <TableHead>Zone Name</TableHead>
                <TableHead>Regions</TableHead>
                <TableHead>Delivery Fee</TableHead>
                <TableHead>Free Shipping</TableHead>
                <TableHead>Est. Delivery</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {zones.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No shipping zones configured yet.
                  </TableCell>
                </TableRow>
              ) : (
                zones.map((zone) => (
                  <TableRow key={zone.id}>
                    <TableCell className="font-medium">{zone.name}</TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {zone.regions.slice(0, 2).join(", ")}
                        {zone.regions.length > 2 &&
                          ` +${zone.regions.length - 2} more`}
                      </span>
                    </TableCell>
                    <TableCell>
                      {zone.deliveryFee !== null ? (
                        formatBDT(zone.deliveryFee)
                      ) : (
                        <span className="text-muted-foreground">Unset</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {zone.freeShippingThreshold !== null ? (
                        formatBDT(zone.freeShippingThreshold)
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>{zone.estimatedDays || "-"}</TableCell>
                    <TableCell>
                      <Switch
                        checked={zone.enabled}
                        onCheckedChange={() => toggleZoneActive(zone.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Actions for ${zone.name}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => openEditZoneDialog(zone)}
                            className="gap-2"
                          >
                            <Edit className="h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => deleteZone(zone.id)}
                            className="gap-2 text-destructive"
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

      {/* Carriers */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Delivery Partners
          </CardTitle>
          <CardDescription>
            Carriers available in checkout &amp; dispatch
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {carriers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No carriers configured yet.
              </p>
            ) : (
              carriers.map((carrier) => (
                <Badge
                  key={carrier}
                  variant="secondary"
                  className="gap-2 py-1 px-3"
                >
                  {carrier}
                  <button
                    type="button"
                    onClick={() =>
                      setCarriers(carriers.filter((c) => c !== carrier))
                    }
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${carrier}`}
                  >
                    ×
                  </button>
                </Badge>
              ))
            )}
          </div>
          <div className="flex gap-2 max-w-sm">
            <Input
              placeholder="Add carrier (e.g. Steadfast)"
              value={newCarrier}
              onChange={(e) => setNewCarrier(e.target.value)}
            />
            <Button type="button" variant="outline" onClick={addCarrier}>
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Zone Dialog */}
      <Dialog open={isZoneDialogOpen} onOpenChange={setIsZoneDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingZone ? "Edit Delivery Zone" : "Add Delivery Zone"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSaveZone)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Zone Name</Label>
              <Input
                id="name"
                {...form.register("name")}
                placeholder="e.g., Dhaka Metro"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="regions">Regions</Label>
              <Textarea
                id="regions"
                {...form.register("regions")}
                placeholder="Dhaka Metro, Gulshan, Banani (comma separated)"
                rows={3}
              />
              {form.formState.errors.regions && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.regions.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="deliveryFee">Delivery Fee (৳)</Label>
                <Input
                  id="deliveryFee"
                  type="number"
                  step="any"
                  {...form.register("deliveryFee")}
                  placeholder="Blank if unset"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="freeShippingThreshold">Free Shipping (৳)</Label>
                <Input
                  id="freeShippingThreshold"
                  type="number"
                  step="any"
                  {...form.register("freeShippingThreshold")}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimatedDays">Estimated Delivery</Label>
              <Input
                id="estimatedDays"
                {...form.register("estimatedDays")}
                placeholder="1-2 business days"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsZoneDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingZone ? "Save Changes" : "Create Zone"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
