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

const nextConfig: NextConfig = {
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
