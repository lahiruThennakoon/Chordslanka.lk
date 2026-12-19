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

/**
 * What a page may load and from where. Scripts and styles written into the
 * page are allowed because the framework and the theme switch need them; what
 * this stops is anything loaded from, sent to, or framed by another site.
 */
/** Set once the AdSense account exists; until then no Google address is allowed at all. */
const ADS_ON = /^ca-pub-\d{10,20}$/.test((process.env.ADSENSE_CLIENT ?? "").trim());
// Adverts are served from a changing set of Google addresses, so these are the families, not single hosts.
const AD_HOSTS = ADS_ON
  ? " https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com https://*.adtrafficquality.google https://*.gstatic.com"
  : "";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${AD_HOSTS}`,
  "style-src 'self' 'unsafe-inline'",
  // Artist photos come from Wikimedia, which answers from more than one of its own addresses.
  // An advert's picture can come from any advertiser's address.
  `img-src 'self' data: blob: https://upload.wikimedia.org https://*.wikimedia.org${ADS_ON ? " https:" : ""}`,
  "font-src 'self' data:",
  `connect-src 'self'${AD_HOSTS}`,
  `frame-src 'self' blob: https://challenges.cloudflare.com${AD_HOSTS}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

/** Sent with every response. */
const SECURITY_HEADERS = [
  // Browsers must not guess a file's type from its contents.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No other site may put these pages in a frame. (The admin editor frames its own file preview.)
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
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
      {
        source: "/:path*",
        headers:
          // Development tooling needs eval and a live-reload socket, so the policy is for the built site.
          process.env.NODE_ENV === "production"
            ? [...SECURITY_HEADERS, { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY }]
            : SECURITY_HEADERS,
      },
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
    // Not "/api/**": the play counter and sign-in have no use for an OCR engine.
    "/api/upload": OCR_RUNTIME_FILES,
    "/api/cron/**": OCR_RUNTIME_FILES,
    "/api/admin/**": OCR_RUNTIME_FILES,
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
