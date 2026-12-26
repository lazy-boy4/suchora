"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, LogOut, MapPin, Package, Settings, User } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { formatBDT } from "@/lib/utils";

interface ProfileOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  total: number;
  items: { name: string; quantity: number }[];
}

interface ProfileAddress {
  id: string;
  label: string | null;
  addressLine1: string;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
  isDefaultShipping: boolean;
}

interface WishlistItem {
  id: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
}

function ProfileContent() {
  const { user: authUser, logout, refreshUser } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [profile, setProfile] = useState({
    firstName: authUser?.firstName || "",
    lastName: authUser?.lastName || "",
    email: authUser?.email || "",
    phone: authUser?.phone || "",
  });
  const [orders, setOrders] = useState<ProfileOrder[]>([]);
  const [addresses, setAddresses] = useState<ProfileAddress[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (authUser) {
      setProfile({
        firstName: authUser.firstName || "",
        lastName: authUser.lastName || "",
        email: authUser.email || "",
        phone: authUser.phone || "",
      });
    }
  }, [authUser]);

  useEffect(() => {
    void Promise.all([
      fetch("/api/orders", { credentials: "include" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/profile/addresses", { credentials: "include" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/wishlist", { credentials: "include" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ]).then(([ordersRes, addrRes, wishRes]) => {
      if (ordersRes?.data) setOrders(ordersRes.data);
      if (addrRes?.data?.addresses) setAddresses(addrRes.data.addresses);
      if (wishRes?.data?.items) setWishlist(wishRes.data.items);
    });
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone || null,
      }),
    });
    if (res.ok) {
      await refreshUser();
      setIsEditing(false);
      toast({ title: "Profile updated" });
    } else {
      toast({ title: "Update failed", variant: "destructive" });
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/auth");
  };

  return (
    <div className="min-h-screen dark">
      <Header />
      <main className="pt-20">
        <section className="py-12 lg:py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-12">
              <div>
                <h1 className="font-display text-4xl md:text-5xl font-medium mb-2">
                  My Account
                </h1>
                <p className="text-muted-foreground">
                  {profile.firstName
                    ? `Welcome back, ${profile.firstName}`
                    : "Manage your account details"}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="self-start md:self-auto gap-2"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>

            <Tabs defaultValue="profile" className="space-y-8">
              <TabsList className="flex flex-wrap h-auto gap-2 bg-transparent p-0">
                <TabsTrigger
                  value="profile"
                  className="data-[state=active]:bg-card data-[state=active]:border-border border border-transparent gap-2"
                >
                  <User className="h-4 w-4" />
                  Profile
                </TabsTrigger>
                <TabsTrigger
                  value="orders"
                  className="data-[state=active]:bg-card data-[state=active]:border-border border border-transparent gap-2"
                >
                  <Package className="h-4 w-4" />
                  Orders
                </TabsTrigger>
                <TabsTrigger
                  value="addresses"
                  className="data-[state=active]:bg-card data-[state=active]:border-border border border-transparent gap-2"
                >
                  <MapPin className="h-4 w-4" />
                  Addresses
                </TabsTrigger>
                <TabsTrigger
                  value="wishlist"
                  className="data-[state=active]:bg-card data-[state=active]:border-border border border-transparent gap-2"
                >
                  <Heart className="h-4 w-4" />
                  Wishlist
                </TabsTrigger>
                <TabsTrigger
                  value="settings"
                  className="data-[state=active]:bg-card data-[state=active]:border-border border border-transparent gap-2"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </TabsTrigger>
              </TabsList>

              <TabsContent value="profile">
                <div className="max-w-2xl">
                  <div className="bg-card border border-border p-6 lg:p-8">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="font-display text-xl font-medium">
                        Personal Information
                      </h2>
                      {!isEditing && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsEditing(true)}
                        >
                          Edit
                        </Button>
                      )}
                    </div>

                    <form onSubmit={handleSaveProfile} className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="firstName">First Name</Label>
                          <Input
                            id="firstName"
                            value={profile.firstName}
                            onChange={(e) =>
                              setProfile({
                                ...profile,
                                firstName: e.target.value,
                              })
                            }
                            disabled={!isEditing}
                            className="bg-background border-border disabled:opacity-70"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="lastName">Last Name</Label>
                          <Input
                            id="lastName"
                            value={profile.lastName}
                            onChange={(e) =>
                              setProfile({
                                ...profile,
                                lastName: e.target.value,
                              })
                            }
                            disabled={!isEditing}
                            className="bg-background border-border disabled:opacity-70"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          type="email"
                          value={profile.email}
                          disabled
                          className="bg-background border-border disabled:opacity-70"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input
                          id="phone"
                          type="tel"
                          value={profile.phone}
                          onChange={(e) =>
                            setProfile({ ...profile, phone: e.target.value })
                          }
                          disabled={!isEditing}
                          className="bg-background border-border disabled:opacity-70"
                        />
                      </div>

                      {isEditing && (
                        <div className="flex gap-4 pt-4">
                          <Button type="submit" variant="luxury">
                            Save Changes
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsEditing(false)}
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </form>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="orders">
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-medium">
                    Order History
                  </h2>

                  {orders.length === 0 ? (
                    <div className="bg-card border border-border p-8 text-center">
                      <p className="text-muted-foreground mb-4">
                        You haven&apos;t placed any orders yet
                      </p>
                      <Link href="/shop">
                        <Button variant="luxury">Start Shopping</Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order) => (
                        <Link
                          key={order.id}
                          href={`/checkout/confirmation/${order.id}`}
                          className="block bg-card border border-border p-6 hover:border-bronze/40 transition-colors"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                            <div>
                              <p className="font-display font-medium">
                                Order #{order.orderNumber}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                Placed on{" "}
                                {new Date(order.createdAt).toLocaleDateString(
                                  "en-US",
                                  {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                  }
                                )}
                              </p>
                            </div>
                            <span className="inline-block px-3 py-1 bg-accent text-accent-foreground text-xs uppercase tracking-wider">
                              {order.status}
                            </span>
                          </div>
                          <div className="border-t border-border pt-4 flex justify-between items-center">
                            <div>
                              {order.items.map((item, i) => (
                                <p
                                  key={i}
                                  className="text-sm text-muted-foreground"
                                >
                                  {item.name} × {item.quantity}
                                </p>
                              ))}
                            </div>
                            <p className="font-display font-medium">
                              {formatBDT(order.total)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="addresses">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-medium">
                      Saved Addresses
                    </h2>
                  </div>

                  {addresses.length === 0 ? (
                    <div className="bg-card border border-border p-8 text-center">
                      <p className="text-muted-foreground">
                        No saved addresses yet.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {addresses.map((address) => (
                        <div
                          key={address.id}
                          className="bg-card border border-border p-6"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <h3 className="font-medium">
                                {address.label || "Saved Address"}
                              </h3>
                              {address.isDefaultShipping && (
                                <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5">
                                  Default
                                </span>
                              )}
                            </div>
                          </div>
                          <address className="text-sm text-muted-foreground not-italic leading-relaxed">
                            {address.addressLine1}
                            <br />
                            {address.city}
                            {address.state ? `, ${address.state}` : ""}{" "}
                            {address.postalCode}
                            <br />
                            {address.country}
                          </address>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="wishlist">
                {wishlist.length === 0 ? (
                  <div className="bg-card border border-border p-8 text-center">
                    <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h2 className="font-display text-xl font-medium mb-2">
                      Your Wishlist is Empty
                    </h2>
                    <p className="text-muted-foreground mb-6">
                      Save your favorite fragrances for later
                    </p>
                    <Link href="/shop">
                      <Button variant="luxury">Explore Fragrances</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {wishlist.map((item) => (
                      <div
                        key={item.id}
                        className="bg-card border border-border p-4"
                      >
                        <Link
                          href={`/product/${item.slug}`}
                          className="relative block aspect-[3/4] mb-4 overflow-hidden"
                        >
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover"
                          />
                        </Link>
                        <h3 className="font-display text-lg">{item.name}</h3>
                        <p className="text-bronze mt-1">
                          {formatBDT(item.price)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="settings">
                <div className="max-w-2xl space-y-6">
                  <div className="bg-card border border-border p-6">
                    <h3 className="font-display text-lg font-medium mb-4">
                      Security
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Sessions are protected by httpOnly cookies and
                      server-verified JWT tokens.
                    </p>
                    <Button variant="outline" onClick={handleLogout}>
                      Sign Out All Devices
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}
