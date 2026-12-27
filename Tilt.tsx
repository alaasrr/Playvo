"use client";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { PointerEvent, ReactNode } from "react";

/** Leans towards the mouse in 3D. Touch screens and reduced-motion visitors get a still card. */
export function Tilt({ children, className = "", max = 9 }: { children: ReactNode; className?: string; max?: number }) {
  const still = useReducedMotion();
  const x = useSpring(0, { stiffness: 180, damping: 18 }), y = useSpring(0, { stiffness: 180, damping: 18 });
  const rotateY = useTransform(x, [-0.5, 0.5], [-max, max]), rotateX = useTransform(y, [-0.5, 0.5], [max, -max]);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5); y.set((e.clientY - r.top) / r.height - 0.5);
  };
  return (
    <motion.div onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }} style={{ rotateX, rotateY, transformPerspective: 900, transformStyle: "preserve-3d" }} className={className}>
      {children}
    </motion.div>
  );
}
