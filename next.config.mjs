import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildVersion } from "./build-tools/build-version.mjs";

// Counted once per build; lib/site-version.ts reads these.
const site = buildVersion(path.dirname(fileURLToPath(import.meta.url)));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    // One value per build: the product pages' snapshot of the menu is kept under it (lib/menuScope.ts).
    MENU_BUILD_ID: process.env.VERCEL_DEPLOYMENT_ID || String(Date.now()),
    SITE_BUILD_VERSION: site.version,
    SITE_PACKAGE_VERSION: site.packageVersion,
    SITE_BUILD_COMMIT: site.commit,
  },
  images: {
    // Product and banner assets are already compressed. Serve them directly to
    // avoid spending Vercel Image Optimization transformations on each variant.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 1080, 1200],
    imageSizes: [640],
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
    // BUILD_CPUS=4 caps the page-building workers when the build machine is short of memory.
    ...(process.env.BUILD_CPUS ? { cpus: Number(process.env.BUILD_CPUS) } : {}),
  },
  async headers() {
    const assets = "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800";
    return [
      {
        source: "/:dir(products|small-photo|images|icons|category-icons|custom-cakes|homepage-banners|homepage-banners-v2|general-aisles|bakery-aisles|beverage-aisles|sweets-aisles|category-intros)/:path*",
        headers: [
          { key: "Cache-Control", value: assets },
          // Browsers refuse to show these photos when another website embeds them (hotlinking).
          { key: "Cross-Origin-Resource-Policy", value: "same-site" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/returns", destination: "/return-policy", permanent: true },
      { source: "/shipping-policy", destination: "/return-policy", permanent: true },
      { source: "/delivery", destination: "/visit", permanent: true },
      {
        source: "/refund-policy",
        destination: "/return-policy",
        permanent: true,
      },
      {
        source: "/baby-celebrations",
        destination: "/celebrations",
        permanent: true,
      },
      {
        source: "/baby-celebrations/:path*",
        destination: "/celebrations/:path*",
        permanent: true,
      },
      // General's Party Supplies aisle became Celebrations > Party Items (lib/celebrationsAisles.ts).
      {
        source: "/general/party-supplies",
        destination: "/celebrations/party-items",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
