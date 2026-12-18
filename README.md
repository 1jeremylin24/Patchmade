# Patchmade

A mass email sender for companies: upload a CSV, manage contact lists, write templates, send campaigns.
It is a class project. The demo works with invented contacts, and **it cannot send email**: sending is simulated.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Supabase · Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare) · pnpm

## Pages

| Route | What it is |
| --- | --- |
| `/` | What Patchmade does, with an example email you can fix using the app's own checks |
| `/demo` | Opens a guest workspace with invented contacts. No email address needed. Deleted after 24 hours |
| `/login` | For presenter accounts made by hand in Supabase. There is no public sign-up |
| `/dashboard` | What to do next, worked out from what is in the workspace |
| `/dashboard/contacts` | Search, import from CSV, export, stop emailing someone for good |
| `/dashboard/templates` | Block editor with preview and checks |
| `/dashboard/campaigns` | Check, send (simulated), undo, stop, report |
| `/unsubscribe/[token]` | Public unsubscribe page. Mail apps use `POST /api/unsubscribe/[token]` |
| `/privacy`, `/terms`, `/accessibility` | Written to match what the code does. Update them before changing what is collected |
| `/status` | Reads one row from the Supabase `health` table and shows **Connected** or the error |

## Project layout

```
app/                  Pages (App Router). loading.tsx / error.tsx = loading and error states
proxy.ts              Refreshes login sessions before dashboard pages load
components/           Small shared UI pieces
lib/                  Logic: contact-import.ts (CSV), email.ts (builds emails), workspace.ts (who is signed in)
lib/supabase/         Supabase clients
supabase/migrations/  SQL to run in your Supabase project, in number order
tests/unit/           Logic and database tests (a real Postgres runs inside the tests)
tests/e2e/            Browser tests
tests/support/        A stand-in for Supabase, so tests need no account or keys
public/samples/       CSV files to try in the demo
open-next.config.ts   OpenNext adapter config (Next.js → Cloudflare Worker)
wrangler.jsonc        Cloudflare Worker config (name, domain, flags)
```

---

## Picking up on another computer

**With Claude Code:** clone the repo, open Claude Code in the folder, and say *"set this up"*. It reads [`CLAUDE.md`](CLAUDE.md), which has the full project state and setup steps.

**By hand:** The Supabase project, `health` table, and Cloudflare deployment already exist, so on a new machine you only need:

```bash
git clone https://github.com/1jeremylin24/patchmade.git
cd patchmade
pnpm install
cp .env.example .env.local     # then paste the URL + publishable key (Supabase → Connect → Next.js)
pnpm dev                       # http://localhost:3000/status should say Connected
pnpm exec wrangler login       # only needed before your first deploy from this machine
pnpm run deploy                # updates https://patchmade.app
```

`.env.local` is never committed, so you have to recreate it on each computer.

## Setup

You need **Node.js 20+** and **pnpm** (`npm install -g pnpm`).

```bash
pnpm install
```

### 1. Supabase project

If you don't have a project yet, create one at <https://supabase.com/dashboard> → **New project**.

Then get your keys. In the Supabase dashboard open your project → **Project Settings** → **API Keys** and copy:

- **Project URL**, like `https://abcd1234.supabase.co`. It is also under **Project Settings → Data API**.
- **anon** key (under "Legacy API keys") **or** the **publishable** key (`sb_publishable_...`). Either one works.
  It goes in `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

> Never use the `service_role` / secret key here. It skips Row Level Security, and anything named `NEXT_PUBLIC_*` gets sent to the browser.

### 2. Run the migration

1. In the Supabase dashboard open **SQL Editor** → **New query**.
2. Paste the full contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) and click **Run**.
   Then do the same with every other file in that folder, in number order.
3. Check it: **Table Editor** → `health` should have one row with message `ok`.

This creates the `health` table with one seed row and turns Row Level Security on. A policy lets anyone **read** it. Nobody can write to it with the public key.

(Optional: if you use the [Supabase CLI](https://supabase.com/docs/guides/cli), `supabase link` then `supabase db push` runs the same file.)

### The demo's settings

The demo is closed unless the site is built with `NEXT_PUBLIC_DEMO_OPEN=true` in `.env.local`. Before opening it, do these in Supabase:

- **Authentication → Sign In / Providers:** allow anonymous sign-ins. Guests get a real but temporary login.
- **Authentication → Attack Protection:** turn on CAPTCHA with Cloudflare Turnstile and paste the *secret* key there. Put the *site* key in `.env.local` as `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Don't open the demo to the public without this.
- **Integrations → Cron:** two jobs should exist, `delete-expired-demos` and `simulate-campaigns`. The migrations create them.

### 3. Environment variables (local)

```bash
cp .env.example .env.local
```

Open `.env.local` and paste your two values:

```
NEXT_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...   # or sb_publishable_...
```

