# Polar Payments

A production-ready Next.js starter with Auth.js credentials login, Neon Postgres + Drizzle, and [Polar.sh](https://polar.sh) subscriptions (checkout, customer portal, webhooks, and plan entitlements).

## Stack

- Next.js 16 (App Router, `proxy.ts`) + TypeScript
- Auth.js v5 (Credentials, JWT sessions, email or username sign-in)
- Neon Postgres (HTTP driver) + Drizzle ORM
- Polar.sh (`@polar-sh/sdk` checkout, `@polar-sh/nextjs` portal + webhooks)
- shadcn/ui (Base UI) + Tailwind CSS v4 + `next-themes`

## Getting Started

1. Copy `.env.example` to `.env` and fill in the values:

   | Variable | Description |
   | --- | --- |
   | `DATABASE_URL` | Pooled Neon connection string used by the app |
   | `DATABASE_URL_UNPOOLED` | Direct Neon connection string used by `drizzle-kit` migrations |
   | `AUTH_SECRET` | Session encryption secret, at least 32 characters (`openssl rand -base64 32`) |
   | `AUTH_URL` | App URL used by Auth.js, e.g. `http://localhost:3000` |
   | `AUTH_TRUST_HOST` | `true` for local development and most hosted platforms |
   | `POLAR_ACCESS_TOKEN` | Polar organization access token |
   | `POLAR_WEBHOOK_SECRET` | Signing secret of the Polar webhook endpoint |
   | `POLAR_SERVER` | `sandbox` or `production` |
   | `POLAR_PRODUCT_IDS` | Comma-separated Polar product IDs the app is allowed to sell |
   | `NEXT_PUBLIC_APP_URL` | Public app URL used for checkout redirects |

2. Apply the database migrations:

   ```bash
   npm run db:migrate
   ```

3. Configure Polar:

   - Create the product(s) you want to sell and add their IDs to `POLAR_PRODUCT_IDS`. The first ID is used by the default "Upgrade to Pro" button. Any configured product grants the `pro` plan.
   - Add a webhook endpoint pointing to `<NEXT_PUBLIC_APP_URL>/api/polar/webhooks`, subscribe it to `customer.state_changed`, and copy its secret into `POLAR_WEBHOOK_SECRET`.

4. Start the dev server:

   ```bash
   npm run dev
   ```

## How It Works

- **Auth** — `auth.config.ts` holds edge-safe callbacks and route rules (used by `proxy.ts`); `auth.ts` adds the Credentials provider backed by Drizzle + bcrypt. `proxy.ts` guards `/dashboard` and `/checkout`, and signed-in users visiting `/login` or `/register` are sent to a validated `callbackUrl` (default `/dashboard`). Auth forms preserve `callbackUrl`, so the Pro call-to-action on `/` sends signed-out visitors through sign-up/sign-in and straight to `/checkout`.
- **Checkout** — `/checkout` auto-starts Polar checkout for signed-in free users (once per browser session so going back from Polar does not loop). `POST /api/polar/checkout` requires a session, validates `productId` against `POLAR_PRODUCT_IDS`, and creates a Polar checkout tied to `externalCustomerId = user.id`. The client receives only the checkout URL.
- **Customer portal** — `GET /api/polar/portal` requires a session with a `polarCustomerId` and redirects to Polar's hosted portal.
- **Webhooks** — `POST /api/polar/webhooks` verifies the signature and syncs `customer.state_changed` payloads via `lib/polar-sync.ts`. `users.plan`, `users.subscriptionStatus`, and `users.polarCustomerId` are updated, active subscriptions are upserted idempotently by `polarSubscriptionId`, and local rows no longer active in Polar are marked `canceled`. Webhooks remain the source of truth for ongoing subscription changes.
- **Reconciliation fallback** — `POST /api/polar/sync` (authenticated) pulls the signed-in user's live state from Polar with `customers.getStateExternal(user.id)` and runs the same sync, so a missed or delayed webhook never strands a paying user on Free. The dashboard triggers it on `/dashboard?checkout=success` and exposes an "Already subscribed? Refresh status" button.
- **Entitlements** — `lib/entitlements.ts` reads the current user and plan from the database (never from the JWT, so webhook updates apply immediately) and exposes `getCurrentUser`, `getEntitlements`, `getActiveSubscription`, and `hasPlan` for Server Components, Server Actions, and route handlers.

```ts
import { getEntitlements, hasPlan } from "@/lib/entitlements"

if (!(await hasPlan("pro"))) {
  redirect("/#pricing")
}
```

Reusable server helpers are wrapped in React `cache`, so calling them several times during one request only hits the database once.

## Scripts

- `npm run dev` – start the dev server
- `npm run build` – production build
- `npm run start` – start the production server
- `npm run lint` – run ESLint
- `npm run typecheck` – run TypeScript without emitting
- `npm run db:generate` – generate a Drizzle migration from schema changes
- `npm run db:migrate` – apply pending migrations to Neon
- `npm run db:studio` – open Drizzle Studio
