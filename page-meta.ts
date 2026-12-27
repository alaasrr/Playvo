import "server-only";
import type { Metadata } from "next";
import type { Lang } from "@/lib/types";

/** Title, description, and the link between the Arabic and English version of a page. */
export function pageMeta(lang: Lang, path: string, title?: string, description?: string, image?: string | null): Metadata {
  return {
    ...(title && { title }), ...(description && { description }),
    alternates: { canonical: `/${lang}${path}`, languages: { ar: `/ar${path}`, en: `/en${path}`, "x-default": `/ar${path}` } },
    openGraph: {
      siteName: "Playvo", type: "website", locale: lang === "ar" ? "ar_LB" : "en_US", url: `/${lang}${path}`,
      ...(title && { title }), ...(description && { description }), images: [image || "/brand/og.jpg"],
    },
  };
}
