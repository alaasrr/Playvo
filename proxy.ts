import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabase, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Runs before each page: keeps the admin logged in, and sends visitors to /ar or /en. */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    let res = NextResponse.next({ request: req });
    if (hasSupabase) {
      const db = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll: (list) => {
            list.forEach(({ name, value }) => req.cookies.set(name, value));
            res = NextResponse.next({ request: req });
            list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
          },
        },
      });
      await db.auth.getUser();
    }
    return res;
  }

  if (/^\/(ar|en)(\/|$)/.test(pathname)) return NextResponse.next();
  const url = req.nextUrl.clone();
  const lang = req.cookies.get("lang")?.value === "en" ? "en" : "ar";
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

// Skips API routes, Next.js files and anything with a file extension.
export const config = { matcher: ["/((?!api/|_next/|.*\\.[^/]+$).*)"] };
