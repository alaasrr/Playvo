import Image from "next/image";
import Link from "next/link";
import { dict } from "@/i18n";
import { text, type Site } from "@/lib/server/content";
import { tr, type Lang } from "@/lib/types";
import { telLink } from "@/lib/whatsapp";
import { Actions } from "./Actions";
import { Hills } from "./icons";

export function Footer({ lang, site }: { lang: Lang; site: Site }) {
  const t = dict(lang);
  const phone = text(site, "phone", lang), wa = text(site, "whatsapp", lang), email = text(site, "email", lang);
  const social = [["Instagram", text(site, "instagram", lang)], ["Facebook", text(site, "facebook", lang)]].filter(([, u]) => /^https:\/\//.test(u));
  return (
    <footer className="mt-24">
      <Hills className="h-20 md:h-36" />
      <div className="-mt-px bg-leaf pb-28 pt-8 md:pb-16">
        <div className="wrap grid gap-10 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <h2 className="text-3xl md:text-4xl">{t.contact.title}</h2>
            <Actions lang={lang} t={t} whatsapp={wa} className="mt-6" />
          </div>
          <nav aria-label={t.nav.services}>
            <h3 className="mb-2 text-xl">{t.nav.services}</h3>
            <ul>{site.categories.map((c) => <li key={c.id}><Link href={`/${lang}/services/${c.slug}`} className="inline-block py-1 font-semibold hover:underline">{tr(c, "title", lang)}</Link></li>)}</ul>
          </nav>
          <div className="font-semibold">
            <Image src="/brand/logo-circle.webp" alt="Playvo" width={132} height={132} className="mb-4 size-33" />
            <p><a className="inline-block py-1 hover:underline" dir="ltr" href={telLink(phone, wa)}>{phone}</a></p>
            <p><a className="inline-block break-all py-1 hover:underline" dir="ltr" href={`mailto:${email}`}>{email}</a></p>
            {social.map(([n, u]) => <p key={n}><a className="inline-block py-1 hover:underline" href={u} target="_blank" rel="noopener noreferrer">{n}</a></p>)}
            <p className="mt-4 text-sm">© {new Date().getFullYear()} Playvo. {t.footer.rights}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
