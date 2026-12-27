"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { uuid } from "@/lib/uuid";

const MARK = "/storage/v1/object/public/media/";
const MAX_SIDE = 2000;

/** Shrinks a photo in the browser, uploads it to Supabase Storage and returns its public address. */
export async function uploadPhoto(db: SupabaseClient, file: File, unreadable: string): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(unreadable); });
  const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) });
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Safari may return PNG when it cannot make WebP, so the real type is read back from the result.
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.86));
  if (!blob) throw new Error(unreadable);
  const path = `${uuid()}.${blob.type === "image/webp" ? "webp" : "png"}`;
  const { error } = await db.storage.from("media").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return db.storage.from("media").getPublicUrl(path).data.publicUrl;
}

/** Deletes an uploaded file once nothing on the website uses it any more. */
export async function cleanUpPhoto(db: SupabaseClient, url: string | null) {
  if (!url?.includes(MARK)) return; // the original catalog photos are part of the project files
  const uses = await Promise.all([
    db.from("images").select("id").eq("url", url).limit(1), db.from("services").select("id").eq("image_url", url).limit(1),
    db.from("categories").select("id").eq("image_url", url).limit(1), db.from("site_content").select("key").eq("value_ar", url).limit(1),
  ]);
  if (uses.every((r) => !r.error && r.data?.length === 0)) await db.storage.from("media").remove([url.split(MARK)[1]]);
}
