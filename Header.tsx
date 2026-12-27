"use client";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Dict } from "@/i18n";
import type { Lang } from "@/lib/types";

export function LangSwitch({ lang, className = "" }: { lang: Lang; className?: string }) {
  const rest = usePathname().replace(/^\/(ar|en)/, "");
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(window.location.search), [rest]);
  return (
    <div className={`flex items-center rounded-full bg-mist p-1 font-display text-sm font-bold ${className}`}>
      {([["ar", "العربية"], ["en", "English"]] as const).map(([l, label]) => (
        <a key={l} href={`/${l}${rest}${query}`} lang={l} hrefLang={l} aria-current={l === lang ? "true" : undefined}
          onClick={() => { document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`; }}
          className={`grid min-h-9 place-items-center rounded-full px-3 ${l === lang ? "bg-ink text-white" : "text-ink hover:bg-white"}`}>{label}</a>
      ))}
    </div>
  );
}

export function Header({ lang, t }: { lang: Lang; t: { nav: Dict["nav"]; book: string } }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", esc); };
  }, [open]);
  const links = [["", t.nav.home], ["/services", t.nav.services], ["/gallery", t.nav.gallery], ["/about", t.nav.about], ["/contact", t.nav.contact]] as const;
  const active = (p: string) => (p === "" ? path === `/${lang}` : path.startsWith(`/${lang}${p}`));
  return (
    <header className="site sticky top-0 z-40 bg-white shadow-[0_1px_0_var(--color-line)]">
      <div className="wrap flex h-18 items-center gap-4">
        <Link href={`/${lang}`} className="shrink-0"><Image src="/brand/logo.svg" alt="Playvo" width={128} height={46} priority unoptimized className="h-10 w-auto sm:h-12" /></Link>
        <nav aria-label={t.nav.main} className="ms-auto hidden gap-1 lg:flex">
          {links.map(([p, label]) => (
            <Link key={p} href={`/${lang}${p}`} aria-current={active(p) ? "page" : undefined}
              className={`rounded-full px-4 py-2 font-display text-[17px] font-semibold ${active(p) ? "bg-mist" : "hover:bg-mist"}`}>{label}</Link>
          ))}
        </nav>
        <LangSwitch lang={lang} className="ms-auto lg:ms-0" />
        <Link href={`/${lang}/book`} className="btn btn-sun hidden min-h-11! px-5! text-base! lg:inline-flex">{t.book}</Link>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? t.nav.close : t.nav.menu}
          className="grid size-11 place-items-center rounded-full bg-mist lg:hidden">{open ? <X /> : <Menu />}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label={t.nav.main} initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.2 }}
            className="absolute inset-x-0 top-full flex h-[calc(100dvh-4.5rem)] flex-col gap-1 overflow-y-auto bg-white p-5 lg:hidden">
            {links.map(([p, label]) => (
              <Link key={p} href={`/${lang}${p}`} aria-current={active(p) ? "page" : undefined}
                className={`rounded-2xl px-5 py-3 font-display text-2xl font-bold ${active(p) ? "bg-mist" : ""}`}>{label}</Link>
            ))}
            <Link href={`/${lang}/book`} className="btn btn-sun mt-4">{t.book}</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
