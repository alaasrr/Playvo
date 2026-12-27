import localFont from "next/font/local";

const cairo = localFont({ src: "../fonts/Cairo.woff2", variable: "--font-cairo", weight: "200 1000", display: "swap" });
const baloo = localFont({ src: "../fonts/BalooBhaijaan2.woff2", variable: "--font-baloo", weight: "400 800", display: "swap" });
export const fontVars = `${cairo.variable} ${baloo.variable}`;
