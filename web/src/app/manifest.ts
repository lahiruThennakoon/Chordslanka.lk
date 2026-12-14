import type { MetadataRoute } from "next";

/** What a phone or desktop needs to install the site as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Chordslanka — Sinhala song chords",
    short_name: "Chordslanka",
    description: "Sinhala song chords and lyrics. Transpose, see the shapes, and play along.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0e0c12",
    theme_color: "#0e0c12",
    categories: ["music", "education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Favourites", url: "/favorites" },
      { name: "All songs", url: "/songs" },
    ],
  };
}
