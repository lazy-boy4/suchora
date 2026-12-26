import type { NextConfig } from "next";

const supabaseHost = (() => {
  const raw = process.env.SUPABASE_URL?.trim();
  if (!raw) return "eorqlvsnwigvshffwqvz.supabase.co";
  try {
    return new URL(raw).hostname;
  } catch {
    return "eorqlvsnwigvshffwqvz.supabase.co";
  }
})();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseHost,
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
