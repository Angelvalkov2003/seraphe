import type { NextConfig } from "next";
import { DEVICE_WIDTHS, IMAGE_WIDTHS } from "./lib/image-widths";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // proxy.ts strips trailing slashes itself, so old URLs (/за-нас/) need one 301, not 308 + 301.
  skipTrailingSlashRedirect: true,
  images: {
    deviceSizes: DEVICE_WIDTHS,
    imageSizes: IMAGE_WIDTHS,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // The old shop, until every image is imported into Cloudinary.
      { protocol: "https", hostname: "seraphe.bg", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
