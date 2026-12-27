"use client";
import { ArrowLeft, ArrowRight, Star, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { cleanUpPhoto, uploadPhoto } from "@/lib/images";
import type { SiteImage } from "@/lib/types";
import { must, useAdmin } from "./context";
import { Btn, Input } from "./ui";

const TYPES = "image/jpeg,image/png,image/webp,image/avif,image/heic";

export function PickButton({ label, multiple, busy, onFiles, main }: { label: string; multiple?: boolean; busy?: boolean; main?: boolean; onFiles: (f: File[]) => void }) {
  const { t } = useAdmin();
  return <label className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 font-semibold has-focus-visible:outline-3 ${main ? "bg-ink text-white" : "border-2 border-line bg-white hover:bg-mist"} ${busy ? "pointer-events-none opacity-50" : ""}`}><Upload size={18} />{busy ? t.photos.uploading : label}<input type="file" accept={TYPES} multiple={multiple} className="sr-only" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) onFiles(f); }} /></label>;
}

/** One photo that belongs to a form (category photo, About photo). Saved together with the form. */
export function PhotoField({ label, url, onChange }: { label: string; url: string | null; onChange: (url: string) => void }) {
  const { t, db, notify } = useAdmin(), [busy, setBusy] = useState(false);
  const pick = async ([f]: File[]) => { setBusy(true); try { onChange(await uploadPhoto(db, f, t.photos.bad)); } catch (e) { notify((e as Error).message, true); } setBusy(false); };
  return <div><p className="mb-1 text-sm font-semibold">{label}</p><div className="flex flex-wrap items-center gap-4">{url && <Image src={url} alt="" width={200} height={150} className="h-32 w-44 rounded-2xl bg-mist object-cover" />}<div><PickButton label={url ? t.photos.replace : t.photos.choose} busy={busy} onFiles={pick} /><p className="mt-1 text-sm text-soft">{t.photos.hint}</p></div></div></div>;
}

/** Photos of one service (serviceId) or of the public gallery (no serviceId). Each change saves at once. */
export function PhotoGrid({ serviceId, main, onMain }: { serviceId?: string; main?: string | null; onMain?: (url: string | null) => void }) {
  const { t, lang, db, run } = useAdmin();
  const [rows, setRows] = useState<SiteImage[] | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const q = db.from("images").select("*").order("sort").order("created_at");
    const { data } = await (serviceId ? q.eq("service_id", serviceId) : q.eq("in_gallery", true));
    setRows((data ?? []) as SiteImage[]);
  }, [db, serviceId]);
  useEffect(() => { load(); }, [load]);
  const act = async (job: () => Promise<void>) => { setBusy(true); await run(job); await load(); setBusy(false); };
  const setMain = async (url: string | null) => { must(await db.from("services").update({ image_url: url }).eq("id", serviceId!).select("id").single()); onMain?.(url); };

  const add = (files: File[]) => act(async () => {
    let sort = Math.max(-1, ...(rows ?? []).map((r) => r.sort)), first = !main;
    for (const f of files) {
      const url = await uploadPhoto(db, f, t.photos.bad);
      must(await db.from("images").insert({ url, sort: ++sort, service_id: serviceId ?? null, in_gallery: !serviceId }));
      if (serviceId && first) { await setMain(url); first = false; }
    }
  });
  const replace = (r: SiteImage, f: File) => act(async () => {
    const url = await uploadPhoto(db, f, t.photos.bad);
    must(await db.from("images").update({ url }).eq("id", r.id).select("id").single());
    if (serviceId && main === r.url) await setMain(url);
    await cleanUpPhoto(db, r.url);
  });
  const remove = (r: SiteImage) => confirm(t.photos.confirmDelete) && act(async () => {
    must(await db.from("images").delete().eq("id", r.id));
    if (serviceId && main === r.url) await setMain(rows!.find((x) => x.id !== r.id)?.url ?? null);
    await cleanUpPhoto(db, r.url);
  });
  const move = (i: number, d: number) => act(async () => {
    const list = [...rows!]; [list[i], list[i + d]] = [list[i + d], list[i]]; setRows(list);
    (await Promise.all(list.map((r, sort) => db.from("images").update({ sort }).eq("id", r.id)))).forEach(must);
  });
  const Prev = lang === "ar" ? ArrowRight : ArrowLeft, Next = lang === "ar" ? ArrowLeft : ArrowRight;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3"><PickButton main multiple label={t.photos.add} busy={busy} onFiles={add} /><p className="text-sm text-soft">{t.photos.hint}</p></div>
      {!rows ? <p>{t.loading}</p> : !rows.length ? <p className="text-soft">{t.photos.none}</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r, i) => (
            <li key={r.id} className="rounded-2xl border-2 border-line bg-white p-3">
              <div className="relative"><Image src={r.url} alt={r.alt_ar} width={400} height={300} className="aspect-4/3 w-full rounded-xl bg-mist object-contain" />{serviceId && main === r.url && <span className="absolute start-2 top-2 rounded-full bg-sun px-3 py-0.5 text-sm font-bold">{t.photos.main}</span>}</div>
              <div className="my-2 flex flex-wrap items-center gap-1">
                <Btn className="border-0 px-2.5!" aria-label={t.up} disabled={busy || i === 0} onClick={() => move(i, -1)}><Prev size={18} /></Btn>
                <Btn className="border-0 px-2.5!" aria-label={t.down} disabled={busy || i === rows.length - 1} onClick={() => move(i, 1)}><Next size={18} /></Btn>
                {serviceId && main !== r.url && <Btn className="border-0 px-2.5!" disabled={busy} onClick={() => act(() => setMain(r.url))}><Star size={18} />{t.photos.makeMain}</Btn>}
                <Btn kind="bad" className="ms-auto px-2.5!" aria-label={t.remove} disabled={busy} onClick={() => remove(r)}><Trash2 size={18} /></Btn>
              </div>
              <PickButton label={t.photos.replace} busy={busy} onFiles={([f]) => replace(r, f)} />
              <AltText key={r.url} r={r} save={(v) => act(async () => { must(await db.from("images").update(v).eq("id", r.id).select("id").single()); })} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AltText({ r, save }: { r: SiteImage; save: (v: { alt_ar: string; alt_en: string }) => void }) {
  const { t } = useAdmin(), [ar, setAr] = useState(r.alt_ar), [en, setEn] = useState(r.alt_en);
  const changed = ar !== r.alt_ar || en !== r.alt_en;
  return <div className="mt-2 space-y-2"><Input dir="rtl" label={`${t.photos.alt} (${t.arabic})`} value={ar} onChange={(e) => setAr(e.target.value)} /><Input dir="ltr" label={`${t.photos.alt} (${t.english})`} value={en} onChange={(e) => setEn(e.target.value)} />{changed && <Btn kind="main" onClick={() => save({ alt_ar: ar, alt_en: en })}>{t.save}</Btn>}</div>;
}
