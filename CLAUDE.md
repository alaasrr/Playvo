# Playvo website: notes for Claude Code

The owner is a beginner and writes in Lebanese Arabic or English. Explain in simple words, give exact commands, and never ask for secret keys in chat.

## Stack
Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, a small hand-written WebGL scene (no 3D library), Motion (Framer Motion), Supabase (Postgres, Auth, Storage), Zod, Resend and WhatsApp Cloud API over plain `fetch`. Hosted on Vercel. Read `node_modules/next/dist/docs` before using a Next.js API you are unsure of.

## Where things are
| Path | What |
|---|---|
| `src/app/[lang]/` | Public pages. `lang` is `ar` (default, RTL) or `en` |
| `src/app/admin/` | Dashboard. `(panel)/layout.tsx` blocks anyone who is not an admin |
| `src/app/api/booking/route.ts` | The only way a booking is saved |
| `src/app/api/health/route.ts` | Daily Vercel cron ping (`vercel.json`) |
| `src/proxy.ts` | Language redirect and admin session refresh |
| `src/components/site`, `admin`, `stage` | Public UI, dashboard UI, 3D scene |
| `scripts/static.mjs` | `npm run static`: files for Cloudflare Pages, no server, booking by WhatsApp |
| `scripts/letters/` | Real logo outlines and the script that turns them into `public/brand/letters.bin`. Do not redraw the logo |
| `src/i18n/` | `ar.ts`, `en.ts` (public labels), `admin.ts` (dashboard labels) |
| `src/lib/server/` | Server-only: content loading, notifications, page metadata |
| `src/lib/supabase/` | `browser.ts` (dashboard), `server.ts` (public, session, secret clients, `getAdmin`) |
| `src/lib/booking-schema.ts` | Validation shared by the form and the server |
| `src/content/seed.json` | Catalog content shown when Supabase is not configured |
| `supabase/migrations/` | Database. Add a new numbered file for every change; never edit one that was already run |

## Rules that keep it working
- **Content lives in the database**, in `_ar` and `_en` columns. Read it with `tr(row, "title", lang)` or `text(site, key, lang)`. Fixed labels go in `src/i18n`. Every new label needs both languages; TypeScript fails otherwise.
- **Pages are cached** (`revalidate = 300`). Dashboard saves go through `run()` in `components/admin/context.tsx`, which calls `refreshSite()` so changes show at once. New dashboard writes must use `run()` and `must()`.
- **If Supabase is configured but fails, `getSite()` throws on purpose**, so Vercel keeps the last good page. Do not fall back to the seed there.
- **Security is in the database (RLS).** Visitors can read visible content only. Nobody can insert a booking directly: the server calls `create_booking()` with the secret key. Admins may update only `status` and `internal_notes`.
- `SUPABASE_SECRET_KEY` is used only by `supabaseSecret()`. Files with secrets import `server-only`. Never prefix a secret with `NEXT_PUBLIC_`.
- **Never show a booking as saved unless the database returned a reference.** Same for notifications: statuses are `sent`, `not_configured` or `failed: reason`.
- Photos are resized in the browser and uploaded to the `media` bucket. `cleanUpPhoto()` deletes a file only when nothing uses it.
- **RTL:** use logical classes (`ms-`, `pe-`, `start-`, `text-start`), and `dir="ltr"` for phones, emails and references.
- **3D:** `components/stage/engine.ts` runs intro and hero as ONE scene in one canvas. Never split them or add a 3D library: loading twice made phones freeze. Shaders compile in the background, pixels drop on slow phones, drawing stops off screen. Visitors are mostly on phones, so test touch first. Reduced-motion visitors get no intro and a still picture.
- **Without Supabase** the booking form opens WhatsApp with the details filled in. It must never say the booking was saved.
- **Business-card look:** `Hero.tsx` shows the whole card scene; `Goo.tsx` shows only the dripping paint along the top of a section. Paint can be pulled, balloons popped, letters tapped. `Play.tsx` adds tap splashes on every page. `Balloons.tsx` floats behind every page. The intro and `Tagline.tsx` are always English, by the owner's choice.
- **Category cards** sit two per row on phones (`CategoryGrid`). There is no "featured" section, by the owner's choice: visitors found it confusing.
- **Brand:** the business card adds cream `#FFF9F1`, paint blue `#3DAAE4` and amber `#F4AE2A`. Logo colours: yellow `#FFC906`, blue `#1BACEC`, green `#7DC41B`, orange `#FF8405`, white, with navy `#14305C` for text. Fonts: Baloo Bhaijaan 2 (headings), Cairo (text). Do not add services that are not in the catalog unless the owner asks.

## Environment variables
Listed and explained in `.env.example`. `RESEND_API_URL` and `WHATSAPP_API_URL` are optional and only for pointing at a fake server in tests.

## Before finishing a change
`npm run typecheck` and `npm run build`, then check the page in Arabic and English at phone and desktop width.
