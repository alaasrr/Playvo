export const waLink = (number: string, message: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
/** Turns the local number shown on the site into a dialable link, using the WhatsApp number's country code. */
export const telLink = (phone: string, whatsapp: string) => {
  const p = phone.replace(/\D/g, ""), w = whatsapp.replace(/\D/g, "");
  return `tel:+${w.endsWith(p.replace(/^0/, "")) ? w : p}`;
};
