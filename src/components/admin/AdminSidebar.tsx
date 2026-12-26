"use client";

import { useState } from "react";
import Image from "next/image";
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

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    heading: "Overview",
    items: [
      {
        label: "Dashboard",
        path: "/admin",
        icon: LayoutDashboard,
        roles: ["owner", "manager", "staff"],
      },
      {
        label: "Analytics",
        path: "/admin/analytics",
        icon: BarChart3,
        roles: ["owner", "manager"],
      },
    ],
  },
  {
    heading: "Catalog",
    items: [
      {
        label: "Products",
        path: "/admin/products",
        icon: Package,
        roles: ["owner", "manager", "staff"],
      },
      {
        label: "Collections",
        path: "/admin/collections",
        icon: FolderOpen,
        roles: ["owner", "manager"],
      },
      {
        label: "Discounts",
        path: "/admin/discounts",
        icon: Tag,
        roles: ["owner", "manager"],
      },
    ],
  },
  {
    heading: "Sales & Clients",
    items: [
      {
        label: "Orders",
        path: "/admin/orders",
        icon: ShoppingCart,
        roles: ["owner", "manager", "staff"],
      },
      {
        label: "Customers",
        path: "/admin/customers",
        icon: Users,
        roles: ["owner", "manager", "staff"],
      },
      {
        label: "Delivery",
        path: "/admin/delivery",
        icon: Truck,
        roles: ["owner", "manager"],
      },
    ],
  },
  {
    heading: "Storefront",
    items: [
      {
        label: "Landing Page",
        path: "/admin/landing-page",
        icon: FileText,
        roles: ["owner", "manager"],
      },
      {
        label: "Content",
        path: "/admin/content",
        icon: FileText,
        roles: ["owner", "manager"],
      },
    ],
  },
  {
    heading: "Operations",
    items: [
      {
        label: "Shipping",
        path: "/admin/shipping",
        icon: Truck,
        roles: ["owner"],
      },
      {
        label: "Payments",
        path: "/admin/payments",
        icon: Settings,
        roles: ["owner"],
      },
      { label: "Team", path: "/admin/team", icon: UserCog, roles: ["owner"] },
      {
        label: "Settings",
        path: "/admin/settings",
        icon: Settings,
        roles: ["owner"],
      },
      {
        label: "Help",
        path: "/admin/help",
        icon: HelpCircle,
        roles: ["owner", "manager", "staff"],
      },
    ],
  },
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

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(userRole)),
    }))
    .filter((group) => group.items.length > 0);

  const isActive = (path: string) => {
    if (path === "/admin") return pathname === "/admin";
    return pathname.startsWith(path);
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-midnight-surface border-r border-bronze/20 transition-[width,transform] duration-300 flex flex-col",
        collapsed ? "w-16" : "w-64",
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-bronze/20">
        {!collapsed && (
          <Link
            href="/admin"
            onClick={onNavigate}
            className="flex items-center gap-2.5"
          >
            <Image
              src="/images/suchora-logo.webp"
              alt="Suchora"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 object-contain"
            />
            <span className="font-serif-display italic text-lg text-bronze">
              Suchora Atelier
            </span>
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto text-bronze hover:text-bronze hover:bg-bronze/10 hidden lg:flex"
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      <nav
        aria-label="Admin sidebar"
        className="flex flex-col gap-4 p-2 mt-2 flex-1 overflow-y-auto"
      >
        {visibleGroups.map((group) => (
          <div key={group.heading} className="space-y-1">
            {!collapsed ? (
              <p className="px-3 pt-1 text-[10px] font-sans-luxury uppercase tracking-[0.25em] text-muted-foreground">
                {group.heading}
              </p>
            ) : (
              <div
                className="mx-2 my-1 border-t border-bronze/15"
                aria-hidden="true"
              />
            )}
            {group.items.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-11 items-center gap-3 px-3 py-2 text-sm font-sans-luxury transition-colors",
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-bronze/15 text-bronze font-medium before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-bronze"
                      : "text-ivory/70 hover:text-bronze hover:bg-bronze/5"
                  )}
                >
                  <item.icon
                    className="h-4 w-4 flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span className={collapsed ? "sr-only" : undefined}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="mt-auto p-2 border-t border-bronze/20">
        <Link
          href="/"
          onClick={onNavigate}
          title={collapsed ? "Back to Store" : undefined}
          className={cn(
            "flex min-h-11 items-center gap-3 px-3 py-2 text-sm font-sans-luxury text-ivory/70 hover:text-bronze transition-colors",
            collapsed && "justify-center px-0"
          )}
        >
          <LogOut className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span className={collapsed ? "sr-only" : undefined}>
            Back to Store
          </span>
        </Link>
      </div>
    </aside>
  );
}
