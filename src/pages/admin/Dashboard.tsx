import { useState } from "react";
import {
  Banknote,
  ShoppingCart,
  Package,
  Users,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NavLink } from "react-router-dom";
import { DiscountFormModal } from "@/components/admin/DiscountFormModal";

/**
 * Dashboard - Admin overview page
 * 
 * Displays:
 * - Key metrics (revenue, orders, products, customers)
 * - Recent orders
 * - Quick actions
 * - Sales chart (placeholder)
 * 
 * Backend Integration:
 * - GET /api/admin/stats - Dashboard metrics
 * - GET /api/admin/orders?limit=5 - Recent orders
 * - GET /api/admin/analytics/sales - Sales data for chart
 */

interface DashboardStat {
  title: string;
  value: string;
  change: string;
  trend: "up" | "down";
  icon: typeof Banknote;
}

interface RecentOrder {
  id: string;
  customer: string;
  total: string;
  status: string;
  date: string;
}

const stats: DashboardStat[] = [
  {
    title: "Total Revenue",
    value: "৳0",
    change: "—",
    trend: "up",
    icon: Banknote,
  },
  {
    title: "Orders",
    value: "0",
    change: "—",
    trend: "up",
    icon: ShoppingCart,
  },
  {
    title: "Products",
    value: "0",
    change: "—",
    trend: "up",
    icon: Package,
  },
  {
    title: "Customers",
    value: "0",
    change: "—",
    trend: "up",
    icon: Users,
  },
];

const recentOrders: RecentOrder[] = [];

const quickActions = [
  { label: "Add Product", path: "/admin/products/new", isModal: false },
  { label: "Create Discount", path: "", isModal: true },
  { label: "View Analytics", path: "/admin/analytics", isModal: false },
  { label: "Manage Team", path: "/admin/team", isModal: false },
];

export default function Dashboard() {
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <p className="font-sans-luxury text-[0.65rem] uppercase tracking-[0.35em] text-bronze mb-2">
          Volume — Commerce
        </p>
        <h1 className="font-serif-display text-3xl md:text-4xl">
          Overview
        </h1>
        <p className="text-muted-foreground mt-4 font-sans-luxury">
          A quiet pulse of the maison. Today's essence, in numbers.
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{stat.value}</div>
              <div className="flex items-center text-xs mt-1">
                {stat.trend === "up" ? (
                  <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-destructive mr-1" />
                )}
                <span className={stat.trend === "up" ? "text-green-500" : "text-destructive"}>
                  {stat.change}
                </span>
                <span className="text-muted-foreground ml-1">from last month</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent orders */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-display tracking-wider">Recent Orders</CardTitle>
            <NavLink to="/admin/orders">
              <Button variant="ghost" size="sm" className="gap-1">
                View All <ArrowUpRight className="h-4 w-4" />
              </Button>
            </NavLink>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentOrders.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No recent orders yet.
                </p>
              ) : (
                recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between py-2 border-b border-border last:border-0"
                  >
                    <div>
                      <p className="font-medium">{order.id}</p>
                      <p className="text-sm text-muted-foreground">{order.customer}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{order.total}</p>
                      <p className="text-sm text-muted-foreground">{order.date}</p>
                    </div>
                    <span
                      className={`px-2 py-1 text-xs rounded ${
                        order.status === "Delivered"
                          ? "bg-green-500/10 text-green-500"
                          : order.status === "Shipped"
                          ? "bg-blue-500/10 text-blue-500"
                          : "bg-yellow-500/10 text-yellow-500"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display tracking-wider">Quick Actions</CardTitle>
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
                <NavLink key={action.path} to={action.path} className="block">
                  <Button variant="outline" className="w-full justify-start">
                    {action.label}
                  </Button>
                </NavLink>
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
