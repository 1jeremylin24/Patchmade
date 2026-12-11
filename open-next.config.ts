// OpenNext adapter config: turns the Next.js build into a Cloudflare Worker.
// Defaults are fine for now (no incremental cache / R2 needed yet).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
