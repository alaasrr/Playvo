"use client";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { cleanUpPhoto } from "@/lib/images";
import { tr, type Category, type Color, type Service, type SiteImage } from "@/lib/types";
import { uuid } from "@/lib/uuid";
import { must, useAdmin } from "./context";
import { PhotoField, PhotoGrid } from "./Photos";
import { Btn, Check, Dialog, Pair, Panel, Title } from "./ui";

const COLORS: Color[] = ["yellow", "blue", "green", "orange"];
/** Page address made from the English name, e.g. "Face painting" becomes face-painting-4f2a. */
const slugify = (s: string) => `${s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "item"}-${uuid().slice(0, 4)}`;
type Draft<T> = Omit<T, "id" | "slug"> & { id?: string; slug?: string };

export function Services() {
  const { t, lang, db, run, notify } = useAdmin(), k = t.services;
  const [cats, setCats] = useState<Category[] | null>(null), [services, setServices] = useState<Service[]>([]);
  const [cat, setCat] = useState<Draft<Category> | null>(null), [srv, setSrv] = useState<Draft<Service> | null>(null);
  const load = useCallback(async () => {
    try {
      const [c, s] = await Promise.all([db.from("categories").select("*").order("sort"), db.from("services").select("*").order("sort")]);
      setCats(must(c) as Category[]); setServices(must(s) as Service[]);
    } catch (e) { notify((e as Error).message, true); }
  }, [db, notify]);
  useEffect(() => { load(); }, [load]);
  const move = <T extends { id: string }>(table: string, list: T[], i: number, d: number) => run(async () => {
    const l = [...list]; [l[i], l[i + d]] = [l[i + d], l[i]];
    (await Promise.all(l.map((r, sort) => db.from(table).update({ sort }).eq("id", r.id)))).forEach(must); await load();
  });
  const arrows = <T extends { id: string }>(table: string, list: T[], i: number) => (
    <><Btn className="border-0 px-2.5!" aria-label={t.up} disabled={i === 0} onClick={() => move(table, list, i, -1)}><ArrowUp size={18} /></Btn><Btn className="border-0 px-2.5!" aria-label={t.down} disabled={i === list.length - 1} onClick={() => move(table, list, i, 1)}><ArrowDown size={18} /></Btn></>
  );
  if (!cats) return <p>{t.loading}</p>;
  return (
    <>
      <Title action={<Btn kind="main" onClick={() => setCat({ color: "blue", image_url: null, title_ar: "", title_en: "", short_ar: "", short_en: "", intro_ar: "", intro_en: "", sort: cats.length, visible: true })}><Plus size={18} />{k.addCategory}</Btn>}>{t.nav.services}</Title>
      <div className="space-y-5">
        {cats.map((c, i) => {
          const list = services.filter((s) => s.category_id === c.id);
          return (
            <Panel key={c.id}>
              <div data-color={c.color} className="flex flex-wrap items-center gap-2 rounded-2xl bg-(--tint) p-3">
                {c.image_url && <Image src={c.image_url} alt="" width={96} height={72} className="h-14 w-18 rounded-xl object-cover" />}
                <h2 className="min-w-40 flex-1 text-xl">{tr(c, "title", lang)}{!c.visible && <Hidden />}</h2>
                {arrows("categories", cats, i)}<Btn onClick={() => setCat(c)}>{t.edit}</Btn>
              </div>
              <ul className="divide-y divide-line">
                {list.map((s, j) => <li key={s.id} className="flex flex-wrap items-center gap-2 py-2.5 ps-2">{s.image_url ? <Image src={s.image_url} alt="" width={64} height={48} className="h-11 w-14 rounded-lg object-cover" /> : <span className="h-11 w-14 rounded-lg bg-mist" />}<span className="min-w-32 flex-1 font-semibold">{tr(s, "title", lang)}{!s.visible && <Hidden />}</span>{arrows("services", list, j)}<Btn onClick={() => setSrv(s)}>{t.edit}</Btn></li>)}
                {!list.length && <li className="py-3 text-soft">{k.empty}</li>}
              </ul>
              <Btn onClick={() => setSrv({ category_id: c.id, image_url: null, title_ar: "", title_en: "", desc_ar: "", desc_en: "", sort: list.length, visible: true })}><Plus size={18} />{k.addService}</Btn>
            </Panel>
          );
        })}
      </div>
      {cat && <CategoryForm start={cat} services={services} onClose={() => setCat(null)} onDone={load} />}
      {srv && <ServiceForm start={srv} cats={cats} onClose={() => setSrv(null)} onDone={load} />}
    </>
  );
}
const Hidden = () => <span className="ms-2 rounded-full bg-line px-2.5 py-0.5 font-body text-sm">{useAdmin().t.services.hidden}</span>;

