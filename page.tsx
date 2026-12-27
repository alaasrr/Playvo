import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Actions } from "@/components/site/Actions";
import { CategoryGrid } from "@/components/site/Cards";
import { Gallery } from "@/components/site/Gallery";
import { Goo } from "@/components/site/Goo";
import { Hero } from "@/components/site/Hero";
import { dict, isLang } from "@/i18n";
import { getSite, text } from "@/lib/server/content";
import { pageMeta } from "@/lib/server/page-meta";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const site = await getSite();
  return { ...pageMeta(lang, "", text(site, "seo_title", lang), text(site, "seo_description", lang)), title: { absolute: text(site, "seo_title", lang) } };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = dict(lang), site = await getSite(), c = (k: string) => text(site, k, lang);
  const gallery = site.images.filter((i) => i.in_gallery).slice(0, 8);
  return (
    <>
      <Hero label={t.home.letters} hint={t.home.hint}>
        <h1 className="text-[clamp(2.1rem,7vw,4.2rem)]">{c("hero_title")}</h1>
        <p className="mx-auto mt-2 max-w-2xl text-lg md:text-2xl">{c("hero_text")}</p>
        <Actions lang={lang} t={t} whatsapp={c("whatsapp")} className="mt-6 justify-center" />
      </Hero>

      <section className="wrap pt-14 text-center md:pt-24" aria-labelledby="services">
        <h2 id="services" className="text-4xl md:text-5xl">{c("services_title")}</h2>
        <p className="mt-2 text-xl text-soft">{c("services_text")}</p>
        <CategoryGrid categories={site.categories} lang={lang} className="mt-8 md:mt-12" />
      </section>

      <section className="relative mt-16 overflow-clip bg-cream pb-16 pt-40 md:mt-24 md:pb-24 md:pt-56" aria-labelledby="about">
        <Goo color="#F5A623" />
        <div className="wrap relative grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className="rise relative">
          <div className="relative aspect-5/4 overflow-hidden rounded-[56px] border-10 border-sun bg-mist">
            {c("about_image") && <Image src={c("about_image")} alt="" fill sizes="(min-width:768px) 560px, 92vw" className="object-cover" />}
          </div>
          <p className="absolute -bottom-7 end-4 flex items-center gap-3 rounded-full bg-sky px-7 py-3 font-display font-bold shadow-lg md:end-8"><span className="text-5xl leading-none">{c("experience_years")}</span><span className="max-w-28 leading-tight">{t.home.years}</span></p>
        </div>
        <div className="mt-6 md:mt-0">
          <h2 id="about" className="text-4xl md:text-5xl">{c("about_title")}</h2>
          <p className="mt-4 text-lg md:text-xl">{c("about_text")}</p>
          <p className="mt-4 font-display text-xl font-bold text-forest">{c("safety")}</p>
          <Link href={`/${lang}/about`} className="btn btn-white mt-7 border-2 border-line">{t.cta.more}</Link>
        </div>
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="wrap pt-16 md:pt-24" aria-labelledby="gallery">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id="gallery" className="text-4xl md:text-5xl">{t.home.gallery}</h2>
            <Link href={`/${lang}/gallery`} className="py-2 font-display text-lg font-bold underline decoration-sun decoration-4 underline-offset-8">{t.cta.viewGallery}</Link>
          </div>
          <Gallery images={gallery} lang={lang} t={{ ...t.gallery, close: t.nav.close }} />
        </section>
      )}
    </>
  );
}
