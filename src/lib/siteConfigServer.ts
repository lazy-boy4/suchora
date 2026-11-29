import { eq } from "drizzle-orm";
import { getDb, requireDb, storeSettings } from "@/db";
import { defaultSiteConfig, siteConfigSchema, type SiteConfig } from "@/lib/siteConfig";

export const SITE_CONFIG_DB_KEY = "site_config";

export function cloneDefaultSiteConfig(): SiteConfig {
  return siteConfigSchema.parse(defaultSiteConfig);
}

export async function getServerSiteConfig(): Promise<SiteConfig> {
  const db = getDb();
  if (!db) {
    return cloneDefaultSiteConfig();
  }

  try {
    const [row] = await db
      .select({ value: storeSettings.value })
      .from(storeSettings)
      .where(eq(storeSettings.key, SITE_CONFIG_DB_KEY))
      .limit(1);

    if (!row) {
      return cloneDefaultSiteConfig();
    }

    const parsed = siteConfigSchema.safeParse(row.value);
    return parsed.success ? parsed.data : cloneDefaultSiteConfig();
  } catch {
    return cloneDefaultSiteConfig();
  }
}

export async function saveServerSiteConfig(
  nextConfig: unknown,
  updatedBy: string,
): Promise<SiteConfig> {
  const db = requireDb();
  const validated = siteConfigSchema.parse(nextConfig);

  await db
    .insert(storeSettings)
    .values({
      key: SITE_CONFIG_DB_KEY,
      value: validated,
      updatedBy,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: storeSettings.key,
      set: {
        value: validated,
        updatedBy,
        updatedAt: new Date(),
      },
    });

  return validated;
}

export async function resetServerSiteConfig(updatedBy: string): Promise<SiteConfig> {
  const defaults = cloneDefaultSiteConfig();
  return saveServerSiteConfig(defaults, updatedBy);
}
