import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { Balloons } from "@/components/site/Balloons";
import { Footer } from "@/components/site/Footer";
import { Play } from "@/components/site/Play";
import { Header } from "@/components/site/Header";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { dict, isLang, langs } from "@/i18n";
import { SITE_URL } from "@/lib/env";
import { fontVars } from "@/lib/fonts";
import { getSite, text } from "@/lib/server/content";

export const revalidate = 300; // Dashboard edits refresh pages at once; this is only a safety net.
export const generateStaticParams = () => langs.map((lang) => ({ lang }));
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const site = await getSite();
  const title = text(site, "seo_title", lang), description = text(site, "seo_description", lang);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: "%s | Playvo" },
    description,
    openGraph: { siteName: "Playvo", type: "website", locale: lang === "ar" ? "ar_LB" : "en_US", images: [{ url: "/brand/og.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}

// Runs before the page paints, so returning visitors never see a flash of the intro.
const introScript = `try{if(sessionStorage.getItem("introSeen")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("no-intro");else setTimeout(function(){document.documentElement.classList.add("no-intro")},15000)}catch(e){document.documentElement.classList.add("no-intro")}`;

export default async function Layout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = dict(lang);
  const site = await getSite();
  const business = {
    "@context": "https://schema.org", "@type": "LocalBusiness", name: "Playvo", url: SITE_URL, image: `${SITE_URL}/brand/og.jpg`,
    telephone: `+${text(site, "whatsapp", lang)}`, email: text(site, "email", lang), description: text(site, "seo_description", lang),
  };
  return (
    <html lang={lang} dir={t.dir} className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <noscript><style>{".site-only,header.site,.wa-float{opacity:1!important;visibility:visible!important;transform:none!important}.intro-only{display:none!important}html{overflow:auto!important}"}</style></noscript>
      </head>
      <body>
        <a href="#main" className="sr-only z-50 rounded-xl bg-white p-3 focus:not-sr-only focus:fixed focus:start-4 focus:top-4">{t.nav.skip}</a>
        <Balloons />
        <Play />
        <Header lang={lang} t={{ nav: t.nav, book: t.cta.book }} />
        <main id="main">{children}</main>
        <Footer lang={lang} site={site} />
        <WhatsAppFloat number={text(site, "whatsapp", lang)} message={t.whatsapp.general} label={t.cta.whatsapp} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
