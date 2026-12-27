import { waLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./icons";

export const WhatsAppFloat = ({ number, message, label }: { number: string; message: string; label: string }) => (
  <a href={waLink(number, message)} target="_blank" rel="noopener noreferrer" aria-label={label}
    className="wa-float fixed bottom-5 end-5 z-30 grid size-15 place-items-center rounded-full bg-forest text-white shadow-[0_10px_24px_rgb(20_48_92/.3)]"><WhatsAppIcon size={32} /></a>
);
