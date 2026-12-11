import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@hyzyla/pdfium", "sharp"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