function CategoryForm({ start, services, onClose, onDone }: { start: Draft<Category>; services: Service[]; onClose: () => void; onDone: () => Promise<void> }) {
  const { t, db, run, notify } = useAdmin(), k = t.services, [v, setV] = useState(start), [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof v>) => setV({ ...v, ...p });
  const save = async () => {
    if (!v.title_ar.trim() || !v.title_en.trim()) return notify(t.required, true);
    setBusy(true);
    const ok = await run(async () => {
      if (v.id) { const { id, ...rest } = v; must(await db.from("categories").update(rest).eq("id", id).select("id").single()); if (start.image_url !== v.image_url) await cleanUpPhoto(db, start.image_url); }
      else must(await db.from("categories").insert({ ...v, slug: slugify(v.title_en) }));
      await onDone();
    });
    setBusy(false); if (ok) onClose();
  };
  const remove = async () => {
    if (!confirm(k.deleteCategory)) return;
    if (await run(async () => {
      const mine = services.filter((s) => s.category_id === v.id);
      const photos = mine.length ? (must(await db.from("images").select("url").in("service_id", mine.map((s) => s.id))) as SiteImage[]) : [];
      must(await db.from("categories").delete().eq("id", v.id!));
      for (const u of new Set([v.image_url, ...mine.map((s) => s.image_url), ...photos.map((p) => p.url)])) await cleanUpPhoto(db, u);
      await onDone();
    })) onClose();
  };
  return (
    <Dialog title={v.id ? t.edit : k.addCategory} onClose={onClose}>
      <Pair label={k.name} ar={v.title_ar} en={v.title_en} onAr={(x) => set({ title_ar: x })} onEn={(x) => set({ title_en: x })} />
      <Pair label={k.short} ar={v.short_ar} en={v.short_en} onAr={(x) => set({ short_ar: x })} onEn={(x) => set({ short_en: x })} />
      <Pair area label={k.intro} ar={v.intro_ar} en={v.intro_en} onAr={(x) => set({ intro_ar: x })} onEn={(x) => set({ intro_en: x })} />
      <PhotoField label={k.image} url={v.image_url} onChange={(image_url) => set({ image_url })} />
      <fieldset><legend className="mb-1 text-sm font-semibold">{k.color}</legend><div className="flex flex-wrap gap-2">{COLORS.map((c) => <label key={c} data-color={c} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-3 border-transparent bg-(--c) px-4 font-bold has-checked:border-ink"><input type="radio" name="color" checked={v.color === c} onChange={() => set({ color: c })} className="accent-ink" />{k.colors[c]}</label>)}</div></fieldset>
      <Check label={k.visible} checked={v.visible} onChange={(visible) => set({ visible })} />
      <div className="flex gap-3"><Btn kind="main" onClick={save} disabled={busy}>{busy ? t.saving : t.save}</Btn>{v.id && <Btn kind="bad" className="ms-auto" onClick={remove}><Trash2 size={18} />{t.remove}</Btn>}</div>
    </Dialog>
  );
}

function ServiceForm({ start, cats, onClose, onDone }: { start: Draft<Service>; cats: Category[]; onClose: () => void; onDone: () => Promise<void> }) {
  const { t, lang, db, run, notify } = useAdmin(), k = t.services, [v, setV] = useState(start), [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof v>) => setV((x) => ({ ...x, ...p }));
  const save = async () => {
    if (!v.title_ar.trim() || !v.title_en.trim()) return notify(t.required, true);
    setBusy(true);
    const isNew = !v.id;
    const ok = await run(async () => {
      if (v.id) { const { id, image_url: _photo, ...rest } = v; must(await db.from("services").update(rest).eq("id", id).select("id").single()); }
      else setV(must(await db.from("services").insert({ ...v, slug: slugify(v.title_en) }).select("*").single()) as Service);
      await onDone();
    });
    setBusy(false); if (ok && !isNew) onClose(); // a new service stays open so photos can be added
  };
  const remove = async () => {
    if (!confirm(k.deleteService)) return;
    if (await run(async () => {
      const photos = must(await db.from("images").select("url").eq("service_id", v.id!)) as SiteImage[];
      must(await db.from("services").delete().eq("id", v.id!));
      for (const u of new Set([v.image_url, ...photos.map((p) => p.url)])) await cleanUpPhoto(db, u);
      await onDone();
    })) onClose();
  };
  return (
    <Dialog title={v.id ? tr(v as Service, "title", lang) : k.addService} onClose={onClose}>
      <Pair label={k.name} ar={v.title_ar} en={v.title_en} onAr={(x) => set({ title_ar: x })} onEn={(x) => set({ title_en: x })} />
      <Pair area label={k.description} ar={v.desc_ar} en={v.desc_en} onAr={(x) => set({ desc_ar: x })} onEn={(x) => set({ desc_en: x })} />
      <label className="block text-sm font-semibold">{k.category}<select className="field mt-1" value={v.category_id} onChange={(e) => set({ category_id: e.target.value })}>{cats.map((c) => <option key={c.id} value={c.id}>{tr(c, "title", lang)}</option>)}</select></label>
      <Check label={k.visible} checked={v.visible} onChange={(visible) => set({ visible })} />
      <div className="flex gap-3"><Btn kind="main" onClick={save} disabled={busy}>{busy ? t.saving : t.save}</Btn>{v.id && <Btn kind="bad" className="ms-auto" onClick={remove}><Trash2 size={18} />{t.remove}</Btn>}</div>
      <hr className="border-line" />
      <h3 className="text-xl">{k.photos}</h3>
      {v.id ? <PhotoGrid serviceId={v.id} main={v.image_url} onMain={(image_url) => { set({ image_url }); onDone(); }} /> : <p className="text-soft">{k.photosAfter}</p>}
    </Dialog>
  );
}
