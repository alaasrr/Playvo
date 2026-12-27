"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import type { Status } from "@/lib/types";
import { useAdmin } from "./context";

const look = { main: "bg-ink text-white hover:bg-[#1f4378]", plain: "bg-white border-2 border-line hover:bg-mist", bad: "text-bad hover:bg-[#fdecea]" };
export const Btn = ({ kind = "plain", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof look }) => <button type="button" {...p} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold disabled:opacity-50 ${look[kind]} ${className}`} />;
export const Title = ({ children, action }: { children: ReactNode; action?: ReactNode }) => <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl md:text-4xl">{children}</h1>{action}</div>;
export const Panel = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`rounded-3xl bg-white p-4 md:p-6 ${className}`}>{children}</div>;
export function Input({ label, hint, area, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; area?: boolean }) {
  return <label className="block"><span className="mb-1 block text-sm font-semibold">{label}</span>{area ? <textarea rows={4} className="field" dir={p.dir} value={p.value} onChange={p.onChange as never} /> : <input {...p} className="field" />}{hint && <span className="text-sm text-soft">{hint}</span>}</label>;
}
/** Arabic and English versions of one text, side by side. */
export function Pair({ label, ar, en, onAr, onEn, area }: { label: string; ar: string; en: string; onAr: (v: string) => void; onEn: (v: string) => void; area?: boolean }) {
  const { t } = useAdmin();
  return <div className="grid gap-3 md:grid-cols-2"><Input area={area} dir="rtl" label={`${label} (${t.arabic})`} value={ar} onChange={(e) => onAr(e.target.value)} /><Input area={area} dir="ltr" label={`${label} (${t.english})`} value={en} onChange={(e) => onEn(e.target.value)} /></div>;
}
export const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 accent-ink" />{label}</label>;
const tone: Record<Status, string> = { pending: "bg-[#fff0c2]", confirmed: "bg-[#dff3c6]", rejected: "bg-[#fbdcd9]", completed: "bg-[#d6effc]" };
export const Badge = ({ status }: { status: Status }) => <span className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-sm font-bold ${tone[status]}`}>{useAdmin().t.status[status]}</span>;
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), { t } = useAdmin();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} className="m-auto max-h-[92dvh] w-[min(860px,calc(100vw-1.5rem))] rounded-3xl p-0 text-ink backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-3"><h2 className="text-2xl">{title}</h2><button type="button" aria-label={t.close} onClick={() => ref.current?.close()} className="grid size-11 place-items-center rounded-full hover:bg-mist"><X /></button></div>
      <div className="space-y-5 p-5">{children}</div>
    </dialog>
  );
}
