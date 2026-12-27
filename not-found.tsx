"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { dict } from "@/i18n";

export default function NotFound() {
  const lang = useParams().lang === "en" ? "en" : "ar", t = dict(lang);
  return <div className="wrap py-24 text-center"><h1 className="text-5xl">{t.notFound.title}</h1><p className="mt-4 text-xl">{t.notFound.text}</p><Link href={`/${lang}`} className="btn btn-sun mt-8">{t.cta.back}</Link></div>;
}
