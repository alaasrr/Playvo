"use client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/i18n";
import type { Lang, SiteImage } from "@/lib/types";

export function Gallery({ images, lang, t }: { images: SiteImage[]; lang: Lang; t: Dict["gallery"] & { close: string } }) {
  const [at, setAt] = useState<number | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const alt = (i: SiteImage) => (lang === "ar" ? i.alt_ar : i.alt_en);
  const go = (d: number) => setAt((v) => (v === null ? v : (v + d + images.length) % images.length));
  useEffect(() => { if (at !== null && !ref.current?.open) ref.current?.showModal(); }, [at]);
  if (!images.length) return <p className="text-soft">{t.empty}</p>;
  const rtl = lang === "ar";
  return (
    <>
      <ul className="columns-2 gap-3 md:columns-3 md:gap-5 lg:columns-4">
        {images.map((img, n) => (
          <li key={img.id} className="rise mb-3 break-inside-avoid md:mb-5">
            <button type="button" onClick={() => setAt(n)} aria-label={`${t.open}: ${alt(img)}`} className="block w-full overflow-hidden rounded-3xl bg-mist">
              <Image src={img.url} alt={alt(img)} width={600} height={600} sizes="(min-width:1024px) 280px, (min-width:768px) 33vw, 48vw" className="h-auto w-full transition-transform duration-500 hover:scale-105" />
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={ref} onClose={() => setAt(null)} onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(rtl ? -1 : 1); if (e.key === "ArrowLeft") go(rtl ? 1 : -1); }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-ink/95 p-4 text-white backdrop:bg-ink/60">
        {at !== null && (
          <div className="flex h-full flex-col gap-3">
            <button type="button" autoFocus onClick={() => ref.current?.close()} aria-label={t.close} className="ms-auto grid size-12 place-items-center rounded-full bg-white/15 focus-visible:outline-white"><X /></button>
            <div className="relative min-h-0 flex-1"><Image src={images[at].url} alt={alt(images[at])} fill sizes="100vw" className="object-contain" /></div>
            <div className="flex items-center justify-center gap-4 pb-2">
              <button type="button" onClick={() => go(-1)} aria-label={t.prev} className="grid size-12 place-items-center rounded-full bg-white/15 focus-visible:outline-white">{rtl ? <ChevronRight /> : <ChevronLeft />}</button>
              <p className="min-w-0 text-center font-semibold" aria-live="polite">{alt(images[at])}</p>
              <button type="button" onClick={() => go(1)} aria-label={t.next} className="grid size-12 place-items-center rounded-full bg-white/15 focus-visible:outline-white">{rtl ? <ChevronLeft /> : <ChevronRight />}</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
