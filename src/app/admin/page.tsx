"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  ShoppingCart,
  Package,
  Users,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AdminErrorBanner } from "@/components/admin/AdminErrorBanner";
import { DiscountFormModal } from "@/components/admin/DiscountFormModal";
import { formatBDT } from "@/lib/utils";

interface DashboardStatsPayload {
  stats: {
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
  };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customer: string;
    total: number;
    status: string;
    date: string;
  }>;
}

const quickActions = [
  { label: "Add Product", path: "/admin/products/new", isModal: false },
  { label: "Create Discount", path: "", isModal: true },
  { label: "View Analytics", path: "/admin/analytics", isModal: false },
  { label: "Manage Team", path: "/admin/team", isModal: false },
];

export default function AdminDashboardPage() {
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DashboardStatsPayload>({
    stats: {
      totalRevenue: 0,
      totalOrders: 0,
      totalProducts: 0,
      totalCustomers: 0,
    },
    recentOrders: [],
  });

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/dashboard/stats", {
        credentials: "include",
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: DashboardStatsPayload;
        error?: { message?: string };
      } | null;
      if (!res.ok || !payload?.data) {
        setError(
          payload?.error?.message || "Could not load store overview metrics."
        );
        return;
      }
      setData(payload.data);
    } catch {
      setError("Network error while loading store overview metrics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const statCards = [
    {
      title: "Total Revenue",
      value: formatBDT(data.stats.totalRevenue),
      icon: Banknote,
    },
    {
      title: "Orders",
      value: data.stats.totalOrders.toLocaleString(),
      icon: ShoppingCart,
    },
    {
      title: "Products",
      value: data.stats.totalProducts.toLocaleString(),
      icon: Package,
    },
    {
      title: "Customers",
      value: data.stats.totalCustomers.toLocaleString(),
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="font-sans-luxury text-[0.65rem] uppercase tracking-[0.35em] text-bronze mb-2">
          Volume · Commerce
        </p>
        <h1 className="font-serif-display text-3xl md:text-4xl">Overview</h1>
        <p className="text-muted-foreground mt-4 font-sans-luxury">
          A quiet pulse of the maison. Today&apos;s essence, in numbers.
        </p>
      </div>

      {error && (
        <AdminErrorBanner message={error} onRetry={() => void loadStats()} />
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">
                {loading ? "..." : error ? "Unavailable" : stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Live store total
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent orders */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-display tracking-wider">
              Recent Orders
            </CardTitle>
            <Link href="/admin/orders">
              <Button variant="ghost" size="sm" className="gap-1">
                View All <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Loading orders...
                </p>
              ) : data.recentOrders.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No recent orders yet.
                </p>
              ) : (
                data.recentOrders.map((order) => (
                  <Link
                    key={order.id}
                    href={`/admin/orders/${order.id}`}
                    className="flex items-center justify-between py-2 border-b border-border last:border-0 hover:bg-muted/30 transition-colors px-2 rounded"
                  >
                    <div>
                      <p className="font-medium">{order.orderNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        {order.customer}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatBDT(order.total)}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(order.date).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="px-2 py-1 text-xs rounded capitalize bg-muted text-foreground">
                      {order.status}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display tracking-wider">
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {quickActions.map((action) =>
              action.isModal ? (
                <Button
                  key={action.label}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setIsDiscountModalOpen(true)}
                >
                  {action.label}
                </Button>
              ) : (
                <Link key={action.path} href={action.path} className="block">
                  <Button variant="outline" className="w-full justify-start">
                    {action.label}
                  </Button>
                </Link>
              )
            )}
          </CardContent>
        </Card>
      </div>

      <DiscountFormModal
        open={isDiscountModalOpen}
        onOpenChange={setIsDiscountModalOpen}
      />
    </div>
  );
}
