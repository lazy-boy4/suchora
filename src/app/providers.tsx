"use client";

import type { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { SiteConfigProvider } from "@/contexts/SiteConfigContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import type { SiteConfig } from "@/lib/siteConfig";

interface ProvidersProps {
  children: ReactNode;
  initialSiteConfig?: SiteConfig;
}

export function Providers({ children, initialSiteConfig }: ProvidersProps) {
  return (
    <SiteConfigProvider initialConfig={initialSiteConfig}>
      <AuthProvider>
        <CartProvider>
          <TooltipProvider>
            <Toaster />
            {children}
          </TooltipProvider>
        </CartProvider>
      </AuthProvider>
    </SiteConfigProvider>
  );
}
