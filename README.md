# Polar Payments

A production-ready Next.js starter with Auth.js credentials login, Neon Postgres + Drizzle, and [Polar.sh](https://polar.sh) subscriptions: checkout, customer portal, webhooks, and database-backed plan entitlements.

## Features

- **Credentials auth** — sign up and sign in with an email **or** username + password (Auth.js v5, JWT sessions, bcrypt).
- **Route protection** — `/dashboard` and `/checkout` require a session; `/login` and `/register` redirect signed-in users to a validated `callbackUrl`.
- **Upgrade intent preserved through auth** — a signed-out visitor who clicks the Pro call-to-action is sent through sign-up/sign-in and lands directly on `/checkout`, which starts Polar checkout.
- **Server-side Polar checkout** — product IDs are validated against an allowlist, and every checkout is tied to the authenticated user via `external_customer_id`.
- **Customer portal** — authenticated users with a billing account can manage, cancel, or resume their subscription in Polar's hosted portal.
- **Webhook sync** — signature-verified `customer.state_changed` webhooks keep users and subscriptions in sync idempotently.
- **Reconciliation fallback** — the dashboard pulls live state from Polar on `?checkout=success` and via an "Already subscribed? Refresh status" button, so delayed or missed webhooks never leave a paying user on Free.
- **Entitlements from the database** — plan checks always read the database, never the JWT, so webhook updates apply immediately.
- **Minimal schema** — only `users` and `subscriptions` tables; no Auth.js adapter tables.
- **Modern UI** — Next.js 16 App Router, Tailwind CSS v4, shadcn/ui (Base UI), dark mode via `next-themes`.

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, `proxy.ts`, Cache Components + Partial Prefetching)
- [TypeScript](https://www.typescriptlang.org)
- [Auth.js v5](https://authjs.dev) (`next-auth` beta, Credentials provider, JWT sessions)
- [Neon](https://neon.tech) Postgres (HTTP driver) + [Drizzle ORM](https://orm.drizzle.team)
- [Polar.sh](https://polar.sh) (`@polar-sh/sdk` for checkout + customer state, `@polar-sh/nextjs` for portal + webhooks)
- [shadcn/ui](https://ui.shadcn.com) (Base UI) + [Tailwind CSS v4](https://tailwindcss.com) + `next-themes`
- [Zod](https://zod.dev) for environment and input validation

## Architecture

```text
                    ┌──────────────────────────────────────────────────────────┐
                    │                       Next.js app                        │
 Browser ──────────▶│  proxy.ts (Auth.js route rules)                          │
                    │                                                          │
                    │  /                        landing + pricing               │
                    │  /login, /register        credentials auth               │
                    │  /checkout                auto-starts Polar checkout     │
                    │  /dashboard               plan, renewal, billing actions │
                    │                                                          │
                    │  POST /api/polar/checkout ──────────────┐                │
                    │  GET  /api/polar/portal   ──────────────┤                │
                    │  POST /api/polar/sync     ──────────────┤                │
                    │  POST /api/polar/webhooks ◀───┐         │                │
                    └───────────────────────────────┼─────────┼────────────────┘
                                                    │         │
                                                    │         ▼
                                                    │   Polar API (checkout, customer state, portal)
                                                    │
                          polar webhook listen ─────┘
                          (forwards sandbox webhooks to localhost)
                                                    │
                                                    ▼
                                            lib/polar-sync.ts
                                                    │
                                                    ▼
                                        Neon Postgres (users, subscriptions)
```

## Prerequisites

- **Node.js 22.22+** (Node 24 LTS recommended; `@polar-sh/nextjs` declares Node `>= 24`, and this project is tested on Node 22.22)
- **npm** (or pnpm/yarn/bun if you prefer — lockfile is for npm)
- A **Neon** account and project (free tier is fine)
- A **Polar sandbox** account with an organization and a product
- **Git**

## Local Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/MuhammadKaifNazeer/polar-payments.git
cd polar-payments
npm install
```

### 2. Create the database

1. Create a project in the [Neon console](https://console.neon.tech).
2. Copy both connection strings:
   - **Pooled** connection string (host contains `-pooler`) → `DATABASE_URL`
   - **Direct / unpooled** connection string → `DATABASE_URL_UNPOOLED` (used by Drizzle migrations)

### 3. Create a Polar sandbox product and access token

1. Sign in at [sandbox.polar.sh](https://sandbox.polar.sh) and create (or select) an organization.
2. Create a product (e.g. **Pro Plan**, recurring monthly price) under **Products**.
3. Copy the product's ID (UUID). You can sell one or more products — every configured product grants the `pro` plan, and the first ID is used by the default "Upgrade to Pro" button.
4. Create an **organization access token** in the Polar dashboard under **Settings → Access Tokens**, with read/write access to checkouts, customers, subscriptions, products, and customer sessions.

### 4. Configure environment variables

```bash
cp .env.example .env
```

Generate an Auth.js secret:

```bash
openssl rand -base64 32
```

Fill in `.env`:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Pooled Neon connection string used by the app at runtime |
| `DATABASE_URL_UNPOOLED` | Direct Neon connection string used by `drizzle-kit` migrations |
| `AUTH_SECRET` | Session encryption secret, at least 32 characters (`openssl rand -base64 32`) |
| `AUTH_URL` | App URL used by Auth.js, e.g. `http://localhost:3000` |
| `AUTH_TRUST_HOST` | `true` for local development and most hosted platforms |
| `POLAR_ACCESS_TOKEN` | Polar organization access token |
| `POLAR_WEBHOOK_SECRET` | Signing secret of the webhook events (see step 6 below) |
| `POLAR_SERVER` | `sandbox` or `production` |
| `POLAR_PRODUCT_IDS` | Comma-separated Polar product IDs the app is allowed to sell |
| `NEXT_PUBLIC_APP_URL` | Public app URL used for checkout success/return URLs |

Example sandbox values (replace the placeholders):

```dotenv
DATABASE_URL="postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"

AUTH_SECRET="<output of openssl rand -base64 32>"
AUTH_URL="http://localhost:3000"
AUTH_TRUST_HOST="true"

POLAR_ACCESS_TOKEN="polar_oat_..."
POLAR_WEBHOOK_SECRET="<output of polar webhook listen --print-secret>"
POLAR_SERVER="sandbox"
POLAR_PRODUCT_IDS="<your-sandbox-product-uuid>"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

All environment variables are validated with Zod in `lib/env.ts`; the app refuses to start if any are missing or malformed.

### 5. Apply database migrations

```bash
npm run db:migrate
```

This creates the `users` and `subscriptions` tables from `db/schema.ts` using `DATABASE_URL_UNPOOLED`.

### 6. Install the Polar CLI and forward webhooks to localhost

Polar cannot reach `localhost` directly, so use the Polar CLI to tunnel sandbox webhook events to your local webhook route. Install it and authenticate against the sandbox:

```bash
curl -fsSL https://polar.sh/install.sh | bash
source ~/.bashrc
polar auth login --sandbox
```

The CLI signs forwarded events with a webhook secret. Print it and put it in `.env` as `POLAR_WEBHOOK_SECRET`:

```bash
polar webhook listen --print-secret
```

Then start the listener in its own terminal and **keep it running** while you develop:

```bash
polar webhook listen http://localhost:3000/api/polar/webhooks
```

While this command is running, Polar sandbox webhook events for your organization (including `customer.state_changed`) are forwarded to `POST http://localhost:3000/api/polar/webhooks`. The app verifies each request's signature against `POLAR_WEBHOOK_SECRET` before syncing.

> If `polar` is not found after installing, run `source ~/.bashrc` (or open a new terminal). On zsh, `source ~/.zshrc`.

### 7. Run the development server

In a second terminal (with the webhook listener from step 6 still running):

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 8. Test the full flow

1. Click **Get started** and create an account with a real-looking email (Polar sandbox rejects `@example.com` addresses with a `422`) and a password of at least 8 characters.
2. From the landing page's Pro card, click **Upgrade to Pro** — or sign out and click **Get started with Pro** to verify the auth + upgrade-intent flow: register/sign in → `/checkout` → Polar sandbox checkout.
3. Complete the checkout using the sandbox payment details shown on Polar's checkout page.
4. Polar redirects to `/dashboard?checkout=success`. The dashboard immediately reconciles your plan with Polar (`POST /api/polar/sync`), and the webhook listener delivers `customer.state_changed` to `POST /api/polar/webhooks`.
5. The dashboard should show **Pro / Active**, the renewal date, and **Manage billing**. Clicking **Manage billing** opens the Polar customer portal.
6. Verify the logs:
   - `polar webhook listen` terminal shows forwarded events.
   - `npm run dev` terminal shows `POST /api/polar/webhooks 200` and `POST /api/polar/sync 200`.
7. **Resilience check** — stop the webhook listener, then click **Already subscribed? Refresh status** on the dashboard. The app pulls your live state straight from Polar (`GET /customers/external/{external_id}/state` via `polar.customers.getStateExternal`) and updates your plan even without a webhook.

## How It Works

- **Auth** — `auth.config.ts` holds edge-safe callbacks and route rules (used by `proxy.ts`); `auth.ts` adds the Credentials provider backed by Drizzle + bcrypt. `proxy.ts` guards `/dashboard` and `/checkout`, and signed-in users visiting `/login` or `/register` are redirected to a validated `callbackUrl` (default `/dashboard`). Auth forms preserve `callbackUrl` across the login ↔ register links, so the Pro call-to-action on `/` sends signed-out visitors through auth and straight to `/checkout`.
- **Checkout** — `/checkout` auto-starts Polar checkout for signed-in free users (once per browser session, so going back from Polar does not loop). `POST /api/polar/checkout` requires a session, validates `productId` against `POLAR_PRODUCT_IDS`, and creates a Polar checkout tied to `external_customer_id = user.id` and `customer_email`. The client receives only the checkout URL.
- **Customer portal** — `GET /api/polar/portal` requires a session with a `polarCustomerId` and redirects to Polar's hosted portal.
- **Webhooks** — `POST /api/polar/webhooks` verifies the signature and syncs `customer.state_changed` payloads via `lib/polar-sync.ts`. `users.plan`, `users.subscription_status`, and `users.polar_customer_id` are updated; active subscriptions are upserted idempotently by `polar_subscription_id`; and local rows no longer active in Polar are marked `canceled`. Webhooks remain the source of truth for ongoing subscription changes.
- **Reconciliation fallback** — `POST /api/polar/sync` (authenticated) pulls the signed-in user's live state from Polar with `customers.getStateExternal(user.id)` and runs the same sync, so a missed or delayed webhook never strands a paying user on Free. The dashboard triggers it on `/dashboard?checkout=success` (with limited retries while inactive) and exposes an **Already subscribed? Refresh status** button.
- **Entitlements** — `lib/entitlements.ts` reads the current user and plan from the database (never from the JWT) and exposes `getCurrentUser`, `getEntitlements`, `getActiveSubscription`, and `hasPlan` for Server Components, Server Actions, and route handlers. Only `active` and `trialing` subscriptions grant the paid plan; every other state falls back to `free`. Helpers are wrapped in React `cache`, so calling them several times in one request only hits the database once.

```ts
import { getEntitlements, hasPlan } from "@/lib/entitlements"

if (!(await hasPlan("pro"))) {
  redirect("/#pricing")
}
```

## Routes

| Route | Method | Description |
| --- | --- | --- |
| `/` | GET | Landing page + pricing cards with plan-aware CTAs |
| `/login`, `/register` | GET | Credentials auth pages (preserve `callbackUrl`) |
| `/checkout` | GET | Protected; auto-starts Polar checkout for signed-in free users |
| `/dashboard` | GET | Protected; account, plan, renewal, billing actions |
| `/api/auth/[...nextauth]` | GET/POST | Auth.js handlers |
| `/api/polar/checkout` | POST | Protected; body `{ productId }`; returns `{ url }` for Polar checkout |
| `/api/polar/portal` | GET | Protected; redirects to the Polar customer portal |
| `/api/polar/webhooks` | POST | Polar webhook receiver (`customer.state_changed`, signature verified) |
| `/api/polar/sync` | POST | Protected; reconciles the signed-in user from Polar |

## Data Model

**`users`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key, default random |
| `name` | `text` | Display name |
| `username` | `text` | Unique |
| `email` | `text` | Unique |
| `password_hash` | `text` | bcrypt hash (12 rounds) |
| `polar_customer_id` | `text` | Unique; set after sync with Polar |
| `plan` | `text` | `free` or `pro` |
| `subscription_status` | `text` | Mirrors Polar subscription states (`inactive` initially) |
| `created_at`, `updated_at` | `timestamptz` | Timestamps |

**`subscriptions`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key, default random |
| `user_id` | `uuid` | References `users.id` (`ON DELETE CASCADE`), indexed |
| `polar_subscription_id` | `text` | Unique; idempotent upsert key |
| `polar_customer_id` | `text` | Polar customer ID |
| `polar_product_id` | `text` | Polar product ID |
| `status` | `text` | Polar subscription status |
| `current_period_end` | `timestamptz` | Renewal / period end shown on the dashboard |
| `cancel_at_period_end` | `boolean` | Whether the subscription is set to cancel |
| `created_at`, `updated_at` | `timestamptz` | Timestamps |

## Project Structure

```text
.
├── app/
│   ├── (auth)/
│   │   ├── login/             # Login page + form (preserves callbackUrl)
│   │   └── register/          # Register page + form (preserves callbackUrl)
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   └── polar/
│   │       ├── checkout/route.ts
│   │       ├── portal/route.ts
│   │       ├── sync/route.ts
│   │       └── webhooks/route.ts
│   ├── checkout/              # Protected upgrade page + auto-start
│   ├── dashboard/             # Protected account/billing dashboard
│   ├── layout.tsx
│   └── page.tsx               # Landing + pricing
├── components/
│   ├── auth/                  # FieldError
│   ├── billing/               # Checkout button, auto-start, return sync, refresh status, useCheckout
│   ├── ui/                    # shadcn/ui primitives (Base UI)
│   ├── mode-toggle.tsx
│   ├── site-header.tsx
│   └── theme-provider.tsx
├── db/
│   ├── index.ts               # Neon HTTP client with connect-retry + Drizzle
│   └── schema.ts              # users, subscriptions
├── drizzle/                   # Generated SQL migrations
├── lib/
│   ├── actions/auth.ts        # register / login / logout server actions
│   ├── api-response.ts        # Client-side API response helpers
│   ├── entitlements.ts        # server-only entitlement helpers
│   ├── env.ts                 # Zod-validated environment
│   ├── plans.ts               # Plan + subscription status constants
│   ├── polar-sync.ts          # Shared webhook + reconciliation sync
│   ├── polar.ts               # Polar SDK client + product allowlist
│   ├── redirects.ts           # Safe same-origin redirect validation
│   └── validations/auth.ts    # Zod auth schemas
├── auth.config.ts             # Edge/proxy-safe Auth.js config
├── auth.ts                    # Full Auth.js config (Drizzle + bcrypt)
├── proxy.ts                   # Route protection
└── types/next-auth.d.ts       # Session/JWT module augmentation
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting |
| `npm run db:generate` | Generate a Drizzle migration from schema changes |
| `npm run db:migrate` | Apply pending migrations to Neon |
| `npm run db:studio` | Open Drizzle Studio |

## Troubleshooting

- **`Invalid environment variables: ...`** — `.env` is missing or a value is malformed. Fix the listed variables and restart `npm run dev` (env is validated once at startup in `lib/env.ts`).
- **Webhook returns `403` (invalid signature) or events never arrive** — Make sure the listener is running (`polar webhook listen http://localhost:3000/api/polar/webhooks`) and that `POLAR_WEBHOOK_SECRET` in `.env` matches the output of `polar webhook listen --print-secret`. Restart `npm run dev` after changing `.env`.
- **Paid but the dashboard still shows Free** — Check the listener terminal and the `npm run dev` log for `POST /api/polar/webhooks 200`. If a delivery was missed, click **Already subscribed? Refresh status** on the dashboard (this calls `POST /api/polar/sync`). Make sure `POLAR_SERVER` matches the environment that was authenticated (`polar auth login --sandbox` + `POLAR_SERVER=sandbox`).
- **Polar checkout rejects the email with `422`** — Polar sandbox rejects `@example.com` domains. Use a real-looking email address.
- **Polar CLI command not found** — Run `source ~/.bashrc` (or open a new terminal) after installation; the installer adds `~/.polar/bin` to `PATH`.
- **`polar auth login --sandbox` logs in to the wrong organization** — Pass `--org <id-or-slug>` to `polar webhook listen` to forward events for a specific organization.
- **Neon connection timeouts / `ETIMEDOUT`** — Use the pooled connection string for `DATABASE_URL` and ensure your network allows outbound connections to Neon. `db/index.ts` already raises Node's Happy Eyeballs attempt timeout to 1000ms and retries connect-phase errors (before any query bytes are sent) up to 3 times.
- **Port 3000 already in use** — Stop the other process or update `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, and the `polar webhook listen` target to your new port.
- **Session/auth redirects go to the wrong host** — `AUTH_URL` and `NEXT_PUBLIC_APP_URL` must match the exact origin you open in the browser (including scheme and port).
- **Hydration warning mentioning `cz-shortcut-listen` or similar attributes** — Caused by a browser extension modifying the page HTML; it is safe to ignore (or test in a private window without extensions).

## Deployment

1. Deploy the app to a Node host (e.g. Vercel) with the same environment variables, using production values:
   - `AUTH_URL` and `NEXT_PUBLIC_APP_URL` set to your public HTTPS URL
   - `POLAR_SERVER=production`
   - `POLAR_ACCESS_TOKEN` from your production Polar organization
   - `POLAR_PRODUCT_IDS` containing your production product IDs
   - `POLAR_WEBHOOK_SECRET` from the webhook endpoint you create in step 2
2. Run migrations against the production database: `npm run db:migrate` (uses `DATABASE_URL_UNPOOLED`).
3. In the production Polar dashboard, create a webhook endpoint pointing to `https://your-domain.com/api/polar/webhooks`, subscribe it to `customer.state_changed`, and copy its signing secret into `POLAR_WEBHOOK_SECRET`.
4. The `polar webhook listen` tunnel is only for local development; in production Polar delivers webhooks directly to your public endpoint, and the reconciliation endpoints (`/api/polar/sync`) remain available as a safety net.
