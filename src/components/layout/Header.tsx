"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { SearchDialog } from "@/components/search/SearchDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useSiteConfig } from "@/contexts/SiteConfigContext";

export const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const { getItemCount } = useCart();
  const { config } = useSiteConfig();

  const navLinks = config.header.navigation.filter((l) => l.visible);
  const cartCount = getItemCount();
  const logoSrc =
    config.brand.logoDarkUrl ||
    config.brand.logoUrl ||
    "/images/suchora-logo.webp";

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          isScrolled
            ? "bg-background/95 backdrop-blur-md border-b border-bronze/20"
            : "bg-transparent"
        }`}
      >
        {config.announcement.enabled && config.announcement.text && (
          <div className="border-b border-bronze/20 bg-midnight-surface/90 py-1.5 text-center text-[11px] font-sans-luxury tracking-[0.2em] text-ivory/80 uppercase px-4">
            {config.announcement.href ? (
              <Link
                href={config.announcement.href}
                className="hover:text-bronze transition-colors"
              >
                {config.announcement.text}
              </Link>
            ) : (
              <span>{config.announcement.text}</span>
            )}
          </div>
        )}

        <nav className="container mx-auto px-4 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Button
              ref={menuButtonRef}
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-primary-nav"
              aria-label={
                isMobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>

            <Link
              href="/"
              className="flex items-center justify-center flex-1 lg:flex-none gap-3"
            >
              <Image
                src={logoSrc}
                alt={config.brand.logoAlt || "Suchora"}
                width={44}
                height={44}
                priority
                className="h-11 w-11 shrink-0 object-contain"
              />
              <span className="font-display text-lg sm:text-xl tracking-[0.22em] uppercase text-ivory">
                {config.brand.name || "Suchora"}
              </span>
            </Link>

            <div className="hidden lg:flex items-center gap-10">
              {navLinks.map((link) => (
                <Link
                  key={link.id}
                  href={link.href}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className={`nav-link font-sans-luxury relative transition-colors ${
                    pathname === link.href
                      ? "text-bronze after:content-[''] after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-px after:bg-bronze"
                      : "hover:text-bronze"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="hidden sm:flex"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Open search"
              >
                <Search className="h-5 w-5" />
              </Button>
              <Link
                href={isAuthenticated ? "/profile" : "/auth"}
                aria-label={
                  isAuthenticated ? "Account profile" : "Sign in to account"
                }
                className={buttonVariants({ variant: "ghost", size: "icon" })}
              >
                <User className="h-5 w-5" />
              </Link>
              <Link
                href="/cart"
                aria-label={`Shopping bag, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
                className={buttonVariants({
                  variant: "ghost",
                  size: "icon",
                  className: "relative",
                })}
              >
                <ShoppingBag className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-silver text-silver-foreground text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              </Link>
            </div>
          </div>

          {isMobileMenuOpen && (
            <div
              id="mobile-primary-nav"
              className="lg:hidden py-6 border-t border-border animate-fade-in bg-background/95 backdrop-blur-md"
            >
              <div className="flex flex-col gap-4">
                {navLinks.map((link) => (
                  <Link
                    key={link.id}
                    href={link.href}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className={`nav-link min-h-11 flex items-center ${pathname === link.href ? "text-foreground" : ""}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
                <Button
                  variant="ghost"
                  className="justify-start px-0"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsSearchOpen(true);
                  }}
                >
                  <Search className="h-5 w-5 mr-2" />
                  Search
                </Button>
              </div>
            </div>
          )}
        </nav>
      </header>

      <SearchDialog open={isSearchOpen} onOpenChange={setIsSearchOpen} />
    </>
  );
};
