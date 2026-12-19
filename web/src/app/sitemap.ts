import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDb } from "@/db";
import { siteUrl } from "@/lib/site-url";
import { listSitemapEntries } from "@/server/queries/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built per request: the catalogue changes without a deploy.
  await connection();
  const { songs, artists } = await listSitemapEntries(getDb());

  return [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1 },
    ...["/songs", "/artists", "/top", "/new", "/contributors", "/request", "/upload", "/about", "/contact", "/rights", "/privacy"].map((path) => ({
      url: `${siteUrl}${path}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...songs.map((song) => ({
      url: `${siteUrl}/songs/${song.id}`,
      lastModified: song.updatedAt,
      priority: 0.8,
    })),
    ...artists.map((artist) => ({
      url: `${siteUrl}/artists/${artist.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}
