"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  Truck,
  UserCog,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  roles: string[];
}

const navItems: NavItem[] = [
  { label: "Dashboard", path: "/admin", icon: LayoutDashboard, roles: ["owner", "manager", "staff"] },
  { label: "Products", path: "/admin/products", icon: Package, roles: ["owner", "manager", "staff"] },
  { label: "Collections", path: "/admin/collections", icon: FolderOpen, roles: ["owner", "manager"] },
  { label: "Orders", path: "/admin/orders", icon: ShoppingCart, roles: ["owner", "manager", "staff"] },
  { label: "Customers", path: "/admin/customers", icon: Users, roles: ["owner", "manager", "staff"] },
  { label: "Discounts", path: "/admin/discounts", icon: Tag, roles: ["owner", "manager"] },
  { label: "Analytics", path: "/admin/analytics", icon: BarChart3, roles: ["owner", "manager"] },
  { label: "Landing Page", path: "/admin/landing-page", icon: FileText, roles: ["owner", "manager"] },
  { label: "Content", path: "/admin/content", icon: FileText, roles: ["owner", "manager"] },
  { label: "Shipping", path: "/admin/shipping", icon: Truck, roles: ["owner"] },
  { label: "Delivery", path: "/admin/delivery", icon: Truck, roles: ["owner", "manager"] },
  { label: "Payments", path: "/admin/payments", icon: Settings, roles: ["owner"] },
  { label: "Team", path: "/admin/team", icon: UserCog, roles: ["owner"] },
  { label: "Settings", path: "/admin/settings", icon: Settings, roles: ["owner"] },
  { label: "Help", path: "/admin/help", icon: HelpCircle, roles: ["owner", "manager", "staff"] },
];

interface AdminSidebarProps {
  userRole?: "owner" | "manager" | "staff";
  mobileOpen?: boolean;
  onNavigate?: () => void;
}

export default function AdminSidebar({
  userRole = "staff",
  mobileOpen = false,
  onNavigate,
}: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  const visibleItems = navItems.filter((item) => item.roles.includes(userRole));

  const isActive = (path: string) => {
    if (path === "/admin") return pathname === "/admin";
    return pathname.startsWith(path);
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-midnight-surface border-r border-bronze/20 transition-all duration-300 flex flex-col",
        collapsed ? "w-16" : "w-64",
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
      )}
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-bronze/20">
        {!collapsed && (
          <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2">
            <img src="/images/zavira-logo.png" alt="Zavira" className="h-8 w-auto" />
            <span className="font-serif-display italic text-lg text-bronze">Atelier</span>
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto text-bronze hover:text-bronze hover:bg-bronze/10 hidden lg:flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <nav className="flex flex-col gap-1 p-2 mt-2 flex-1 overflow-y-auto">
        {visibleItems.map((item) => (
          <Link
            key={item.path}
            href={item.path}
            onClick={onNavigate}
            className={cn(
              "relative flex items-center gap-3 px-3 py-2 text-sm font-sans-luxury transition-colors",
              isActive(item.path)
                ? "text-bronze before:absolute before:left-0 before:top-2 before:bottom-2 before:w-px before:bg-bronze"
                : "text-ivory/60 hover:text-bronze",
            )}
          >
            <item.icon className="h-4 w-4 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}
      </nav>

      <div className="mt-auto p-2 border-t border-bronze/20">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 px-3 py-2 text-sm font-sans-luxury text-ivory/60 hover:text-bronze transition-colors"
        >
          <LogOut className="h-4 w-4 flex-shrink-0" />
          {!collapsed && <span>Back to Store</span>}
        </Link>
      </div>
    </aside>
  );
}
