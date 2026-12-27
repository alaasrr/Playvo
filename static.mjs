// npm run static  ->  makes the folder "site-ready", which can be dragged onto Cloudflare Pages.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd(), tmp = join(root, ".static-build"), out = join(root, "site-ready");
const url = process.argv[2]?.replace(/\/$/, "") ?? "";
if (url && !/^https:\/\/[^/]+$/.test(url)) { console.error("Write the address like this: npm run static -- https://playvo.pages.dev"); process.exit(1); }
rmSync(tmp, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true });
for (const f of ["src", "public", "package.json", "tsconfig.json", "next.config.ts", "postcss.config.mjs"]) cpSync(join(root, f), join(tmp, f), { recursive: true });
symlinkSync(join(root, "node_modules"), join(tmp, "node_modules"), "junction");
// Parts that need a server are left out of the static version.
for (const f of ["src/app/admin", "src/components/admin", "src/i18n/admin.ts", "src/lib/images.ts", "src/app/api", "src/proxy.ts", "src/app/[lang]/[...rest]", ...(url ? [] : ["src/app/sitemap.ts", "src/app/robots.ts"])]) rmSync(join(tmp, f), { recursive: true, force: true });
for (const f of url ? ["src/app/sitemap.ts", "src/app/robots.ts"] : []) { const p = join(tmp, f); writeFileSync(p, readFileSync(p, "utf8").replace(/export const revalidate = \d+;/, "") + '\nexport const dynamic = "force-static";\n'); }
const env = { ...process.env, STATIC_SITE: "1", NEXT_PUBLIC_SITE_URL: url || "https://playvo.invalid", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "", SUPABASE_SECRET_KEY: "" };
const r = spawnSync(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "build", "--webpack"], { cwd: tmp, stdio: "inherit", env });
if (r.status) process.exit(r.status);
renameSync(join(tmp, "out"), out); rmSync(tmp, { recursive: true, force: true });

const files = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : [p]; });
// Without a real address yet, remove the links that would point search engines to a wrong one.
if (!url) for (const f of files(out).filter((f) => /\.(html|txt)$/.test(f))) writeFileSync(f, readFileSync(f, "utf8").replace(/<link rel="(canonical|alternate)"[^>]*>/g, "").replace(/<meta property="og:(url|image)"[^>]*>|<meta name="twitter:image"[^>]*>/g, "").replaceAll("https://playvo.invalid", ""));
const go = (code) => `<!DOCTYPE html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Playvo | Fun Activities For Kids &amp; More</title>${url ? `<meta property="og:title" content="Playvo | Fun Activities For Kids &amp; More"><meta property="og:image" content="${url}/brand/og.jpg"><link rel="canonical" href="${url}/ar/">` : ""}<meta http-equiv="refresh" content="1;url=/ar/"><script>${code}</script><style>body{background:#fff9f1}</style></head><body><a href="/ar/">Playvo</a></body></html>`;
writeFileSync(join(out, "index.html"), go('location.replace(/(^|; )lang=en/.test(document.cookie)?"/en/":"/ar/")'));
writeFileSync(join(out, "404.html"), go('location.replace(/^\\/en/.test(location.pathname)?"/en/":"/ar/")'));
writeFileSync(join(out, "_headers"), "/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n/images/*\n  Cache-Control: public, max-age=604800\n/brand/*\n  Cache-Control: public, max-age=604800\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n");
const all = files(out);
console.log(`\nReady: ${out}\n${all.length} files, ${(all.reduce((s, f) => s + statSync(f).size, 0) / 1e6).toFixed(1)} MB${all.length > 1000 ? "  WARNING: Cloudflare's drag and drop accepts 1,000 files" : ""}`);
if (!existsSync(join(out, "ar/index.html"))) { console.error("Something is missing: ar/index.html"); process.exit(1); }
