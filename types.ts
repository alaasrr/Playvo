export type Lang = "ar" | "en";
export type Color = "yellow" | "blue" | "green" | "orange";
export type Category = {
  id: string; slug: string; color: Color; image_url: string | null;
  title_ar: string; title_en: string; short_ar: string; short_en: string; intro_ar: string; intro_en: string;
  sort: number; visible: boolean;
};
export type Service = {
  id: string; category_id: string; slug: string; image_url: string | null;
  title_ar: string; title_en: string; desc_ar: string; desc_en: string;
  sort: number; visible: boolean;
};
export type SiteImage = { id: string; service_id: string | null; in_gallery: boolean; url: string; alt_ar: string; alt_en: string; sort: number };
export type ContentRow = { key: string; value_ar: string; value_en: string };
export type Status = "pending" | "confirmed" | "rejected" | "completed";
export type Booking = {
  id: string; reference: string; full_name: string; phone: string; email: string;
  service_id: string | null; category_ar: string; category_en: string; service_ar: string; service_en: string;
  event_date: string; location: string; participants: number; contact_method: "whatsapp" | "phone" | "email";
  notes: string; lang: Lang; status: Status; internal_notes: string;
  email_status: string; whatsapp_status: string; created_at: string;
};
/** Picks the Arabic or English version of a field: tr(service, "title", lang) */
export function tr<K extends string>(row: Record<`${K}_ar` | `${K}_en`, string>, field: K, lang: Lang): string {
  return row[`${field}_${lang}` as `${K}_ar` | `${K}_en`];
}
