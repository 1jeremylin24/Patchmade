import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  async redirects() {
    // No dashboard overview yet: /dashboard opens on Contacts.
    return [{ source: "/dashboard", destination: "/dashboard/contacts", permanent: false }];
  },
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (from wrangler.jsonc) while developing locally.
initOpenNextCloudflareForDev();
