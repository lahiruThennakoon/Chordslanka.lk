/*
 * The Chordslanka service worker.
 *
 * - Pages come from the network; a copy of each song page is kept, so a song
 *   opened before still opens with no signal. Anything else shows /offline.
 * - Build files under /_next/static never change for a given name, so they
 *   are kept and reused.
 * - Nothing private is kept: the admin area, the API, sign-in pages and
 *   anything that is not a plain GET are left alone.
 */
const VERSION = "v2";
const PAGES = `chordslanka-pages-${VERSION}`;
const STATIC = `chordslanka-static-${VERSION}`;
const OFFLINE_URL = "/offline";
const MAX_PAGES = 80;
const MAX_STATIC = 250;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith("chordslanka-") && name !== PAGES && name !== STATIC)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/** Drop the oldest entries beyond the limit. */
async function trim(cacheName, limit, keep) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  const extra = keys.filter((request) => new URL(request.url).pathname !== keep);
  for (const request of extra.slice(0, Math.max(0, extra.length - limit))) {
    await cache.delete(request);
  }
}

const isKeptPage = (url) => /^\/songs\/[0-9a-f-]{36}$/i.test(url.pathname) || url.pathname === "/favorites";
const isPrivate = (url) =>
  url.pathname.startsWith("/admin") ||
  url.pathname.startsWith("/api") ||
  url.pathname.startsWith("/signin") ||
  url.pathname.startsWith("/signup") ||
  url.pathname.startsWith("/forgot-password") ||
  url.pathname.startsWith("/reset-password");

async function page(event, request, url) {
  // One copy per page, whatever query string it was opened with.
  const key = url.origin + url.pathname;
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic" && isKeptPage(url)) {
      // The copy is written on the side, so the page is not held back while it streams in.
      const copy = response.clone();
      event.waitUntil(
        caches
          .open(PAGES)
          .then((cache) => cache.put(key, copy))
          .then(() => trim(PAGES, MAX_PAGES, OFFLINE_URL))
          .catch(() => {}),
      );
    }
    return response;
  } catch {
    const cache = await caches.open(PAGES);
    return (await cache.match(key)) || (await cache.match(OFFLINE_URL)) || Response.error();
  }
}

async function buildFile(event, request) {
  const cache = await caches.open(STATIC);
  const held = await cache.match(request);
  if (held) return held;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const copy = response.clone();
    event.waitUntil(
      cache
        .put(request, copy)
        .then(() => trim(STATIC, MAX_STATIC))
        .catch(() => {}),
    );
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isPrivate(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(page(event, request, url));
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(buildFile(event, request));
  }
});
