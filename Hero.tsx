"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createStage, type Stage } from "@/components/stage/engine";
import { Tagline } from "./Tagline";

const showSite = () => {
  document.documentElement.classList.add("no-intro");
  try { sessionStorage.setItem("introSeen", "1"); } catch { /* private mode */ }
};

/**
 * Intro and homepage hero in one scene. During the intro (html without the "no-intro" class) only the scene and the
 * English tagline show; afterwards the logo glides up and the page's words, menu and balloons come in. Nothing reloads.
 */
export function Hero({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null), slot = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null);
  const [words, setWords] = useState(false), [ready, setReady] = useState(false), [life, setLife] = useState(0);
  useEffect(() => {
    if (!canvas.current) return;
    const intro = !document.documentElement.classList.contains("no-intro");
    if (intro) window.scrollTo(0, 0);
    const slowNet = window.setTimeout(() => { if (!stage.current) return; stage.current.skip(); }, 9000);
    stage.current = createStage(canvas.current, {
      scene: true, color: "#3DAAE4", slot: slot.current, bar: 72, intro,
      onWords: () => setWords(true), onIntroEnd: () => { clearTimeout(slowNet); showSite(); },
      onLetters: () => { clearTimeout(slowNet); setReady(true); }, onLost: () => { setReady(false); setLife((n) => n + 1); },
    });
    if (!stage.current) showSite(); // this device cannot draw 3D: go straight to the site with the flat logo
    return () => { clearTimeout(slowNet); stage.current?.destroy(); stage.current = null; };
  }, [life]);
  return (
    <section className="hero relative -mt-18 flex min-h-svh flex-col items-center justify-center overflow-clip bg-cream pb-32 pt-42 md:pb-40 md:pt-46">
      <canvas key={life} ref={canvas} aria-hidden="true" className="absolute inset-0 size-full opacity-0 transition-opacity duration-300 [touch-action:pan-y]" />
      <div className="pull-zone absolute inset-x-0 top-18 h-32" />

      <div className="intro-only pointer-events-none absolute inset-x-4 top-[calc(58svh)] md:top-[calc(66svh)]"><Tagline className={`text-[clamp(1.25rem,5.4vw,2.9rem)] transition duration-500 [transition-timing-function:cubic-bezier(.3,1.7,.5,1)] ${words ? "" : "translate-y-8 scale-75 opacity-0"}`} /></div>
      <button type="button" lang="en" onClick={() => (stage.current ? stage.current.skip() : showSite())} className="intro-only absolute left-1/2 top-[calc(100svh-4.75rem)] min-h-12 -translate-x-1/2 rounded-full bg-cream px-6 font-display font-bold">Skip intro</button>

      <div ref={slot} role="img" aria-label={label} className="pointer-events-none h-[25svh] min-h-36 w-[90%] max-w-4xl md:h-[34svh]">
        <Image src="/brand/logo.svg" alt="" width={900} height={326} priority unoptimized className={`site-only h-full w-full object-contain ${ready ? "opacity-0!" : ""}`} />
      </div>
      <div className="site-only wrap pointer-events-none relative mt-2 text-center [&_a]:pointer-events-auto">{children}</div>
      <p className="site-only pointer-events-none absolute inset-x-24 bottom-5 text-center font-display text-[15px] font-bold leading-tight md:bottom-9 md:text-lg">{hint}</p>
    </section>
  );
}
