"use client";
import { Download } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { tr, type Booking, type Service, type Status } from "@/lib/types";
import { BookingDialog, BookingList, STATUSES } from "./BookingDialog";
import { must, useAdmin } from "./context";
import { Btn, Panel, Title } from "./ui";

const PAGE = 50;
/** Quotes a value for CSV and stops spreadsheet apps from running it as a formula. */
const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };

export function Bookings() {
  const { t, lang, db, notify } = useAdmin(), k = t.bookings;
  const [f, setF] = useState({ q: "", status: "", service: "", from: "", to: "" });
  const [rows, setRows] = useState<Booking[] | null>(null), [total, setTotal] = useState(0), [limit, setLimit] = useState(PAGE);
  const [services, setServices] = useState<Service[]>([]), [open, setOpen] = useState<Booking | null>(null);
  const query = useCallback((from: number, to: number) => {
    let q = db.from("bookings").select("*", { count: "exact" }).order("created_at", { ascending: false }).order("id").range(from, to);
    if (f.status) q = q.eq("status", f.status as Status);
    if (f.service) q = q.eq("service_id", f.service);
    if (f.from) q = q.gte("event_date", f.from);
    if (f.to) q = q.lte("event_date", f.to);
    const s = f.q.replace(/[%,()"\\*:]/g, " ").trim();
    if (s) q = q.or(["full_name", "phone", "email", "reference"].map((c) => `${c}.ilike."%${c === "phone" ? s.replace(/\s/g, "") : s}%"`).join(","));
    return q;
  }, [db, f]);
  const load = useCallback(async () => {
    const r = await query(0, limit - 1);
    if (r.error) return notify(r.error.message, true);
    setRows(r.data as Booking[]); setTotal(r.count ?? 0);
  }, [query, limit, notify]);
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);
  useEffect(() => { db.from("services").select("*").order("sort").then(({ data }) => setServices((data ?? []) as Service[])); }, [db]);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setLimit(PAGE); };

  const download = async () => {
    try {
      const all: Booking[] = [];
      for (let i = 0; ; i += 500) { const part = must(await query(i, i + 499)) as Booking[]; all.push(...part); if (part.length < 500) break; }
      const head = [k.reference, k.received, t.bookings.changeStatus, k.customer, k.phone, k.email, k.service, k.date, k.place, k.people, k.method, k.notes, k.internal];
      const lines = all.map((b) => [b.reference, b.created_at, t.status[b.status], b.full_name, b.phone, b.email, tr(b, "service", lang), b.event_date, b.location, b.participants, k.methods[b.contact_method], b.notes, b.internal_notes]);
      const url = URL.createObjectURL(new Blob(["\ufeff" + [head, ...lines].map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
      Object.assign(document.createElement("a"), { href: url, download: "playvo-bookings.csv" }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { notify((e as Error).message, true); }
  };
  return (
    <>
      <Title action={<Btn onClick={download} disabled={!total}><Download size={18} />{k.export}</Btn>}>{t.nav.bookings}</Title>
      <Panel>
        <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1.3fr_1fr_1fr]">
          <label className="text-sm font-semibold md:col-span-2 xl:col-span-1">{k.search}<input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} className="field mt-1" /></label>
          <label className="text-sm font-semibold">{k.changeStatus}<select value={f.status} onChange={(e) => set({ status: e.target.value })} className="field mt-1"><option value="">{k.allStatuses}</option>{STATUSES.map((s) => <option key={s} value={s}>{t.status[s]}</option>)}</select></label>
          <label className="text-sm font-semibold">{k.service}<select value={f.service} onChange={(e) => set({ service: e.target.value })} className="field mt-1"><option value="">{k.allServices}</option>{services.map((s) => <option key={s.id} value={s.id}>{tr(s, "title", lang)}</option>)}</select></label>
          <label className="text-sm font-semibold">{k.from}<input type="date" value={f.from} onChange={(e) => set({ from: e.target.value })} className="field mt-1" /></label>
          <label className="text-sm font-semibold">{k.to}<input type="date" value={f.to} onChange={(e) => set({ to: e.target.value })} className="field mt-1" /></label>
        </div>
        {rows ? <BookingList rows={rows} onOpen={setOpen} empty={k.none} /> : <p>{t.loading}</p>}
        {rows && total > rows.length && <Btn className="mt-4 w-full" onClick={() => setLimit(limit + PAGE)}>{k.more} ({rows.length} / {total})</Btn>}
      </Panel>
      {open && <BookingDialog b={open} onClose={() => setOpen(null)} onChange={load} />}
    </>
  );
}
