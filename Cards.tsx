import { Bus, CakeSlice, Castle, Flower2, Music, Palette, PartyPopper, Truck, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { tr, type Category, type Lang, type Service } from "@/lib/types";
import { Star } from "./icons";
import { Tilt } from "./Tilt";

/** A picture for each category, so the choice is clear at a glance. New categories get the Playvo star. */
const ICONS: Record<string, LucideIcon> = { activities: Palette, trips: Bus, events: PartyPopper, music: Music, rentals: Castle, decor: Flower2, logistics: Truck, hospitality: CakeSlice };

export function CategoryCard({ c, lang, index = 0 }: { c: Category; lang: Lang; index?: number }) {
  const other = lang === "ar" ? "en" : "ar", Icon = ICONS[c.slug];
  return (
    <li className="rise" data-color={c.color}>
      <div className="bob h-full" style={{ animationDelay: `${index * -0.7}s` }}>
        <Tilt className="h-full">
          <Link href={`/${lang}/services/${c.slug}`} className="toy group relative flex h-full flex-col rounded-[24px] bg-(--c) p-1.5 pb-4 [transform-style:preserve-3d] sm:rounded-card sm:p-2.5 sm:pb-6">
            {["-start-1 -top-2 [--x:-14px] [--y:-16px]", "-end-1 top-1/4 [--x:16px] [--y:-10px]", "max-sm:hidden bottom-6 -start-1 [--x:-14px] [--y:12px]"].map((at) => <Star key={at} className={`burst absolute z-10 size-6 text-sun sm:size-8 ${at}`} />)}
            <div className="relative aspect-4/3 overflow-hidden rounded-[19px] bg-(--tint)">
              {c.image_url && <Image src={c.image_url} alt="" fill sizes="(min-width:1024px) 280px, 46vw" className="object-cover transition-transform duration-500 group-hover:scale-110" />}
            </div>
            <span className="wiggle relative z-10 mx-auto -mt-6 grid size-12 shrink-0 place-items-center rounded-full border-4 border-(--c) bg-white sm:-mt-8 sm:size-16">{Icon ? <Icon className="size-6 sm:size-8" aria-hidden="true" /> : <Star className="size-6 text-(--c) sm:size-8" />}</span>
            <div className="px-1.5 pt-1.5 text-center [transform:translateZ(36px)] sm:px-3 sm:pt-2">
              <h3 className="text-base leading-snug sm:text-[22px]">{tr(c, "title", lang)}</h3>
              <p className="hidden text-sm font-semibold sm:block"><bdi lang={other}>{tr(c, "title", other)}</bdi></p>
              <p className="mt-2 hidden leading-relaxed sm:block">{tr(c, "short", lang)}</p>
            </div>
          </Link>
        </Tilt>
      </div>
    </li>
  );
}

/** Two side by side on phones, four on computers. */
export const CategoryGrid = ({ categories, lang, className = "" }: { categories: Category[]; lang: Lang; className?: string }) => (
  <ul className={`grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-6 sm:gap-y-8 lg:grid-cols-4 ${className}`}>{categories.map((c, i) => <CategoryCard key={c.id} c={c} lang={lang} index={i} />)}</ul>
);

export function ServiceCard({ s, c, lang, className = "" }: { s: Service; c: Category; lang: Lang; className?: string }) {
  return (
    <li className={className} data-color={c.color}>
      <Tilt className="h-full" max={6}>
        <Link href={`/${lang}/services/${c.slug}/${s.slug}`} className={`toy group flex h-full flex-col overflow-hidden rounded-card bg-(--tint) ${s.image_url ? "" : "p-1"}`}>
          {s.image_url && <div className="relative aspect-4/3 overflow-hidden"><Image src={s.image_url} alt="" fill sizes="(min-width:1024px) 380px, (min-width:640px) 45vw, 85vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /></div>}
          <div className="flex gap-3 p-5">
            {!s.image_url && <Star className="wiggle mt-1 size-6 shrink-0 text-(--c)" />}
            <div><h3 className="text-xl md:text-2xl">{tr(s, "title", lang)}</h3><p className="mt-1 text-soft">{tr(s, "desc", lang)}</p></div>
          </div>
        </Link>
      </Tilt>
    </li>
  );
}
