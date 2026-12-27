import "server-only";
import { cache } from "react";
import seed from "@/content/seed.json";
import { hasSupabase } from "@/lib/env";
import { supabasePublic } from "@/lib/supabase/server";
import type { Category, Color, ContentRow, Lang, Service, SiteImage } from "@/lib/types";

export type Site = {
  categories: Category[];
  services: Service[];
  images: SiteImage[];
  content: Record<string, { ar: string; en: string }>;
};

/** The catalog content, used until Supabase is connected so the design can be seen right away. */
function fromSeed(): Site {
  const site: Site = { categories: [], services: [], images: [], content: seed.content };
  seed.categories.forEach((c, i) => {
    const { services, ...cat } = c;
    site.categories.push({ ...cat, color: cat.color as Color, id: c.slug, sort: i, visible: true });
    services.forEach((s, j) => {
      const { images, ...rest } = s;
      site.services.push({ ...rest, id: s.slug, category_id: c.slug, image_url: images[0] ?? null, sort: j, visible: true });
      images.forEach((url, n) => site.images.push({ id: `${s.slug}-${n}`, service_id: s.slug, in_gallery: false, url, alt_ar: s.title_ar, alt_en: s.title_en, sort: n }));
    });
  });
  seed.gallery.forEach((g, n) => site.images.push({ id: `g-${n}`, service_id: null, in_gallery: true, sort: n, ...g }));
  return site;
}

/** Everything the public pages show. Read from Supabase and cached with the page. */
export const getSite = cache(async (): Promise<Site> => {
  if (!hasSupabase) return fromSeed();
  const db = supabasePublic();
  const [c, s, i, t] = await Promise.all([
    db.from("categories").select("*").eq("visible", true).order("sort"),
    db.from("services").select("*").eq("visible", true).order("sort"),
    db.from("images").select("*").order("sort"),
    db.from("site_content").select("key,value_ar,value_en"),
  ]);
  const error = c.error ?? s.error ?? i.error ?? t.error;
  // Failing here keeps the last good version of the page online instead of showing an empty one.
  if (error) throw new Error(`Could not read content from Supabase: ${error.message}`);
  const content: Site["content"] = { ...seed.content };
  for (const row of t.data as ContentRow[]) content[row.key] = { ar: row.value_ar, en: row.value_en };
  const ids = new Set((c.data as Category[]).map((x) => x.id));
  return {
    categories: c.data as Category[],
    services: (s.data as Service[]).filter((x) => ids.has(x.category_id)),
    images: i.data as SiteImage[],
    content,
  };
});

export const text = (site: Site, key: string, lang: Lang) => site.content[key]?.[lang] ?? "";
