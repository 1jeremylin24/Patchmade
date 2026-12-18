# Patchmade: instructions for Claude

Patchmade is a mass email sender for companies (CSV upload, contact lists, templates, campaigns).
It is a **class project**: keep code simple and readable, and add comments where something isn't obvious.

## Current state (as of 2026-12-12)

- **Live:** https://patchmade.app (Cloudflare Worker `patchmade`, custom domain set in `wrangler.jsonc`).
- **Supabase:** project ref `cngsdusqfqhszfyaprln` (`https://cngsdusqfqhszfyaprln.supabase.co`).
  Migration `supabase/migrations/0001_init.sql` **has already been run**. The `health` table exists with one `ok` row.
- **The demo is open on the live site** and uses the live Supabase project.
- **`NEXT_PUBLIC_DEMO_OPEN=true` in `.env.local` at build time opens the demo.** Deploying from a computer without it closes the demo.
- **There is no separate test project** (the user's free Supabase projects are used up).
- **Migrations 0001 to 0007 have been run on the live project. Never edit them**; add a new file instead.
- **`0008_signups.sql` (the sign-up page) has not been run on the live project yet.** The code is safe without it: the "Sign-up page" link on Contacts only appears once the database has the functions, and a sign-up address says it doesn't work. Paste the file into the Supabase SQL Editor to switch the feature on. A sign-up never becomes a contact by itself; someone on the team approves it (Patchmade can't email an address to check it).
- **Sending is simulated** by `private.process_campaigns()` in SQL. There is no email provider and no key for one. Keep it that way until Part B of the plan.
- **The plan** is `research/plan/Patchmade build plan.md`, and the user's own to-do list is `research/plan/Your manual steps.md`. Both are private and exist only on the user's computer.

## If the user says "set this up" on a new computer

Do these in order and report what happened:

1. Check `node -v` (needs 20+) and `pnpm -v`. If pnpm is missing, ask before running `npm install -g pnpm`.
2. `pnpm install`
3. **`.env.local` is not in git. Create it.** Copy `.env.example` to `.env.local`, then ask the user for the **publishable key**.
   They find it in the Supabase dashboard → **Connect** (top of the project page) → **App Frameworks → Next.js**, or **Project Settings → API Keys**.
   The URL is already known (above). Supabase labels the key `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, but **this code reads `NEXT_PUBLIC_SUPABASE_ANON_KEY`**. Put the value under that name.
   **Never** use or store the `sb_secret_...` / `service_role` key. If the user pastes one, don't write it anywhere, and tell them to rotate it.
4. Verify Supabase directly:
   `curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/health?select=message&limit=1" -H "apikey: $KEY"` should return `[{"message":"ok"}]`.
5. Start `pnpm dev` in the background, `curl localhost:3000/status`, confirm it contains `Connected`, then stop the dev server.
6. Cloudflare (only if they want to deploy from this machine): run `pnpm exec wrangler whoami`. If not logged in, run `pnpm exec wrangler login`. It opens their browser for one click.

## Commands

