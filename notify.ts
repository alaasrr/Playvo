import "server-only";
import type { Booking } from "@/lib/types";

/** "sent" | "not_configured" | "failed: reason". Saved on the booking and shown in the dashboard. */
type Result = string;
const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sendEmail(b: Booking): Promise<Result> {
  const key = process.env.RESEND_API_KEY, to = process.env.BOOKING_EMAIL_TO;
  if (!key || !to) return "not_configured";
  const rows: [string, unknown][] = [
    ["رقم الحجز / Reference", b.reference], ["الاسم / Name", b.full_name], ["الهاتف / Phone", b.phone], ["البريد / Email", b.email],
    ["الفئة / Category", `${b.category_ar} / ${b.category_en}`], ["الخدمة / Service", `${b.service_ar} / ${b.service_en}`],
    ["التاريخ / Date", b.event_date], ["المكان / Location", b.location], ["عدد المشاركين / Participants", b.participants],
    ["طريقة التواصل / Contact by", b.contact_method], ["ملاحظات / Notes", b.notes || "-"],
  ];
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#14305c"><h2>حجز جديد على موقع Playvo</h2><table style="width:100%;border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="padding:10px;border-bottom:1px solid #dbe7f1;color:#4a5f7d">${esc(k)}</td><td style="padding:10px;border-bottom:1px solid #dbe7f1;font-weight:bold" dir="auto">${esc(v)}</td></tr>`)
    .join("")}</table></div>`;
  try {
    const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `booking-${b.id}` },
      body: JSON.stringify({
        from: process.env.BOOKING_EMAIL_FROM || "Playvo <onboarding@resend.dev>", to: [to], reply_to: b.email,
        subject: `حجز جديد ${b.reference}: ${b.service_ar}`, html, text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
      }),
      signal: AbortSignal.timeout(10000),
    });
    return res.ok ? "sent" : `failed: ${(await res.text()).slice(0, 200)}`;
  } catch (e) { return `failed: ${(e as Error).message}`; }
}

/** Template with 6 variables. The exact template text to submit to Meta is in docs/GUIDE-AR.md. */
export async function sendWhatsApp(b: Booking): Promise<Result> {
  const { WHATSAPP_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: from, WHATSAPP_NOTIFY_TO: to } = process.env;
  if (!token || !from || !to) return "not_configured";
  // WhatsApp rejects variables that contain new lines or long runs of spaces.
  const param = (v: unknown) => ({ type: "text", text: String(v).replace(/\s+/g, " ").slice(0, 300) || "-" });
  try {
    const base = process.env.WHATSAPP_API_URL || "https://graph.facebook.com";
    const res = await fetch(`${base}/${process.env.WHATSAPP_API_VERSION || "v27.0"}/${from}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to, type: "template",
        template: {
          name: process.env.WHATSAPP_TEMPLATE_NAME || "new_booking", language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "ar" },
          components: [{ type: "body", parameters: [b.reference, b.full_name, b.phone, b.service_ar, b.event_date, `${b.location} (${b.participants})`].map(param) }],
        },
      }),
      signal: AbortSignal.timeout(10000),
    });
    return res.ok ? "sent" : `failed: ${(await res.text()).slice(0, 200)}`;
  } catch (e) { return `failed: ${(e as Error).message}`; }
}
