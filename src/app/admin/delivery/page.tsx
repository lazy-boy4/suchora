"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Truck,
  Package,
  Search,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Clock,
  MapPin,
  Save,
  Settings,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
  DialogDescription,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

interface DeliveryProvider {
  id: "steadfast" | "pathao" | "redx";
  name: string;
  description: string;
  enabled: boolean;
  configured: boolean;
  credentials: {
    apiKey?: string;
    secretKey?: string;
    baseUrl?: string;
  };
}

interface Shipment {
  id: string;
  orderId: string;
  trackingNumber: string;
  provider: string;
  status: "pending" | "picked" | "in_transit" | "delivered" | "returned";
  customerName: string;
  destination: string;
  createdAt: string;
  updatedAt: string;
}

const defaultProviders: DeliveryProvider[] = [
  {
    id: "steadfast",
    name: "Steadfast Courier",
    description: "Fast & reliable delivery across Bangladesh with real-time tracking",
    enabled: false,
    configured: false,
    credentials: { baseUrl: "https://portal.steadfast.com.bd/api/v1" },
  },
  {
    id: "pathao",
    name: "Pathao Courier",
    description: "On-demand delivery with extensive coverage in major cities",
    enabled: false,
    configured: false,
    credentials: {},
  },
  {
    id: "redx",
    name: "RedX Courier",
    description: "Nationwide parcel network across Bangladesh",
    enabled: false,
    configured: false,
    credentials: {},
  },
];

