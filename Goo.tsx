"use client";
import { useEffect, useRef, useState } from "react";
import { createStage } from "@/components/stage/engine";

/** Glossy paint dripping from the top of a section. It can be pulled with a finger. */
export function Goo({ color = "#3DAAE4", className = "" }: { color?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), [near, setNear] = useState(false), [life, setLife] = useState(0);
  // Waits until the section is close to the screen, so it never slows down the first view.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "300px" });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!near || !ref.current) return;
    const s = createStage(ref.current, { scene: false, color, onLost: () => setLife((n) => n + 1) });
    return () => s?.destroy();
  }, [near, color, life]);
  return (
    <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-64 md:h-80 ${className}`}>
      <canvas key={life} ref={ref} className="pointer-events-none size-full opacity-0 transition-opacity duration-500" />
      <div className="pull-zone absolute inset-x-0 top-0 h-28" />
    </div>
  );
}
