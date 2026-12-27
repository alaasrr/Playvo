import { z } from "zod";

/** Error codes are translated in src/i18n (booking.errors). Used by both the form and the server. */
export const cleanPhone = (v: string) =>
  v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s\-().]/g, "").replace(/^00/, "+");

export const todayInBeirut = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Beirut" }).format(new Date());

const line = (min: number, max: number) => z.string().transform((v) => v.replace(/[\u0000-\u001f\u007f]/g, " ").trim()).pipe(z.string().min(min, "required").max(max, "too_long"));

export const bookingSchema = z.object({
  submissionId: z.uuid(),
  fullName: line(2, 120),
  phone: z.string().transform(cleanPhone).pipe(z.string().regex(/^\+[1-9]\d{6,14}$/, "phone")),
  email: z.string().trim().max(200, "email").pipe(z.email("email")),
  categoryId: z.string().min(1, "choose"),
  serviceId: z.string().min(1, "choose"),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date").refine((d) => !Number.isNaN(Date.parse(d)) && d >= todayInBeirut() && d < "2100", "date"),
  location: line(2, 300),
  participants: z.coerce.number("participants").int("participants").min(1, "participants").max(100000, "participants"),
  contactMethod: z.enum(["whatsapp", "phone", "email"], "choose"),
  notes: z.string().trim().max(2000, "too_long").default(""),
  lang: z.enum(["ar", "en"]),
  website: z.string().max(0).optional(), // hidden trap field for bots
});
export type BookingInput = z.output<typeof bookingSchema>;
