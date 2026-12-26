import { handleApiError, ok } from "@/lib/api";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

export async function GET() {
  try {
    const config = await getServerSiteConfig();
    const res = ok({ config });
    res.headers.set(
      "Cache-Control",
      "public, s-maxage=60, stale-while-revalidate=300"
    );
    return res;
  } catch (error) {
    return handleApiError(error);
  }
}