| Command | Notes |
| --- | --- |
| `pnpm dev` | Local dev at :3000 |
| `E2E_PORT=3101 pnpm test:e2e` | The browser tests use port 3100 unless E2E_PORT is set. Set it when something else (for example a practice target) already uses 3100 |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm test:e2e` / `pnpm test:worker` | Run all five before saying work is done. The last one is needed because some bugs only appear on Cloudflare's runtime |
| `pnpm preview` | Builds the Worker and runs it locally in workerd (:8787) |
| `pnpm run deploy` | Deploys to Cloudflare / patchmade.app. **Must include `run`**: plain `pnpm deploy` is pnpm's own built-in command and does something else |

## Rules from the user

- **Ask before adding any dependency** beyond the existing stack (Next.js 16, React 19, TypeScript strict, Tailwind 4, @supabase/supabase-js, @supabase/ssr, @opennextjs/cloudflare, wrangler, ESLint, Vitest, Playwright, @axe-core/playwright, @electric-sql/pglite, zod, papaparse).
- **Do not commit or push until the user says so.** Remote: `origin` → github.com/1jeremylin24/patchmade, branch `main`.
- **Never hardcode or commit Supabase keys.** Keys come only from env vars. `.env*` is git-ignored, except `.env.example`.
- Deploying to production (`pnpm run deploy`) is outward-facing. Confirm with the user first unless they asked for it.

## Gotchas we already hit

- **`nodeLinker: hoisted` in `pnpm-workspace.yaml` must stay.** Without it the Cloudflare build fails on Windows (`EPERM ... symlink`).
- **The privacy, terms and accessibility pages describe what the code does.** Change them, and their date, before adding analytics, real sending, sign-up, a new outside service or anything that stores more.
- **The home page must stay truthful.** Only describe a feature as working once it works on the live site.
- **Private notes live in `research/`**, which is git-ignored because this repo is public. The build plan is in `research/plan/`.
- **To test `www` forwarding locally**, run `pnpm preview --host www.patchmade.app`. A `Host` header sent to the preview server is replaced.
- **`NEXT_PUBLIC_*` env vars are baked in at build time.** They must exist where the build runs (`.env.local` locally, or *build* variables in Cloudflare Workers Builds). Cloudflare runtime variables alone won't work.
- **`proxy.ts` (Next 16's name for middleware) is experimental on OpenNext.** We tested login refresh on workerd on 2026-12-11 with adapter 1.20.20 and it worked. Retest after upgrading Next.js or the adapter.
- **pnpm refuses packages published in the last day.** Pick an older version; don't add an exception.
- **Never read files from disk in `app/` or `lib/`** (`readFileSync`). Cloudflare renders even static pages on request and has no such files. It works in Node and gives a 500 on the live site.
- **The bot check needs three matching settings:** the site key in `.env.local`, its secret in Supabase > Attack Protection, and the provider there set to Turnstile. With hCaptcha selected, every visitor gets `captcha_failed` (`invalid-input-response`). The widget doesn't allow `localhost`, so guest sign-in can only be tried on the live site.
- **Don't add `export const runtime = "edge"`.** OpenNext doesn't support it. Pages run on the Node.js runtime inside the Worker (`nodejs_compat`).
- `/status` must stay `export const dynamic = "force-dynamic"`, or it gets prerendered at build time and stops testing the live connection.
- **TypeScript is pinned to 5.x.** eslint-config-next 16.5 and typescript-eslint don't support TS 6.1+/7. Don't upgrade it.
- `pnpm-workspace.yaml` `allowBuilds` lets esbuild/workerd/sharp run install scripts (pnpm blocks them by default).
- **New migrations:** add `supabase/migrations/000N_name.sql`, make them safe to re-run (`if not exists`, `drop policy if exists`), enable RLS on every table, and have the user paste them into the Supabase SQL Editor (the Supabase CLI isn't installed).
- After deleting a route file, a stale `.next/types` can make `tsc` fail. `rm -rf .next` fixes it.

## How the app keeps data safe

- **Every table has `org_id` and Row Level Security.** People can only read. All changes go through SQL functions that check `private.can_edit(org)`. New public tables and functions must be covered by `tests/unit/database.test.ts`, which fails if one is missed.
- **Supabase returns at most 1,000 rows per request** and drops the rest silently. Fetch in batches (see `allContacts`).
- **Call `requireWorkspace()` in every dashboard page and action**, not only the layout.
- **Demo workspaces only accept `example.com`, `.org` and `.net` addresses.** A database trigger enforces it. Never loosen it.
- **`suppressions` is the do-not-email list.** It is keyed by address, so it survives deleting and re-importing someone. Nothing may remove a row.
- **Email HTML is built only in `lib/email.ts`**, which escapes everything. Don't add raw HTML blocks.

## Code layout

- `app/home/`: the three things visitors can play with on the home page. They use the app's real checks and send nothing.
- `app/`: App Router pages. Each route section has `loading.tsx` / `error.tsx` for loading and error states.
- `components/`: small shared UI. `confirm-button` is for anything that can't be undone.
- `lib/`: logic with no UI. Server actions return `Result` (`lib/result.ts`) with a message written for the user.
- `lib/supabase/`: `env.ts` (reads env vars, returns null if missing), `server.ts` (server client using cookies), `client.ts` (browser client).
- **Read `DESIGN.md` before changing how anything looks**, and `PRODUCT.md` for who it's for. Tokens are in `app/globals.css` (`@theme`). Everything must work on phones and with a keyboard.