`.env.local` is git-ignored. Never commit it, and never paste keys into source files.

### 4. Run locally

```bash
pnpm dev
```

Open <http://localhost:3000>, then <http://localhost:3000/status>. It should say **Connected**.

To test the real Cloudflare runtime (workerd) on your machine instead of Node:

```bash
pnpm preview        # builds the Worker, serves it at http://localhost:8787
```

---

## Deploy to Cloudflare

### How the env vars reach Cloudflare (read this first)

Next.js **copies `NEXT_PUBLIC_*` values into the code when it builds**. That means:

- The variables must exist **wherever `pnpm build` / `pnpm run deploy` runs**.
- Adding them only under the Worker's runtime **Variables** in the Cloudflare dashboard is **not enough**. The app was already built without them, and `/status` will say they are not set.

### Option A: deploy from your laptop (simplest)

```bash
pnpm exec wrangler login   # one time: opens a browser to log in to Cloudflare
pnpm run deploy            # builds with your .env.local and uploads the Worker
```

`wrangler.jsonc` attaches the Worker to **patchmade.app** as a custom domain:

```jsonc
"routes": [{ "pattern": "patchmade.app", "custom_domain": true }]
```

On the first deploy Cloudflare creates the DNS record and HTTPS certificate. This only works because the domain is in the same Cloudflare account you logged in with. If the domain already has a DNS record for the bare `patchmade.app` (left over from a parking page, for example), delete that record in **DNS → Records** first, or the deploy fails.

Then open <https://patchmade.app/status>. **Connected** means Cloudflare and Supabase are talking.

`www.patchmade.app` is attached too, and forwards to `patchmade.app` (see `redirects` in `next.config.ts`).

### Option B: auto-deploy from GitHub (Workers Builds)

Use this to deploy on every push to the `patchmade` GitHub repo.

1. Push this code to GitHub. `.env.local` is ignored, so your keys stay local.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Import a repository** → pick `patchmade`.
3. Build settings:
   - Build command: `pnpm exec opennextjs-cloudflare build`
   - Deploy command: `pnpm exec opennextjs-cloudflare deploy`
4. Under **Settings → Build → Variables and secrets**, add **both** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   These are **build** variables, which is what Next.js needs. Runtime variables are not enough (see above).
5. Trigger a build (push a commit or click **Retry build**), then check `/status`.

The Worker name in the dashboard must match `"name": "patchmade"` in `wrangler.jsonc`.

---

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Local dev server (Node) at :3000 |
| `pnpm build` | Next.js production build |
| `pnpm preview` | Build the Cloudflare Worker and run it locally in workerd at :8787 |
| `pnpm run deploy` | Build the Worker and deploy it to Cloudflare. Use `run`: plain `pnpm deploy` is a different, built-in pnpm command |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript check (`tsc --noEmit`) |
| `pnpm test` | Logic and database tests (Vitest) |
| `pnpm test:e2e` | Browser and accessibility tests (Playwright). Builds the site itself. The first time, run `pnpm exec playwright install chromium` |
| `pnpm test:worker` | Runs the demo on Cloudflare's own runtime. Do this before every deploy |
| `pnpm cf-typegen` | Generate types for Cloudflare bindings (when you add KV, R2, etc.) |

## Troubleshooting `/status`

| Message | Fix |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL or ... is not set` | Env vars weren't there at **build** time. Add them and rebuild/redeploy. |
| `relation "public.health" does not exist` | The migration hasn't run. Do step 2. |
| `permission denied for table health` | The `grant` / policy part of the migration didn't run. Re-run the whole file (safe to run more than once). |
| `Invalid API key` | Wrong key copied. Use anon or publishable, from the same project as the URL. |
| **Connected, no data** | Table exists but is empty: `insert into public.health (message) values ('ok');` |
| `Network connection failed` | URL typo, or the Supabase project is paused (free projects pause when idle). |

## Fonts

[Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) and [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk), both under the SIL Open Font License 1.1. The logo, icons and every picture on the site were drawn for this project.

## License

[MIT](LICENSE). You may reuse this code, as long as you keep the copyright notice that credits the author.

## Notes

- `pnpm-workspace.yaml` sets `nodeLinker: hoisted`, because the Cloudflare build fails on Windows with pnpm's default layout.
- GitHub runs lint, types, tests and build on every push to `main` and every pull request (`.github/workflows/ci.yml`).
- `pnpm-workspace.yaml` allows install scripts for `esbuild`, `workerd`, and `sharp`. pnpm blocks them by default, and wrangler/OpenNext need them.
- TypeScript is pinned to 5.x because Next.js and typescript-eslint don't support TypeScript 6.1+ / 7 yet.
- `next.config.ts` calls `initOpenNextCloudflareForDev()` so `pnpm dev` can use Cloudflare bindings later.
