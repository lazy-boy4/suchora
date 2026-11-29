import { handleApiError, ok } from "@/lib/api";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getServerSiteConfig();
    return ok({ config });
  } catch (error) {
    return handleApiError(error);
  }
}
