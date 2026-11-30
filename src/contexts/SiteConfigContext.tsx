"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  defaultSiteConfig,
  siteConfigSchema,
  type SiteConfig,
} from "@/lib/siteConfig";

interface SiteConfigSaveResult {
  success: boolean;
  error?: string;
}

interface SiteConfigContextValue {
  config: SiteConfig;
  isSaving: boolean;
  refreshConfig: () => Promise<void>;
  saveConfig: (config: SiteConfig) => Promise<SiteConfigSaveResult>;
  resetConfig: () => Promise<SiteConfigSaveResult>;
}

const SITE_CONFIG_CHANNEL = "suchora_site_config_sync";
const SiteConfigContext = createContext<SiteConfigContextValue | undefined>(
  undefined
);

export function SiteConfigProvider({
  children,
  initialConfig,
}: {
  children: ReactNode;
  initialConfig?: SiteConfig;
}) {
  const [config, setConfig] = useState<SiteConfig>(() =>
    initialConfig
      ? siteConfigSchema.parse(initialConfig)
      : siteConfigSchema.parse(defaultSiteConfig)
  );
  const [isSaving, setIsSaving] = useState(false);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/settings/public", { cache: "no-store" });
      if (!res.ok) return;
      const body = (await res.json()) as {
        success?: boolean;
        data?: { config?: unknown };
      };
      const parsed = siteConfigSchema.safeParse(body?.data?.config);
      if (parsed.success) {
        setConfig(parsed.data);
      }
    } catch {
      // Keep current validated config if network fetch fails
    }
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(SITE_CONFIG_CHANNEL);
    channel.onmessage = (event: MessageEvent<unknown>) => {
      const parsed = siteConfigSchema.safeParse(event.data);
      if (parsed.success) {
        setConfig(parsed.data);
      }
    };
    return () => channel.close();
  }, []);

  const broadcast = (next: SiteConfig) => {
    if (typeof BroadcastChannel === "undefined") return;
    try {
      const channel = new BroadcastChannel(SITE_CONFIG_CHANNEL);
      channel.postMessage(next);
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  };

  const saveConfig = useCallback(
    async (nextConfig: SiteConfig): Promise<SiteConfigSaveResult> => {
      const validated = siteConfigSchema.safeParse(nextConfig);
      if (!validated.success) {
        return {
          success: false,
          error:
            validated.error.issues[0]?.message ?? "Invalid store settings.",
        };
      }

      setIsSaving(true);
      try {
        const res = await fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ config: validated.data }),
        });

        const body = (await res.json().catch(() => ({}))) as {
          success?: boolean;
          data?: { config?: SiteConfig };
          error?: { message?: string };
        };

        if (!res.ok || !body.success || !body.data?.config) {
          return {
            success: false,
            error:
              body.error?.message ?? "Failed to save store settings on server.",
          };
        }

        const saved = siteConfigSchema.parse(body.data.config);
        setConfig(saved);
        broadcast(saved);
        return { success: true };
      } catch {
        return {
          success: false,
          error: "Network error while saving settings.",
        };
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const resetConfig = useCallback(async (): Promise<SiteConfigSaveResult> => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "DELETE",
        credentials: "include",
      });

      const body = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        data?: { config?: SiteConfig };
        error?: { message?: string };
      };

      if (!res.ok || !body.success || !body.data?.config) {
        return {
          success: false,
          error: body.error?.message ?? "Failed to restore store defaults.",
        };
      }

      const restored = siteConfigSchema.parse(body.data.config);
      setConfig(restored);
      broadcast(restored);
      return { success: true };
    } catch {
      return {
        success: false,
        error: "Network error while restoring defaults.",
      };
    } finally {
      setIsSaving(false);
    }
  }, []);

  return (
    <SiteConfigContext.Provider
      value={{ config, isSaving, refreshConfig, saveConfig, resetConfig }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig(): SiteConfigContextValue {
  const context = useContext(SiteConfigContext);
  if (!context)
    throw new Error("useSiteConfig must be used within a SiteConfigProvider");
  return context;
}
