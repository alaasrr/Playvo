"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { refreshSite } from "@/app/admin/actions";
import { adminDict, type AdminDict } from "@/i18n/admin";
import { hasSupabase } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { Lang } from "@/lib/types";

type Ctx = {
  lang: Lang; t: AdminDict; db: SupabaseClient;
  /** Runs a change, shows the result, and refreshes the public site. Returns true when it worked. */
  run: (job: () => Promise<void>, publicChange?: boolean) => Promise<boolean>;
  notify: (text: string, bad?: boolean) => void;
};
const C = createContext<Ctx>(null!);
export const useAdmin = () => useContext(C);
/** Supabase returns errors instead of throwing them; this turns them into real errors. */
export const must = <T,>({ data, error }: { data: T; error: { message: string } | null }) => { if (error) throw new Error(error.message); return data; };

export function AdminProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string; bad?: boolean; id: number } | null>(null);
  // A popover sits above open dialogs, so messages are never hidden behind a form.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = box.current; if (!el) return; if (el.matches(":popover-open")) el.hidePopover(); if (toast) el.showPopover(); }, [toast]);
  const value = useMemo<Ctx>(() => {
    const t = adminDict(lang);
    const notify = (text: string, bad?: boolean) => { const id = Date.now(); setToast({ text, bad, id }); setTimeout(() => setToast((x) => (x?.id === id ? null : x)), bad ? 8000 : 3500); };
    return {
      lang, t, notify, db: hasSupabase ? supabaseBrowser() : (null as unknown as SupabaseClient),
      run: async (job, publicChange = true) => {
        try { await job(); if (publicChange) await refreshSite(); notify(t.saved.split(".")[0] + "." + (publicChange ? t.saved.split(".")[1] + "." : "")); return true; }
        catch (e) { notify(`${t.failed}: ${(e as Error).message}`, true); return false; }
      },
    };
  }, [lang]);
  return (
    <C value={value}>
      {children}
      <div ref={box} popover="manual" role="status" className={`fixed inset-x-0 top-auto bottom-20 mx-auto w-fit max-w-[92vw] rounded-2xl px-5 py-3 font-semibold text-white shadow-xl lg:bottom-6 ${toast?.bad ? "bg-bad" : "bg-ink"}`}>{toast?.text}</div>
    </C>
  );
}
