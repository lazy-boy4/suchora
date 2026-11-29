"use client";

import { useState, type ReactNode } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import { cn } from "@/lib/utils";
import { useAuth, type UserRole } from "@/contexts/AuthContext";

interface AdminLayoutProps {
  children: ReactNode;
  initialRole?: UserRole;
}

export default function AdminLayout({ children, initialRole }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();

  const resolvedRole = user?.role ?? initialRole;
  const userRole: "owner" | "manager" | "staff" =
    resolvedRole === "owner" || resolvedRole === "manager" || resolvedRole === "staff"
      ? resolvedRole
      : "staff";

  return (
    <div className="dark min-h-screen bg-midnight text-ivory">
      <AdminSidebar
        userRole={userRole}
        mobileOpen={sidebarOpen}
        onNavigate={() => setSidebarOpen(false)}
      />

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className={cn("lg:pl-64 min-h-screen flex flex-col transition-all duration-300")}>
        <AdminHeader onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

        <main className="flex-1 min-w-0 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
