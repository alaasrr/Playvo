/** Used only by the static version: phones get the small copy of each catalog photo (public/images/s). */
export default function staticImage({ src, width }: { src: string; width: number; quality?: number }) {
  return width <= 828 && src.startsWith("/images/") ? src.replace("/images/", "/images/s/") : src;
}
