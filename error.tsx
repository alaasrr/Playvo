"use client";
import { useParams } from "next/navigation";
import { dict } from "@/i18n";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = dict(useParams().lang === "en" ? "en" : "ar");
  return <div className="wrap py-24 text-center"><h1 className="text-4xl">{t.error.title}</h1><button type="button" onClick={reset} className="btn btn-sun mt-8">{t.error.retry}</button></div>;
}
