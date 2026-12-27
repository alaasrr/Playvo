import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { getSite } from "@/lib/server/content";

export const revalidate = 300;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSite(), slug = new Map(site.categories.map((c) => [c.id, c.slug]));
  const paths = ["", "/services", "/gallery", "/about", "/contact", "/book", ...site.categories.map((c) => `/services/${c.slug}`), ...site.services.map((s) => `/services/${slug.get(s.category_id)}/${s.slug}`)];
  return paths.flatMap((p) => (["ar", "en"] as const).map((l) => ({ url: `${SITE_URL}/${l}${p}`, alternates: { languages: { ar: `${SITE_URL}/ar${p}`, en: `${SITE_URL}/en${p}` } } })));
}
