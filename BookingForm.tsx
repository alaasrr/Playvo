"use client";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Dict } from "@/i18n";
import { bookingSchema, todayInBeirut } from "@/lib/booking-schema";
import type { Lang } from "@/lib/types";
import { uuid } from "@/lib/uuid";
import { waLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./icons";

type Option = { id: string; slug: string; title: string; services: { id: string; slug: string; title: string }[] };

function Field({ name, label, error, hint, wide, children }: { name: string; label: string; error?: string; hint?: string; wide?: boolean; children: (a: { id: string; name: string; "aria-invalid"?: true; "aria-describedby"?: string; className: string }) => ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={name} className="mb-1.5 block font-display text-lg font-bold">{label}</label>
      {children({ id: name, name, className: "field", ...(error && { "aria-invalid": true as const }), ...((error || hint) && { "aria-describedby": `${name}-note` }) })}
      {(error || hint) && <p id={`${name}-note`} className={`mt-1 text-sm ${error ? "font-semibold text-bad" : "text-soft"}`}>{error ?? hint}</p>}
    </div>
  );
}

export function BookingForm({ lang, t: dict, options, whatsapp, active }: { lang: Lang; t: Dict; options: Option[]; whatsapp: string; active: boolean }) {
  const t = dict.booking, q = useSearchParams();
  const wantedService = options.flatMap((c) => c.services.map((s) => ({ ...s, cat: c.id }))).find((s) => s.slug === q.get("service"));
  const [category, setCategory] = useState(wantedService?.cat ?? options.find((c) => c.slug === q.get("category"))?.id ?? "");
  const [service, setService] = useState(wantedService?.id ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({}), [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false), [reference, setReference] = useState(""), [today, setToday] = useState("");
  const busy = useRef(false), id = useRef(""), top = useRef<HTMLDivElement>(null), form = useRef<HTMLFormElement>(null);
  useEffect(() => setToday(todayInBeirut()), []);
  useEffect(() => {
    if (!reference) return;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [reference]);
  const err = (k: string) => (errors[k] ? (t.errors[errors[k]] ?? t.errors.required) : undefined);
  const showErrors = (fields: Record<string, string>) => {
    setErrors(fields); setProblem("invalid");
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus());
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return; // second click while the first is still sending
    id.current ||= uuid();
    const values = { ...Object.fromEntries(new FormData(e.currentTarget)), submissionId: id.current, lang };
    const check = bookingSchema.safeParse(values);
    if (!check.success) {
      const f: Record<string, string> = {};
      for (const i of check.error.issues) f[String(i.path[0])] ??= i.message;
      return showErrors(f);
    }
    if (!active) {
      // Online booking is off: hand the filled form to WhatsApp, where the visitor presses send. Nothing is claimed as saved.
      const b = check.data, cat = options.find((c) => c.id === b.categoryId), srv = cat?.services.find((s) => s.id === b.serviceId);
      const lines = [[t.category, cat?.title], [t.service, srv?.title], [t.fullName, b.fullName], [t.phone, b.phone], [t.email, b.email], [t.date, b.eventDate], [t.location, b.location], [t.participants, b.participants], [t.method, t.methods[b.contactMethod]], [t.notes, b.notes]];
      setErrors({}); setProblem("");
      window.location.href = waLink(whatsapp, [t.waTitle, ...lines.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`)].join("\n"));
      return;
    }
    busy.current = true; setSending(true); setErrors({}); setProblem("");
    try {
      const res = await fetch("/api/booking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const body = (await res.json()) as { reference?: string; error?: string; fields?: Record<string, string> };
      if (res.ok && body.reference) { setReference(body.reference); id.current = ""; }
      else if (body.fields) showErrors(body.fields);
      else setProblem(body.error ?? "server");
    } catch { setProblem("server"); }
    busy.current = false; setSending(false);
  }

  if (reference)
    return (
      <div ref={top} tabIndex={-1} role="status" className="rounded-[44px] bg-leaf p-8 text-center outline-none md:p-14">
        <CircleCheck size={72} className="mx-auto" />
        <h2 className="mt-3 text-4xl md:text-5xl">{t.done}</h2>
        <p className="mt-6 font-semibold">{t.reference}</p>
        <p dir="ltr" className="font-display text-4xl font-extrabold tracking-wide select-all md:text-5xl">{reference}</p>
        <p className="mx-auto mt-5 max-w-md text-lg">{t.doneText}</p>
        <button type="button" onClick={() => { setReference(""); setService(""); }} className="btn btn-white mt-7">{t.another}</button>
      </div>
    );

  const services = options.find((c) => c.id === category)?.services ?? [];
  return (
    <form ref={form} onSubmit={submit} noValidate className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
      {!active && <p className="flex items-center gap-3 rounded-2xl bg-[#eef8df] p-4 font-semibold sm:col-span-2"><span className="shrink-0 text-forest"><WhatsAppIcon size={28} /></span>{t.preview}</p>}
      <Field name="categoryId" label={t.category} error={err("categoryId")}>{(a) => <select {...a} value={category} onChange={(e) => { setCategory(e.target.value); setService(""); }}><option value="">{t.choose}</option>{options.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>}</Field>
      <Field name="serviceId" label={t.service} error={err("serviceId")}>{(a) => <select {...a} value={service} disabled={!category} onChange={(e) => setService(e.target.value)}><option value="">{category ? t.choose : t.chooseCategory}</option>{services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>}</Field>
      <Field name="fullName" label={t.fullName} error={err("fullName")}>{(a) => <input {...a} autoComplete="name" maxLength={120} />}</Field>
      <Field name="phone" label={t.phone} hint={t.phoneHint} error={err("phone")}>{(a) => <input {...a} type="tel" dir="ltr" autoComplete="tel" defaultValue="+961 " />}</Field>
      <Field name="email" label={t.email} error={err("email")}>{(a) => <input {...a} type="email" dir="ltr" autoComplete="email" />}</Field>
      <Field name="eventDate" label={t.date} error={err("eventDate")}>{(a) => <input {...a} type="date" min={today} />}</Field>
      <Field name="location" label={t.location} error={err("location")}>{(a) => <input {...a} maxLength={300} />}</Field>
      <Field name="participants" label={t.participants} error={err("participants")}>{(a) => <input {...a} type="number" inputMode="numeric" min={1} />}</Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 font-display text-lg font-bold">{t.method}</legend>
        <div className="flex flex-wrap gap-3">
          {(["whatsapp", "phone", "email"] as const).map((m, i) => <label key={m} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-2 border-line px-5 font-semibold has-checked:border-ink has-checked:bg-mist"><input type="radio" name="contactMethod" value={m} defaultChecked={i === 0} className="size-5 accent-ink" />{t.methods[m]}</label>)}
        </div>
      </fieldset>
      <Field wide name="notes" label={`${t.notes} (${t.optional})`} error={err("notes")}>{(a) => <textarea {...a} rows={4} maxLength={2000} />}</Field>
      <div className="absolute -start-[9999px]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="sm:col-span-2">
        <div role="alert">{problem && <p className="mb-5 flex gap-3 rounded-2xl bg-[#fdecea] p-4 font-semibold text-bad"><TriangleAlert className="mt-0.5 shrink-0" />{t.errors[problem] ?? t.errors.server}</p>}</div>
        <div className="flex flex-wrap gap-x-4 gap-y-5">
          {active ? <button type="submit" disabled={sending} className="btn btn-sun px-10!">{sending ? t.sending : t.submit}</button> : <button type="submit" className="btn btn-wa px-10!"><WhatsAppIcon />{t.submitWa}</button>}
          {active && <a href={waLink(whatsapp, dict.whatsapp.general)} target="_blank" rel="noopener noreferrer" className="btn btn-wa"><WhatsAppIcon />{dict.cta.whatsapp}</a>}
        </div>
      </div>
    </form>
  );
}
