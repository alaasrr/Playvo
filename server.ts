import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Reads public content as an anonymous visitor. */
export const supabasePublic = () => createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

/** Acts as the logged-in admin (session from cookies). */
export async function supabaseSession() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); }
        catch { /* pages cannot set cookies; src/proxy.ts refreshes the session */ }
      },
    },
  });
}

/** Full access. Only for saving bookings from the server. Never import this in a client component. */
export function supabaseSecret() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false } });
}

/** Returns the admin user, or null when nobody is logged in or the user is not an admin. */
export async function getAdmin() {
  const db = await supabaseSession();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: row } = await db.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return row ? data.user : null;
}
