import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const isDev = process.env.NODE_ENV === "development";

// Content Security Policy: the list of places this site may load things from.
// 'unsafe-inline' is needed because Next.js puts small inline scripts in its static pages.
// 'unsafe-eval' and ws: are only for the dev server's live reload.
const csp = [
  "default-src 'self'",
  // challenges.cloudflare.com is Turnstile, the bot check on the demo page.
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Email templates can show images from any secure website.
  "img-src 'self' data: https:",
  `connect-src 'self' https://*.supabase.co${isDev ? " ws:" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// Covers pages. Static files are served by Cloudflare directly; their headers are in public/_headers.
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Without this, Next.js can pick a parent folder as the root if a lockfile is lying around there,
  // and then bundle the wrong files. pnpm always runs scripts from this folder.
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      // One official address: www.patchmade.app forwards to patchmade.app.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.patchmade.app" }],
        destination: "https://patchmade.app/:path*",
        permanent: true,
      },
      // No dashboard overview yet: /dashboard opens on Contacts.
      { source: "/dashboard", destination: "/dashboard/contacts", permanent: false },
    ];
  },
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (from wrangler.jsonc) while developing locally.
initOpenNextCloudflareForDev();
