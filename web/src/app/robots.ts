import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/search", "/favorites", "/offline"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
