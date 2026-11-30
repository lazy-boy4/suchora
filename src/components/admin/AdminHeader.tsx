"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Menu, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";

interface AdminHeaderProps {
  onMenuClick?: () => void;
  user?: {
    name: string;
    email: string;
    avatar?: string;
    role: string;
  };
}

export default function AdminHeader({ onMenuClick, user }: AdminHeaderProps) {
  const { user: authUser, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [searchValue, setSearchValue] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const currentUser =
    user ||
    (authUser
      ? {
          name:
            `${authUser.firstName} ${authUser.lastName}`.trim() ||
            authUser.email,
          email: authUser.email,
          role: authUser.role,
        }
      : {
          name: "Account",
          email: "",
          role: "staff",
        });

  const initials =
    currentUser.name
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "Z";

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const q = searchValue.trim();
    if (!q) return;

    let target = "/admin/products";
    if (pathname.startsWith("/admin/orders")) {
      target = "/admin/orders";
    } else if (pathname.startsWith("/admin/customers") || q.includes("@")) {
      target = "/admin/customers";
    } else if (q.startsWith("#") || /^(ORD|ZVR)[-\d]/i.test(q)) {
      target = "/admin/orders";
    }

    setMobileSearchOpen(false);
    router.push(`${target}?search=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    await logout();
    router.push("/auth");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-bronze/20 bg-midnight/80 backdrop-blur-md">
      <div className="h-16 flex items-center justify-between px-4 lg:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenuClick}
          aria-label="Open admin navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex items-center flex-1 max-w-md mx-4"
        >
          <Label htmlFor="admin-global-search" className="sr-only">
            Search products, orders, or customers
          </Label>
          <div className="relative w-full">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="admin-global-search"
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search products, #order, or email..."
              className="pl-10 bg-background"
            />
          </div>
        </form>

        <div className="flex items-center gap-2 ml-auto">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={
              mobileSearchOpen ? "Close admin search" : "Open admin search"
            }
            aria-expanded={mobileSearchOpen}
            onClick={() => setMobileSearchOpen((prev) => !prev)}
          >
            {mobileSearchOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Search className="h-5 w-5" />
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="py-6 text-center text-sm text-muted-foreground">
                No notifications yet.
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 px-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={currentUser.avatar} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden lg:block text-left">
                  <p className="text-sm font-medium">{currentUser.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {currentUser.role}
                  </p>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/profile")}>
                Profile Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/admin/settings")}>
                Store Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => void handleLogout()}
              >
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {mobileSearchOpen && (
        <form
          onSubmit={handleSearchSubmit}
          className="md:hidden border-t border-bronze/15 px-4 py-3 flex items-center gap-2"
        >
          <Label htmlFor="admin-mobile-search" className="sr-only">
            Search products, orders, or customers
          </Label>
          <Input
            id="admin-mobile-search"
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search products, #order, or email..."
            className="bg-background"
            autoFocus
          />
          <Button type="submit" size="sm" variant="outline">
            Go
          </Button>
        </form>
      )}
    </header>
  );
}
