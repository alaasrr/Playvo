export const WhatsAppIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.8-.9-2-1-.3-.1-.5-.1-.7.2l-.9 1.1c-.2.2-.3.2-.6.1-1.800-.9-3-1.600-4.200-3.600-.3-.5.3-.5.9-1.600.1-.2 0-.4 0-.5l-.9-2.200c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.500s1.100 2.900 1.200 3.100c.2.2 2.100 3.200 5.100 4.500 1.900.8 2.600.9 3.600.7.6-.1 1.800-.7 2-1.400.3-.7.3-1.300.2-1.400 0-.2-.3-.3-.6-.4zM12 2a10 10 0 0 0-8.600 15L2 22l5.200-1.400A10 10 0 1 0 12 2zm0 18.300c-1.500 0-2.900-.4-4.200-1.200l-.3-.2-3.100.8.8-3-.2-.3A8.300 8.300 0 1 1 12 20.300z" /></svg>
);
/** The star from the Playvo logo. */
export const Star = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="currentColor" aria-hidden="true"><path d="M52 5c4-1 6 2 7 5l8 24 25 1c6 0 8 6 3 9L75 60l7 24c2 6-3 9-8 6L53 76 32 91c-5 3-10 0-8-6l7-25L10 45c-5-4-3-9 3-10l25-1 9-25c1-3 3-4 5-4z" /></svg>
);
/** Rolling hills from the round Playvo logo, used where one section meets the next. */
export const Hills = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 1440 170" preserveAspectRatio="none" className={`block w-full ${className}`} aria-hidden="true">
    <path fill="#a9dcf8" d="M0 60C190 10 420 40 640 110L720 170H0Z" />
    <path fill="#ffe489" d="M200 170C560 130 860 100 1080 40c150-40 270-40 360-20v150Z" />
    <path fill="#7dc41b" d="M0 140c240-40 460 0 700 8 260 8 440-90 740-58v80H0Z" />
  </svg>
);
