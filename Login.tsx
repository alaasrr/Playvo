"use client";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useAdmin } from "./context";
import { switchAdminLang } from "./Shell";
import { Btn } from "./ui";

export function Login({ ready }: { ready: boolean }) {
  const { t, lang, db } = useAdmin(), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const { data, error } = await db.auth.signInWithPassword({ email: String(f.get("email")).trim(), password: String(f.get("password")) });
    if (error) setError(error.status === 400 ? t.login.wrong : error.message);
    else {
      const { data: row } = await db.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
      if (row) { location.href = "/admin"; return; }
      await db.auth.signOut(); setError(t.login.notAdmin);
    }
    setBusy(false);
  };
  return (
    <main className="grid min-h-dvh place-items-center bg-linear-to-b from-[#c9ecfd] to-white p-5">
      <div className="w-full max-w-md rounded-[36px] bg-white p-7 shadow-xl md:p-10">
        <Image src="/brand/logo.svg" alt="Playvo" width={180} height={65} priority unoptimized className="mx-auto h-16 w-auto" />
        <h1 className="mt-5 text-center text-3xl">{ready ? t.login.title : t.login.setupTitle}</h1>
        {ready ? (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block font-semibold">{t.login.email}<input name="email" type="email" dir="ltr" required autoComplete="username" className="field mt-1" /></label>
            <label className="block font-semibold">{t.login.password}<input name="password" type="password" dir="ltr" required autoComplete="current-password" className="field mt-1" /></label>
            <p role="alert" className="font-semibold text-bad">{error}</p>
            <button disabled={busy} className="btn btn-sun w-full">{t.login.submit}</button>
          </form>
        ) : <p className="mt-4 text-center text-lg">{t.login.setup}</p>}
        <Btn className="mt-6 w-full border-0" onClick={() => switchAdminLang(lang === "ar" ? "en" : "ar")}>{t.language}</Btn>
      </div>
    </main>
  );
}
