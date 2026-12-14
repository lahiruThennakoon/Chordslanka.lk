import type { NextConfig } from "next";

/**
 * Everything Tesseract needs at run time that the build's file tracing cannot
 * see. It runs in a worker thread started from a file path, so tracing finds
 * the entry file and none of what that file requires; the deployed function
 * then has a worker that dies on its first `require`, and the OCR call waits
 * on it until the extraction times out.
 */
const OCR_RUNTIME_FILES = [
  // Language models, opened by path.
  "./tessdata/*.traineddata.gz",
  // The worker script and its own modules.
  "./node_modules/tesseract.js/package.json",
  "./node_modules/tesseract.js/src/**/*",
  // The recognition engine. In Node the library always loads the full build,
  // with or without SIMD depending on the host CPU.
  "./node_modules/tesseract.js-core/package.json",
  "./node_modules/tesseract.js-core/index.js",
  "./node_modules/tesseract.js-core/tesseract-core.js",
  "./node_modules/tesseract.js-core/tesseract-core.wasm",
  "./node_modules/tesseract.js-core/tesseract-core-simd.js",
  "./node_modules/tesseract.js-core/tesseract-core-simd.wasm",
  // Packages the worker script requires.
  "./node_modules/wasm-feature-detect/**/*",
  "./node_modules/bmp-js/**/*",
  "./node_modules/is-url/**/*",
  "./node_modules/regenerator-runtime/**/*",
  "./node_modules/node-fetch/**/*",
  "./node_modules/whatwg-url/**/*",
  "./node_modules/tr46/**/*",
  "./node_modules/webidl-conversions/**/*",
];

/** Sent with every response. */
const SECURITY_HEADERS = [
  // Browsers must not guess a file's type from its contents.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No other site may put these pages in a frame.
  { key: "X-Frame-Options", value: "DENY" },
  // Other sites learn which site a visitor came from, not which page.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site uses none of these device features.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        // Always asked for afresh, so a new version of the worker is picked up at once.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  serverExternalPackages: ["@hyzyla/pdfium", "sharp", "tesseract.js"],
  outputFileTracingIncludes: {
    // Every route that can run an extraction lives under one of these.
    "/api/**": OCR_RUNTIME_FILES,
    "/admin/**": OCR_RUNTIME_FILES,
  },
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
