import path from "node:path";
import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// Product analytics (docs/ANALYTICS.md). With NEXT_PUBLIC_POSTHOG_KEY set at
// build time, src/app/ingest passes /ingest/* on this origin on to PostHog.
// It is a route and not a rewrite: a rewrite would send PostHog the browser's
// cookies, the owner's /review login among them.
const analyticsProxy = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim());

const nextConfig: NextConfig = {
  output: "standalone",
  // PostHog's API paths end in a slash (/ingest/e/); Next.js would answer
  // them with a redirect. redirects() below removes the trailing slash from
  // every other path, as Next.js does by default.
  skipTrailingSlashRedirect: analyticsProxy,
  reactCompiler: true,
  turbopack: {
    root: path.resolve(__dirname),
  },
  transpilePackages: ["lucide-react"],
  experimental: {
    optimizePackageImports: ["lucide-react"],
    optimizeCss: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 2592000, // 30 days for static CDN images
    dangerouslyAllowSVG: false,
    contentDispositionType: "inline",
  },
  compress: true,
  productionBrowserSourceMaps: false,
  async headers() {
    const headerEntries = [
      {
        source: "/((?!_next|review$|review/|api/review/|ingest/).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600",
          },
        ],
      },
      // The owner's private page: no browser or CDN may keep a copy.
      ...["/review", "/api/review/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      })),
      {
        source: "/:path*",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          { key: "Content-Type", value: "application/xml" },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, must-revalidate",
          },
        ],
      },
      {
        source: "/manifest.json",
        headers: [
          {
            key: "Content-Type",
            value: "application/manifest+json",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/robots.txt",
        headers: [
          { key: "Content-Type", value: "text/plain" },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, must-revalidate",
          },
        ],
      },
      {
        source: "/:path*.{jpg,jpeg,png,gif,webp,avif,svg,ico}",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];

    if (isProd) {
      headerEntries.push({
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      });
    }

    return headerEntries;
  },
  async rewrites() {
    return [];
  },
  async redirects() {
    if (!analyticsProxy) return [];
    return [
      {
        source: "/:path((?!ingest/).+)/",
        destination: "/:path",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
