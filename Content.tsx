"use client";
import { useCallback, useEffect, useState } from "react";
import { cleanUpPhoto } from "@/lib/images";
import type { ContentRow } from "@/lib/types";
import { must, useAdmin } from "./context";
import { PhotoField } from "./Photos";
import { Btn, Input, Pair, Panel, Title } from "./ui";

const GROUPS = {
  home: ["hero_title", "hero_text", "services_title", "services_text"],
  about: ["about_title", "about_text", "about_image", "experience_years", "experience_text", "vision", "mission", "values", "safety"],
  contact: ["phone", "whatsapp", "email", "instagram", "facebook"],
  seo: ["seo_title", "seo_description"],
} as const;
/** These have one value used by both languages. */
const SINGLE = new Set(["about_image", "experience_years", "phone", "whatsapp", "email", "instagram", "facebook"]);
const LONG = new Set(["about_text", "experience_text", "vision", "mission", "values", "seo_description"]);

export function Content() {
  const { t, db, run, notify } = useAdmin(), k = t.content;
  const [v, setV] = useState<Record<string, ContentRow> | null>(null), [old, setOld] = useState<Record<string, ContentRow>>({}), [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    try { const map = Object.fromEntries((must(await db.from("site_content").select("key,value_ar,value_en")) as ContentRow[]).map((r) => [r.key, r])); setV(map); setOld(map); }
    catch (e) { notify((e as Error).message, true); }
  }, [db, notify]);
  useEffect(() => { load(); }, [load]);
  if (!v) return <p>{t.loading}</p>;
  const row = (key: string) => v[key] ?? { key, value_ar: "", value_en: "" };
  const set = (key: string, p: Partial<ContentRow>) => setV({ ...v, [key]: { ...row(key), ...p } });
  const save = async (g: string, keys: readonly string[]) => {
    setBusy(g);
    const rows = keys.map(row).map((r) => (r.key === "whatsapp" ? { ...r, value_ar: r.value_ar.replace(/\D/g, ""), value_en: r.value_ar.replace(/\D/g, "") } : r));
    await run(async () => {
      must(await db.from("site_content").upsert(rows.map((r) => ({ ...r, updated_at: new Date().toISOString() }))));
      const was = old.about_image?.value_ar;
      setV((x) => ({ ...x, ...Object.fromEntries(rows.map((r) => [r.key, r])) })); setOld((x) => ({ ...x, ...Object.fromEntries(rows.map((r) => [r.key, r])) }));
      if (g === "about" && was && was !== row("about_image").value_ar) await cleanUpPhoto(db, was);
    });
    setBusy("");
  };
  return (
    <>
      <Title>{t.nav.content}</Title>
      <div className="space-y-5">
        {Object.entries(GROUPS).map(([g, keys]) => (
          <Panel key={g}>
            <h2 className="mb-4 text-2xl">{k.groups[g as keyof typeof GROUPS]}</h2>
            <div className="space-y-4">
              {keys.map((key) => {
                const r = row(key), both = (x: string) => set(key, { value_ar: x, value_en: x });
                if (key === "about_image") return <PhotoField key={key} label={k.labels[key]} url={r.value_ar || null} onChange={both} />;
                if (SINGLE.has(key)) return <Input key={key} dir="ltr" label={k.labels[key]} hint={key === "whatsapp" ? k.waHint : undefined} value={r.value_ar} onChange={(e) => both(e.target.value)} />;
                return <Pair key={key} area={LONG.has(key)} label={k.labels[key]} ar={r.value_ar} en={r.value_en} onAr={(x) => set(key, { value_ar: x })} onEn={(x) => set(key, { value_en: x })} />;
              })}
            </div>
            <Btn kind="main" className="mt-5" disabled={busy === g} onClick={() => save(g, keys)}>{busy === g ? t.saving : t.save}</Btn>
          </Panel>
        ))}
      </div>
    </>
  );
}
