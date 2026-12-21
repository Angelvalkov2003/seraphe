import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // The old shop, until every image is imported into Cloudinary.
      { protocol: "https", hostname: "seraphe.bg", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
};

export default nextConfig;
