# Playvo website

Bilingual (Arabic / English) website with a 3D intro, online booking and an admin dashboard, for **Playvo – Fun Activities For Kids & More**.

**New here? Follow the step-by-step guide in Arabic: [docs/GUIDE-AR.md](docs/GUIDE-AR.md)**

## Run it

```
npm install
npm run dev
```

Open http://localhost:3000. The design and all pages work with no accounts. Booking and the dashboard turn on once Supabase is connected.

## Set up

1. Supabase > SQL Editor: run `supabase/migrations/0001_schema.sql`, then `0002_starting_content.sql`, once each.
2. Supabase > Authentication > Users: add your admin user, then run `supabase/make-admin.sql` with your email.
3. Copy `.env.example` to `.env.local` and fill it in. `SUPABASE_SECRET_KEY`, `RESEND_API_KEY` and `WHATSAPP_ACCESS_TOKEN` are secret and server-only.
4. Restart, then open `/admin`.

## Publish

**Fast and free, no server:** `npm run static -- https://your-address.pages.dev`, then drag the `site-ready` folder onto Cloudflare Pages. Booking requests go through WhatsApp and there is no dashboard.

**Full version:** Push to a private GitHub repository, import it in Vercel, paste the same environment variables, deploy, set `NEXT_PUBLIC_SITE_URL` to the live address and redeploy. Vercel's free Hobby plan is for non-commercial use, so a company site needs Pro. GitHub Pages cannot run this project.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Work on the site, with live refresh |
| `npm run build` then `npm run start` | Run it the way it runs online |
| `npm run static` | Make the ready-to-upload folder `site-ready` |
| `npm run typecheck` | Find code mistakes |

Architecture notes are in [CLAUDE.md](CLAUDE.md).
