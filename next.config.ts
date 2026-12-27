import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

/** Set by "npm run static": builds plain files for simple hosting (no dashboard, booking goes to WhatsApp). */
const isStatic = process.env.STATIC_SITE === "1";

const config: NextConfig = {
  ...(isStatic && { output: "export", trailingSlash: true }),
  poweredByHeader: false,
  agentRules: false,
  images: isStatic ? { loader: "custom", loaderFile: "./src/lib/static-images.ts" } : {
    formats: ["image/webp"],
    // Uploaded photos come from your own Supabase project and nowhere else.
    remotePatterns: supabase
      ? [{ protocol: supabase.protocol.replace(":", "") as "https" | "http", hostname: supabase.hostname, port: supabase.port, pathname: "/storage/v1/object/public/media/**" }]
      : [],
    dangerouslyAllowLocalIP: supabase?.hostname === "127.0.0.1",
  },
  ...(!isStatic && { async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  } }),
};
export default config;
