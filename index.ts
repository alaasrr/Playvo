import ar, { type Dict } from "./ar";
import en from "./en";
import type { Lang } from "@/lib/types";

export const langs: Lang[] = ["ar", "en"];
export const isLang = (v: string): v is Lang => v === "ar" || v === "en";
export const dict = (lang: Lang): Dict => (lang === "en" ? en : ar);
export type { Dict };
