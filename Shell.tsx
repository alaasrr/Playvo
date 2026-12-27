"use client";
import { CalendarCheck, ExternalLink, FileText, Image as ImageIcon, LayoutDashboard, LogOut, Shapes } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAdmin } from "./context";

export const switchAdminLang = (to: string) => { document.cookie = `admin_lang=${to};path=/admin;max-age=31536000;samesite=lax`; location.reload(); };

export function Shell({ children }: { children: ReactNode }) {
  const { t, lang, db } = useAdmin(), path = usePathname();
  const items = [["/admin", t.nav.home, LayoutDashboard], ["/admin/bookings", t.nav.bookings, CalendarCheck], ["/admin/services", t.nav.services, Shapes], ["/admin/gallery", t.nav.gallery, ImageIcon], ["/admin/content", t.nav.content, FileText]] as const;
  const logout = async () => { await db.auth.signOut(); location.href = "/admin/login"; };
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[250px_1fr]">
      <aside className="flex items-center gap-2 bg-white px-4 py-2 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:p-5">
        <Image src="/brand/logo.svg" alt="Playvo" width={128} height={46} unoptimized className="h-9 w-auto lg:mb-6 lg:h-12 lg:self-start" />
        <nav aria-label={t.title} className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:static lg:flex-col lg:gap-1 lg:border-0">
          {items.map(([href, label, Icon]) => {
            const on = href === "/admin" ? path === href : path.startsWith(href);
            return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-center text-xs font-bold leading-tight lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-4 lg:text-base ${on ? "bg-mist" : "hover:bg-mist"}`}><Icon size={21} />{label}</Link>;
          })}
        </nav>
        <div className="ms-auto flex items-center lg:ms-0 lg:mt-auto lg:flex-col lg:items-stretch">
          <a href={`/${lang}`} target="_blank" aria-label={t.viewSite} className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold hover:bg-mist lg:px-4"><ExternalLink size={20} /><span className="hidden lg:inline">{t.viewSite}</span></a>
          <button type="button" onClick={() => switchAdminLang(lang === "ar" ? "en" : "ar")} className="min-h-11 rounded-xl px-3 text-start font-semibold hover:bg-mist lg:px-4">{t.language}</button>
          <button type="button" onClick={logout} aria-label={t.logout} className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold hover:bg-mist lg:px-4"><LogOut size={20} /><span className="hidden lg:inline">{t.logout}</span></button>
        </div>
      </aside>
      <main className="min-w-0 p-4 pb-28 md:p-8 lg:pb-12">{children}</main>
    </div>
  );
}
