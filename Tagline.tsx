import Image from "next/image";

/** The line from the business card, with its puzzle. It stays in English in both languages, like the logo. */
export const Tagline = ({ className = "" }: { className?: string }) => (
  <p lang="en" dir="ltr" className={`flex items-center justify-center gap-3 font-display font-bold text-[#d45f00] ${className}`}>
    Fun Activities For Kids & More
    <Image src="/brand/puzzle.svg" alt="" width={44} height={48} unoptimized className="puzzle h-[1.7em] w-auto" />
  </p>
);
