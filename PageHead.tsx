import type { ReactNode } from "react";
import type { Color } from "@/lib/types";
import { Goo } from "./Goo";

/** Paint colour that stands out on each background. */
export const PAINT: Record<Color, string> = { blue: "#FFC21A", green: "#3DAAE4", orange: "#3DAAE4", yellow: "#3DAAE4" };

export const PageHead = ({ title, text, color = "blue", children }: { title: string; text?: string; color?: Color; children?: ReactNode }) => (
  <div data-color={color} className="relative overflow-clip bg-(--tint) pb-12 pt-36 md:pb-20 md:pt-52"><Goo color="#3DAAE4" /><div className="wrap relative">
    <h1 className="max-w-4xl text-[clamp(2.2rem,5.5vw,4rem)]">{title}</h1>
    {text && <p className="mt-4 max-w-3xl text-lg md:text-xl">{text}</p>}
    {children}
  </div></div>
);
