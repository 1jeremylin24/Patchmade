import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Public pages only. The dashboard and status page ask search engines to skip them.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/privacy", "/terms", "/accessibility"].map((path) => ({ url: SITE_URL + path }));
}
