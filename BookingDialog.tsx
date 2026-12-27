"use client";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { tr, type Booking, type Status } from "@/lib/types";
import { waLink } from "@/lib/whatsapp";
import { must, useAdmin } from "./context";
import { Badge, Btn, Dialog, Input } from "./ui";

export const STATUSES: Status[] = ["pending", "confirmed", "rejected", "completed"];

export function BookingDialog({ b, onClose, onChange }: { b: Booking; onClose: () => void; onChange: () => void }) {
  const { t, lang, db, run } = useAdmin(), k = t.bookings;
  const [status, setStatus] = useState(b.status), [notes, setNotes] = useState(b.internal_notes), [busy, setBusy] = useState(false);
  const alert = (s: string) => (s.startsWith("failed") ? `${k.alerts.failed} (${s.slice(8)})` : (k.alerts[s] ?? s));
  const rows: [string, string, boolean?][] = [
    [k.customer, b.full_name], [k.phone, b.phone, true], [k.email, b.email, true], [k.service, `${tr(b, "service", lang)} (${tr(b, "category", lang)})`], [k.date, b.event_date, true], [k.place, b.location],
    [k.people, String(b.participants)], [k.method, k.methods[b.contact_method]], [k.notes, b.notes || "-"], [k.received, new Date(b.created_at).toLocaleString(lang === "ar" ? "ar-LB" : "en-GB")], [k.emailAlert, alert(b.email_status)], [k.waAlert, alert(b.whatsapp_status)],
  ];
  const save = async () => {
    setBusy(true);
    if (await run(async () => { must(await db.from("bookings").update({ status, internal_notes: notes }).eq("id", b.id).select("id").single()); }, false)) { onChange(); onClose(); }
    setBusy(false);
  };
  const remove = async () => {
    if (confirm(k.confirmDelete) && (await run(async () => { must(await db.from("bookings").delete().eq("id", b.id)); }, false))) { onChange(); onClose(); }
  };
  return (
    <Dialog title={b.reference} onClose={onClose}>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{rows.map(([l, v, ltr]) => <div key={l}><dt className="text-sm text-soft">{l}</dt><dd className="whitespace-pre-wrap font-semibold wrap-anywhere">{ltr ? <bdi dir="ltr">{v}</bdi> : v}</dd></div>)}</dl>
      <fieldset><legend className="mb-2 font-bold">{k.changeStatus}</legend><div className="flex flex-wrap gap-2">{STATUSES.map((s) => <label key={s} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-line px-4 font-semibold has-checked:border-ink has-checked:bg-mist"><input type="radio" name="status" checked={status === s} onChange={() => setStatus(s)} className="accent-ink" />{t.status[s]}</label>)}</div></fieldset>
      <Input area label={k.internal} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="flex flex-wrap gap-3">
        <Btn kind="main" onClick={save} disabled={busy}>{busy ? t.saving : t.save}</Btn>
        <a href={waLink(b.phone, k.greeting.replace("{name}", b.full_name).replace("{ref}", b.reference))} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-forest px-4 font-semibold text-white">{k.contact}</a>
        <Btn kind="bad" onClick={remove} className="ms-auto"><Trash2 size={18} />{t.remove}</Btn>
      </div>
    </Dialog>
  );
}

export function BookingList({ rows, onOpen, empty }: { rows: Booking[]; onOpen: (b: Booking) => void; empty: string }) {
  const { lang } = useAdmin();
  if (!rows.length) return <p className="py-8 text-center text-soft">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {rows.map((b) => (
        <li key={b.id}><button type="button" onClick={() => onOpen(b)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-xl px-2 py-3.5 text-start hover:bg-mist md:grid-cols-[1.2fr_1.5fr_auto_auto]">
          <span className="min-w-0"><span className="block truncate font-bold"><bdi>{b.full_name}</bdi></span><bdi dir="ltr" className="text-sm text-soft">{b.reference}</bdi></span>
          <span className="order-3 col-span-2 truncate md:order-none md:col-span-1">{tr(b, "service", lang)}</span>
          <bdi dir="ltr" className="order-4 text-sm tabular-nums md:order-none">{b.event_date}</bdi>
          <Badge status={b.status} />
        </button></li>
      ))}
    </ul>
  );
}