export default function AdminDeliveryPage() {
  const { toast } = useToast();
  const [providers, setProviders] = useState<DeliveryProvider[]>(defaultProviders);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [configDialog, setConfigDialog] = useState<DeliveryProvider | null>(null);
  const [trackingSearch, setTrackingSearch] = useState("");
  const [showSecrets, setShowSecrets] = useState(false);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    apiKey: "",
    secretKey: "",
    baseUrl: "",
  });

  const loadDelivery = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/delivery");
      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.data) {
        const stored = Array.isArray(payload.data.providers)
          ? (payload.data.providers as Array<Partial<DeliveryProvider>>)
          : [];
        setProviders(
          defaultProviders.map((def) => {
            const match = stored.find((p) => p.id === def.id);
            return match
              ? {
                  ...def,
                  enabled: match.enabled ?? false,
                  configured: match.configured ?? false,
                  credentials: match.credentials ?? def.credentials,
                }
              : def;
          })
        );
        setShipments(payload.data.shipments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDelivery();
  }, [loadDelivery]);

  const persistProviders = async (next: DeliveryProvider[]) => {
    const res = await fetch("/api/admin/delivery", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        providers: next.map((p) => ({
          id: p.id,
          enabled: p.enabled,
          configured: p.configured,
          credentials: p.credentials,
        })),
      }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      toast({
        title: "Failed to save delivery settings",
        description: payload?.error?.message || "Owner access required or error.",
        variant: "destructive",
      });
      return;
    }
    toast({ title: "Delivery configuration saved" });
  };

  const openConfigDialog = (provider: DeliveryProvider) => {
    setConfigDialog(provider);
    setFormData({
      apiKey: provider.credentials.apiKey || "",
      secretKey: provider.credentials.secretKey || "",
      baseUrl: provider.credentials.baseUrl || "",
    });
    setShowSecrets(false);
  };

  const saveConfiguration = async () => {
    if (!configDialog) return;
    const next = providers.map((p) =>
      p.id === configDialog.id
        ? {
            ...p,
            configured: true,
            credentials: {
              ...(formData.apiKey ? { apiKey: formData.apiKey } : {}),
              ...(formData.secretKey ? { secretKey: formData.secretKey } : {}),
              ...(formData.baseUrl ? { baseUrl: formData.baseUrl } : {}),
            },
          }
        : p
    );
    setProviders(next);
    setConfigDialog(null);
    await persistProviders(next);
  };

  const toggleProvider = async (providerId: string) => {
    const next = providers.map((p) =>
      p.id === providerId ? { ...p, enabled: !p.enabled } : p
    );
    setProviders(next);
    await persistProviders(next);
  };

  const getStatusBadge = (status: Shipment["status"]) => {
    const variants: Record<Shipment["status"], { label: string; className: string }> = {
      pending: {
        label: "Pending Pickup",
        className: "bg-amber-500/10 text-amber-500 border-amber-500/20",
      },
      picked: {
        label: "Picked Up",
        className: "bg-blue-500/10 text-blue-500 border-blue-500/20",
      },
      in_transit: {
        label: "In Transit",
        className: "bg-purple-500/10 text-purple-500 border-purple-500/20",
      },
      delivered: {
        label: "Delivered",
        className: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
      },
      returned: {
        label: "Returned",
        className: "bg-destructive/10 text-destructive border-destructive/20",
      },
    };
    const variant = variants[status] ?? variants.pending;
    return (
      <Badge variant="outline" className={variant.className}>
        {variant.label}
      </Badge>
    );
  };

  const getStatusIcon = (status: Shipment["status"]) => {
    switch (status) {
      case "delivered":
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case "in_transit":
        return <Truck className="h-4 w-4 text-purple-500" />;
      case "pending":
        return <Clock className="h-4 w-4 text-amber-500" />;
      case "picked":
        return <Package className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-destructive" />;
    }
  };

  const filteredShipments = shipments.filter(
    (s) =>
      s.trackingNumber.toLowerCase().includes(trackingSearch.toLowerCase()) ||
      s.orderId.toLowerCase().includes(trackingSearch.toLowerCase()) ||
      s.customerName.toLowerCase().includes(trackingSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display tracking-wider">Delivery Tracking</h1>
          <p className="text-muted-foreground mt-1">
            Configure delivery partners and track shipments
          </p>
        </div>
        <Button onClick={loadDelivery} disabled={loading} className="gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh All
        </Button>
      </div>

      <Tabs defaultValue="tracking">
        <TabsList>
          <TabsTrigger value="tracking" className="gap-2">
            <Package className="h-4 w-4" />
            Shipment Tracking
          </TabsTrigger>
          <TabsTrigger value="config" className="gap-2">
            <Settings className="h-4 w-4" />
            API Configuration
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tracking" className="mt-6 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <CardTitle className="font-display">Active Shipments</CardTitle>
                  <CardDescription>Track and manage all deliveries</CardDescription>
                </div>
                <div className="relative w-full sm:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by tracking #, order, or customer..."
                    value={trackingSearch}
                    onChange={(e) => setTrackingSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Status</TableHead>
                      <TableHead>Tracking #</TableHead>
                      <TableHead>Order</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Destination</TableHead>
                      <TableHead>Carrier</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredShipments.map((shipment) => (
                      <TableRow key={shipment.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getStatusIcon(shipment.status)}
                            {getStatusBadge(shipment.status)}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {shipment.trackingNumber}
                        </TableCell>
                        <TableCell className="font-medium">{shipment.orderId}</TableCell>
                        <TableCell>{shipment.customerName}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            {shipment.destination}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">
                            {shipment.provider}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(shipment.updatedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" asChild>
                            <a
                              href={`https://${
                                shipment.provider === "pathao"
                                  ? "courier.pathao.com"
                                  : "portal.steadfast.com.bd"
                              }/track/${shipment.trackingNumber}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {filteredShipments.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No tracked shipments found</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="config" className="mt-6 space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>API Credentials Security</AlertTitle>
            <AlertDescription>
              API keys are persisted securely in server-side store configuration.
            </AlertDescription>
          </Alert>

          {providers.map((provider) => (
            <Card key={provider.id}>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-lg">{provider.name}</h3>
                      {provider.configured ? (
                        <Badge
                          variant="outline"
                          className="text-emerald-500 border-emerald-500/50"
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Configured
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-amber-500 border-amber-500/50"
                        >
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Not Configured
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {provider.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openConfigDialog(provider)}
                    >
                      <Settings className="h-4 w-4 mr-1" />
                      Configure
                    </Button>
                    <Switch
                      checked={provider.enabled}
                      onCheckedChange={() => toggleProvider(provider.id)}
                      disabled={!provider.configured}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      <Dialog open={!!configDialog} onOpenChange={() => setConfigDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">
              Configure {configDialog?.name}
            </DialogTitle>
            <DialogDescription>
              Enter your API credentials from the courier merchant portal
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="api-key">API Key</Label>
              <div className="relative">
                <Input
                  id="api-key"
                  type={showSecrets ? "text" : "password"}
                  value={formData.apiKey}
                  onChange={(e) =>
                    setFormData({ ...formData, apiKey: e.target.value })
                  }
                  placeholder="Enter your API key"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                  onClick={() => setShowSecrets(!showSecrets)}
                >
                  {showSecrets ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="secret-key">Secret Key</Label>
              <Input
                id="secret-key"
                type={showSecrets ? "text" : "password"}
                value={formData.secretKey}
                onChange={(e) =>
                  setFormData({ ...formData, secretKey: e.target.value })
                }
                placeholder="Enter your secret key"
              />
            </div>

            {configDialog?.id === "steadfast" && (
              <div className="space-y-2">
                <Label htmlFor="base-url">API Base URL</Label>
                <Input
                  id="base-url"
                  type="text"
                  value={formData.baseUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, baseUrl: e.target.value })
                  }
                  placeholder="https://portal.steadfast.com.bd/api/v1"
                />
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfigDialog(null)}>
              Cancel
            </Button>
            <Button onClick={saveConfiguration} className="gap-2">
              <Save className="h-4 w-4" />
              Save Configuration
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
