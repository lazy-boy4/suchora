"use client";

import { useEffect, useState } from "react";
import {
  CreditCard,
  Wallet,
  Banknote,
  Save,
  Settings,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { useSiteConfig } from "@/contexts/SiteConfigContext";

interface PaymentProvider {
  id: "bkash" | "nagad" | "rocket" | "upay" | "uddoktapay";
  name: string;
  description: string;
  enabled: boolean;
  configured: boolean;
  testMode: boolean;
  credentials: {
    appKey?: string;
    appSecret?: string;
    username?: string;
    password?: string;
    merchantId?: string;
    apiKey?: string;
  };
}

const defaultProviders: PaymentProvider[] = [
  {
    id: "bkash",
    name: "bKash",
    description: "Bangladesh's largest mobile financial service",
    enabled: false,
    configured: false,
    testMode: false,
    credentials: {},
  },
  {
    id: "nagad",
    name: "Nagad",
    description: "Digital Financial Service by Bangladesh Post Office",
    enabled: false,
    configured: false,
    testMode: false,
    credentials: {},
  },
  {
    id: "rocket",
    name: "Rocket (DBBL)",
    description: "Mobile banking by Dutch-Bangla Bank",
    enabled: false,
    configured: false,
    testMode: false,
    credentials: {},
  },
  {
    id: "upay",
    name: "Upay",
    description: "United Commercial Bank's mobile wallet",
    enabled: false,
    configured: false,
    testMode: false,
    credentials: {},
  },
  {
    id: "uddoktapay",
    name: "Uddokta Pay",
    description: "Payment gateway for Bangladeshi businesses",
    enabled: false,
    configured: false,
    testMode: false,
    credentials: {},
  },
];

interface CodSettingsState {
  enabled: boolean;
  additionalFee: number | null;
  maxOrderAmount: number | null;
  minOrderAmount: number | null;
  restrictedAreas: string[];
}

export default function AdminPaymentsPage() {
  const { toast } = useToast();
  const { refreshConfig } = useSiteConfig();
  const [providers, setProviders] = useState<PaymentProvider[]>(defaultProviders);
  const [cod, setCod] = useState<CodSettingsState>({
    enabled: true,
    additionalFee: null,
    maxOrderAmount: null,
    minOrderAmount: null,
    restrictedAreas: [],
  });
  const [configureDialog, setConfigureDialog] = useState<PaymentProvider | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    appKey: "",
    appSecret: "",
    username: "",
    password: "",
    merchantId: "",
    apiKey: "",
  });

  useEffect(() => {
    let active = true;
    fetch("/api/admin/payments")
      .then((res) => res.json())
      .then((payload) => {
        if (!active || !payload?.data) return;
        const storedProviders = Array.isArray(payload.data.providers)
          ? (payload.data.providers as Array<Partial<PaymentProvider>>)
          : [];
        const pm = payload.data.paymentMethods ?? {};
        setProviders(
          defaultProviders.map((def) => {
            const match = storedProviders.find((p) => p.id === def.id);
            const siteEnabled =
              def.id === "uddoktapay" ? Boolean(pm.uddoktaPay) : Boolean(pm[def.id]);
            return {
              ...def,
              enabled: match?.enabled ?? siteEnabled,
              configured: match?.configured ?? false,
              testMode: match?.testMode ?? false,
              credentials: match?.credentials ?? {},
            };
          })
        );
        if (payload.data.cod) {
          setCod({
            enabled: payload.data.cod.enabled ?? true,
            additionalFee: payload.data.cod.fee ?? null,
            minOrderAmount: payload.data.cod.minimumOrder ?? null,
            maxOrderAmount: payload.data.cod.maximumOrder ?? null,
            restrictedAreas: payload.data.cod.restrictedAreas ?? [],
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistPayments = async (nextProviders = providers, nextCod = cod) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providers: nextProviders.map((p) => ({
            id: p.id,
            enabled: p.enabled,
            configured: p.configured,
            testMode: p.testMode,
            credentials: p.credentials,
          })),
          cod: {
            enabled: nextCod.enabled,
            additionalFee: nextCod.additionalFee,
            minimumOrder: nextCod.minOrderAmount,
            maximumOrder: nextCod.maxOrderAmount,
            restrictedAreas: nextCod.restrictedAreas,
          },
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Failed to save payment settings",
          description: payload?.error?.message || "Owner access required or invalid data.",
          variant: "destructive",
        });
        return;
      }
      await refreshConfig();
      toast({ title: "Payment settings saved" });
    } finally {
      setSaving(false);
    }
  };

  const toggleProvider = (providerId: string) => {
    const next = providers.map((p) =>
      p.id === providerId ? { ...p, enabled: !p.enabled } : p
    );
    setProviders(next);
    persistPayments(next, cod);
  };

  const openConfigureDialog = (provider: PaymentProvider) => {
    setConfigureDialog(provider);
    setFormData({
      appKey: provider.credentials.appKey || "",
      appSecret: provider.credentials.appSecret || "",
      username: provider.credentials.username || "",
      password: provider.credentials.password || "",
      merchantId: provider.credentials.merchantId || "",
      apiKey: provider.credentials.apiKey || "",
    });
  };

  const saveConfiguration = async () => {
    if (!configureDialog) return;
    const next = providers.map((p) =>
      p.id === configureDialog.id
        ? {
            ...p,
            configured: true,
            credentials: {
              ...(formData.appKey ? { appKey: formData.appKey } : {}),
              ...(formData.appSecret ? { appSecret: formData.appSecret } : {}),
              ...(formData.username ? { username: formData.username } : {}),
              ...(formData.password ? { password: formData.password } : {}),
              ...(formData.merchantId ? { merchantId: formData.merchantId } : {}),
              ...(formData.apiKey ? { apiKey: formData.apiKey } : {}),
            },
          }
        : p
    );
    setProviders(next);
    setConfigureDialog(null);
    await persistPayments(next, cod);
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        Loading payment settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display tracking-wider">Payment Methods</h1>
          <p className="text-muted-foreground mt-1">
            Configure payment options for your Bangladesh store
          </p>
        </div>
        <Button onClick={() => persistPayments()} disabled={saving} className="gap-2">
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Bangladesh Payment Gateway</AlertTitle>
        <AlertDescription>
          These payment methods are configured for Bangladesh. All transactions are in BDT (৳).
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="mobile">
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="mobile" className="gap-2">
            <Wallet className="h-4 w-4" />
            Mobile Payments
          </TabsTrigger>
          <TabsTrigger value="gateway" className="gap-2">
            <CreditCard className="h-4 w-4" />
            Payment Gateways
          </TabsTrigger>
          <TabsTrigger value="cod" className="gap-2">
            <Banknote className="h-4 w-4" />
            Cash on Delivery
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mobile" className="mt-6 space-y-4">
          {providers
            .filter((p) => ["bkash", "nagad", "rocket", "upay"].includes(p.id))
            .map((provider) => (
              <Card key={provider.id}>
                <CardContent className="pt-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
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
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openConfigureDialog(provider)}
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

        <TabsContent value="gateway" className="mt-6 space-y-4">
          {providers
            .filter((p) => p.id === "uddoktapay")
            .map((provider) => (
              <Card key={provider.id}>
                <CardContent className="pt-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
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
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openConfigureDialog(provider)}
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

        <TabsContent value="cod" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-display flex items-center gap-2">
                    <Banknote className="h-5 w-5" />
                    Cash on Delivery
                  </CardTitle>
                  <CardDescription>
                    Accept payment when order is delivered
                  </CardDescription>
                </div>
                <Switch
                  checked={cod.enabled}
                  onCheckedChange={(checked) => setCod({ ...cod, enabled: checked })}
                />
              </div>
            </CardHeader>
            {cod.enabled && (
              <CardContent className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>COD Fee (৳)</Label>
                    <Input
                      type="number"
                      value={cod.additionalFee ?? ""}
                      placeholder="Unconfigured"
                      onChange={(e) =>
                        setCod({
                          ...cod,
                          additionalFee:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Maximum Order Amount (৳)</Label>
                    <Input
                      type="number"
                      value={cod.maxOrderAmount ?? ""}
                      placeholder="Unconfigured"
                      onChange={(e) =>
                        setCod({
                          ...cod,
                          maxOrderAmount:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Minimum Order Amount (৳)</Label>
                    <Input
                      type="number"
                      value={cod.minOrderAmount ?? ""}
                      placeholder="Unconfigured"
                      onChange={(e) =>
                        setCod({
                          ...cod,
                          minOrderAmount:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Restricted Areas</Label>
                  {cod.restrictedAreas.length === 0 ? (
                    <p className="text-xs text-muted-foreground">None configured.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {cod.restrictedAreas.map((area) => (
                        <Badge key={area} variant="secondary">
                          {area}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Configure Provider Dialog */}
      <Dialog open={!!configureDialog} onOpenChange={() => setConfigureDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              Configure {configureDialog?.name}
            </DialogTitle>
            <DialogDescription>
              Enter your merchant credentials to enable this payment method
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {(configureDialog?.id === "bkash" || configureDialog?.id === "nagad") && (
              <>
                <div className="space-y-2">
                  <Label>App Key</Label>
                  <Input
                    type="password"
                    value={formData.appKey}
                    onChange={(e) =>
                      setFormData({ ...formData, appKey: e.target.value })
                    }
                    placeholder="Enter your app key"
                  />
                </div>
                <div className="space-y-2">
                  <Label>App Secret</Label>
                  <Input
                    type="password"
                    value={formData.appSecret}
                    onChange={(e) =>
                      setFormData({ ...formData, appSecret: e.target.value })
                    }
                    placeholder="Enter your app secret"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Username / Merchant ID</Label>
                  <Input
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    placeholder="Enter your username"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    placeholder="Enter your password"
                  />
                </div>
              </>
            )}

            {(configureDialog?.id === "rocket" || configureDialog?.id === "upay") && (
              <>
                <div className="space-y-2">
                  <Label>Merchant ID</Label>
                  <Input
                    value={formData.merchantId}
                    onChange={(e) =>
                      setFormData({ ...formData, merchantId: e.target.value })
                    }
                    placeholder="Enter your merchant ID"
                  />
                </div>
                <div className="space-y-2">
                  <Label>API Key</Label>
                  <Input
                    type="password"
                    value={formData.apiKey}
                    onChange={(e) =>
                      setFormData({ ...formData, apiKey: e.target.value })
                    }
                    placeholder="Enter your API key"
                  />
                </div>
              </>
            )}

            {configureDialog?.id === "uddoktapay" && (
              <div className="space-y-2">
                <Label>API Key</Label>
                <Input
                  type="password"
                  value={formData.apiKey}
                  onChange={(e) =>
                    setFormData({ ...formData, apiKey: e.target.value })
                  }
                  placeholder="Enter your API key"
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button onClick={saveConfiguration}>Save Configuration</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
