import Link from "next/link";
import type { Dict } from "@/i18n";
import type { Lang } from "@/lib/types";
import { waLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./icons";

/** The two choices shown on every service: book, or ask on WhatsApp with the service name already written. */
export function Actions({ lang, t, whatsapp, service, query = "", className = "" }: { lang: Lang; t: Dict; whatsapp: string; service?: string; query?: string; className?: string }) {
  const message = service ? t.whatsapp.service.replace("{service}", service) : t.whatsapp.general;
  return (
    <div className={`flex flex-wrap gap-x-4 gap-y-5 ${className}`}>
      <Link href={`/${lang}/book${query}`} className="btn btn-sun">{t.cta.book}</Link>
      <a href={waLink(whatsapp, message)} target="_blank" rel="noopener noreferrer" className="btn btn-wa"><WhatsAppIcon />{t.cta.whatsapp}</a>
    </div>
  );
}
