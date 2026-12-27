"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Booking } from "@/lib/types";
import { BookingDialog, BookingList } from "./BookingDialog";
import { must, useAdmin } from "./context";
import { Panel, Title } from "./ui";

export function Overview() {
  const { t, db, notify } = useAdmin();
  const [n, setN] = useState<number[] | null>(null), [rows, setRows] = useState<Booking[]>([]), [open, setOpen] = useState<Booking | null>(null);
  const load = useCallback(async () => {
    try {
      const count = () => db.from("bookings").select("id", { count: "exact", head: true });
      const week = new Date(Date.now() - 7 * 864e5).toISOString();
      const all = await Promise.all([count(), count().gte("created_at", week), count().eq("status", "pending"), count().eq("status", "confirmed")]);
      all.forEach(must);
      setN(all.map((r) => r.count ?? 0));
      setRows(must(await db.from("bookings").select("*").order("created_at", { ascending: false }).limit(8)) as Booking[]);
    } catch (e) { notify((e as Error).message, true); }
  }, [db, notify]);
  useEffect(() => { load(); }, [load]);
  const cards = [[t.stats.pending, 2, "bg-sun"], [t.stats.fresh, 1, "bg-sky"], [t.stats.confirmed, 3, "bg-leaf"], [t.stats.total, 0, "bg-white"]] as const;
  return (
    <>
      <Title>{t.nav.home}</Title>
      <dl className="grid grid-cols-2 gap-3 md:gap-5 xl:grid-cols-4">{cards.map(([label, i, bg]) => <div key={label} className={`flex flex-col-reverse justify-between rounded-3xl p-5 ${bg}`}><dt className="font-semibold">{label}</dt><dd className="font-display text-5xl font-extrabold tabular-nums">{n ? n[i] : "…"}</dd></div>)}</dl>
      <Panel className="mt-6"><div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-2xl">{t.stats.recent}</h2><Link href="/admin/bookings" className="py-2 font-bold underline underline-offset-4">{t.stats.all}</Link></div>{n ? <BookingList rows={rows} onOpen={setOpen} empty={t.bookings.none} /> : <p>{t.loading}</p>}</Panel>
      {open && <BookingDialog b={open} onClose={() => setOpen(null)} onChange={load} />}
    </>
  );
}
