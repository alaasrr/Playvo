"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const COLORS = ["#3DAAE4", "#FFC906", "#F58220", "#7DC41B"];

/** A few drops of paint fly out from a tap. */
function splash(x: number, y: number, count = 9, reach = 60) {
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  box.style.cssText = `position:fixed;left:${x}px;top:${y}px;z-index:70;pointer-events:none`;
  for (let i = 0; i < count; i++) {
    const d = document.createElement("i"), a = (i / count) * Math.PI * 2 + Math.random(), r = reach * (0.6 + Math.random() * 0.6), s = 7 + Math.random() * 9;
    d.style.cssText = `position:absolute;width:${s}px;height:${s}px;margin:${-s / 2}px;border-radius:50%;background:radial-gradient(circle at 32% 28%,#fff 0 12%,${COLORS[i % 4]} 30%)`;
    d.animate([{ transform: "none" }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px)`, offset: 0.55 }, { transform: `translate(${Math.cos(a) * r * 1.1}px,${Math.sin(a) * r + 46}px) scale(0)` }], { duration: 620, easing: "cubic-bezier(.2,.8,.5,1)", fill: "forwards" });
    box.append(d);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 650);
}

/** Small surprises on every page: taps splash, floating balloons pop, and on phones each card says hello as it scrolls past. */
export function Play() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tap = (e: MouseEvent) => {
      const el = e.target as Element;
      if (!e.detail || el.closest("input,select,textarea,label,dialog,.hero")) return; // keyboard clicks and forms stay calm; the hero has its own
      if (!el.closest("a,button")) for (const b of document.querySelectorAll<SVGElement>(".balloon")) {
        const r = b.getBoundingClientRect();
        if (e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 10 && e.clientY < r.top + r.height * 0.65) {
          b.style.opacity = "0"; navigator.vibrate?.(18); splash(r.left + r.width / 2, r.top + r.height * 0.27, 16, 95);
          setTimeout(() => { b.style.opacity = ""; }, 5000); return;
        }
      }
      splash(e.clientX, e.clientY);
    };
    document.addEventListener("click", tap);
    return () => document.removeEventListener("click", tap);
  }, []);
  useEffect(() => {
    if (!matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle("live", e.isIntersecting)), { rootMargin: "-45% 0px -45% 0px" });
    document.querySelectorAll(".toy").forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [path]);
  return null;
}
