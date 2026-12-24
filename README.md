# Chai for Dev

A self-hosted, open-source tip jar built for indie developers and open-source maintainers in India. Powered by Next.js 15, Drizzle ORM (PostgreSQL), Tailwind CSS v4, and Razorpay Standard Checkout.

No accounts required for supporters, no platform fees beyond Razorpay processing charges, and clean voluntary creator-support framing out of the box.

---

## Features

- **Guest checkout with Razorpay** — Accept UPI, Indian debit/credit cards, and netbanking without forcing supporters to create an account.
- **INR & optional USD toggle** — Display prices in INR (`₹`) or USD (`$`). When `RAZORPAY_ENABLE_USD` is `false`, USD selections are transparently converted to INR on the server before creating the Razorpay order.
- **Dual verification & idempotency** — Payments are verified both through the checkout callback (`POST /api/payments/verify`) and the raw-body webhook (`POST /api/webhooks/razorpay`) using HMAC-SHA256 + `crypto.timingSafeEqual`. Atomic `notified_at IS NULL` claiming guarantees notifications fire exactly once.
- **Privacy controls** — Optional display name, email (never returned by public endpoints), and a "Keep my message private" toggle that hides note text from the supporter wall and `/api/tips`.
- **Private `/admin` dashboard** — Password-protected with an HTTP-only HMAC-signed session cookie. Includes summary totals, status filters (`All`, `Paid`, `Pending`, `Failed`), search, hide/show and private/public moderation toggles, inline-confirmed delete, and formula-safe RFC-4180 CSV export.
- **Instant notifications** — Fan-out alerts via Discord webhook, Telegram Bot API, and Resend email (all optional, never block payment confirmation).
- **Razorpay KYC compliance pages** — Pre-built `/about`, `/contact`, `/terms`, `/privacy`, and `/refund` pages framed strictly as voluntary creator support / tips for software and open-source work.
- **Warm light & dark mode** — Class-based dark mode with anti-flash inline script and accessible toggle.

---

## Architecture Overview

```text
Supporter Browser
  │
  ├─ POST /api/payments/create-order  ──► Validates input (zod)
  │                                       Computes charge amount server-side
  │                                       Creates Razorpay order
  │                                       Inserts row (status = "created")
  │
  ├─ Razorpay Standard Checkout Modal (UPI / Cards / Netbanking)
  │
  ├─ POST /api/payments/verify        ──► Verifies HMAC signature (timingSafeEqual)
  │                                       markTipPaidIdempotent()
  │                                       Claims notified_at IS NULL -> notifyNewTip()
  │
  └─ Razorpay Server Webhook
       POST /api/webhooks/razorpay    ──► Reads raw body via request.text()
                                          Verifies x-razorpay-signature
                                          Handles payment.captured / order.paid / payment.failed
                                          Uses same idempotent claim -> never double-notifies
```

Key files:

| Path | Responsibility |
| --- | --- |
| `src/config/site.ts` | Branding, creator name, unit pricing (`chai`), limits, socials, currency helpers |
| `src/db/schema.ts` | PostgreSQL `tips` table definition via Drizzle ORM |
| `src/lib/razorpay.ts` | Server-side Razorpay client, amount resolution, HMAC signature checks |
| `src/lib/tips-service.ts` | Public/admin queries, idempotent payment capture, notification claiming |
| `src/lib/notifications.ts` | Parallel Discord, Telegram, and Resend email alerts |
| `src/lib/auth.ts` | Timing-safe password check and HMAC-signed session cookie helpers |
| `src/app/admin/page.tsx` | Server-gated admin route (never serializes tip records unauthenticated) |
| `src/app/{about,contact,terms,privacy,refund}/page.tsx` | Razorpay KYC policy pages |

---

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` (or `.env.local`) and fill in your values:

```bash
cp .env.example .env
```

Required variables:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (Neon, Supabase, or local Postgres) |
| `RAZORPAY_KEY_ID` | Razorpay server Key ID (`rzp_test_...` or `rzp_live_...`) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Same Key ID exposed to Razorpay Checkout in the browser |
| `RAZORPAY_KEY_SECRET` | Razorpay server Key Secret (never expose publicly) |
| `RAZORPAY_WEBHOOK_SECRET` | Secret configured on your Razorpay webhook endpoint |
| `ADMIN_PASSWORD` | Password for `/admin` dashboard sign-in |
| `SESSION_SECRET` | Random 32+ byte secret used to sign the admin session cookie |

Optional variables:

| Variable | Default | Description |
| --- | --- | --- |
| `RAZORPAY_ENABLE_USD` | `false` | Set to `true` only after Razorpay activates international USD payments |
| `USD_TO_INR_RATE` | `85` | Conversion rate when displaying USD but charging INR |
| `NEXT_PUBLIC_SITE_URL` | — | Canonical public site URL (used for OpenGraph metadata) |
| `DISCORD_WEBHOOK_URL` | — | Discord channel webhook URL for tip alerts |
| `TELEGRAM_BOT_TOKEN` | — | Telegram bot token for tip alerts |
| `TELEGRAM_CHAT_ID` | — | Target Telegram chat ID |
| `RESEND_API_KEY` | — | Resend API key for email alerts |
| `NOTIFICATION_FROM_EMAIL` | — | Verified sender address for Resend (e.g. `alerts@yourdomain.com`) |
| `NOTIFICATION_TO_EMAIL` | — | Your inbox address for tip alert emails |

Generate a strong `SESSION_SECRET`:

```bash
openssl rand -hex 32
```

### 3. Provision PostgreSQL & push schema

Using [Neon](https://neon.tech) or [Supabase](https://supabase.com):

1. Create a free PostgreSQL database.
2. Copy the pooled/direct connection string into `DATABASE_URL`.
3. Push the Drizzle schema:

```bash
npm run db:push
```

### 4. Run locally

```bash
npm run dev
```

Visit `http://localhost:3000` for the tip jar and `http://localhost:3000/admin` for the dashboard.

Useful scripts:

- `npm run typecheck` — Run TypeScript strict type checking (`tsc --noEmit`)
- `npm run lint` — Run Next.js linting
- `npm run build` — Production build check
- `npm run db:generate` — Generate SQL migrations
- `npm run db:push` — Push schema directly to Postgres

---

## Razorpay Setup (Individual / Unregistered Indian Developers)

You do **not** need a registered company or GST number to accept domestic INR tips via Razorpay as an individual developer (subject to Razorpay's current onboarding rules and applicable income-tax thresholds).

1. **Create an account** on [Razorpay](https://razorpay.com) and select **Individual / Unregistered** during business type setup.
2. **Complete KYC**:
   - Individual PAN card
   - Personal Indian savings bank account (name matching PAN)
   - CKYC / Aadhaar verification and Video KYC if prompted
   - Public website URL (deploy this app first so all 5 policy pages are live and linked in the footer)
   - Describe your business clearly as **voluntary creator support / tips for independent software development and open-source maintenance** (not charitable contributions, not goods fulfillment).
3. **Generate Test Keys** first:
   - Dashboard → **Settings → API Keys → Generate Test Key**
   - Paste `Key ID` into both `RAZORPAY_KEY_ID` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`, and `Key Secret` into `RAZORPAY_KEY_SECRET`.
4. **Configure Webhooks** (Test mode first, then repeat in Live mode):
   - Dashboard → **Settings → Webhooks → Add New Webhook**
   - **Webhook URL**: `https://your-domain.com/api/webhooks/razorpay`
   - **Secret**: generate a strong random string and set it as `RAZORPAY_WEBHOOK_SECRET`
   - **Active Events**:
     - `payment.captured`
     - `order.paid`
     - `payment.failed`
   - For local webhook testing, tunnel port `3000` using Cloudflare Tunnel (`cloudflared`) or `ngrok`.
5. **Switch to Live Mode**:
   - After KYC approval, switch Razorpay dashboard to **Live**, generate live API keys, recreate the webhook with a live secret, and update your deployment environment variables.

---

## Enabling International Cards (USD) Later

Out of the box, `RAZORPAY_ENABLE_USD=false`. Visitors can toggle to USD (`$`) to preview amounts, and the server transparently converts them to INR using `USD_TO_INR_RATE` before creating the Razorpay order.

When you are ready to accept international cards directly in USD:

1. Confirm all 5 policy pages are live with your real contact details and linked in the footer:
   - `/about`
   - `/contact`
   - `/terms`
   - `/privacy`
   - `/refund`
2. In the Razorpay Dashboard, open **Settings → International Payments** (or **Unlock International**) and complete the activation checklist.
3. Once Razorpay approves international payments and USD settlement for your account, set:

   ```env
   RAZORPAY_ENABLE_USD=true
   ```

4. Redeploy. The tip form will immediately charge USD selections directly in USD (and hide the INR conversion fallback notice).

---

## Notifications Setup (Optional)

All notification channels run in parallel inside `src/lib/notifications.ts` via `Promise.allSettled`. Leave any channel's env vars empty to skip it.

- **Discord**: Server Settings → Integrations → Webhooks → New Webhook → copy URL into `DISCORD_WEBHOOK_URL`.
- **Telegram**: Create a bot with `@BotFather` for `TELEGRAM_BOT_TOKEN`, send the bot a message, and get your chat ID via `getUpdates` for `TELEGRAM_CHAT_ID`.
- **Resend Email**: Verify a sender domain on [Resend](https://resend.com), create an API key, and set `RESEND_API_KEY`, `NOTIFICATION_FROM_EMAIL`, and `NOTIFICATION_TO_EMAIL`.

---

## Customization

Edit [`src/config/site.ts`](src/config/site.ts) to update everything in one place:

- `name`, `creatorName`, `handle`, `role`, `bio`
- `location` (also displayed on `/contact` and `/terms` governing jurisdiction)
- `email` (displayed on `/contact`, `/terms`, `/privacy`, and `/refund`)
- `unit` (`singular`, `plural`, `emoji`, and `prices` in INR/USD)
- `presetUnits` and `limits`
- `socials` (`github`, `x`, `website`)

Remember to replace all placeholder values (`Aarav Sharma`, `@yourhandle`, `hello@example.com`, social URLs) before submitting your site for Razorpay KYC review.

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import it into [Vercel](https://vercel.com) (framework preset: **Next.js**).
3. Add all required environment variables from `.env.example` in **Project Settings → Environment Variables**.
4. Deploy.
5. Run `npm run db:push` once against your production `DATABASE_URL` (if not already pushed).
6. Update your Razorpay webhook URL to `https://<your-production-domain>/api/webhooks/razorpay` and verify delivery logs inside Razorpay Dashboard.

> **Note:** Build succeeds even without `DATABASE_URL` or Razorpay keys configured because database and Razorpay clients initialize lazily and public pages fall back gracefully when unconfigured.

---

## Security Notes

- Client-submitted payment amounts are never trusted; `resolveChargeAmount()` always computes charged amounts on the server.
- Raw webhook bodies are read via `request.text()` before HMAC-SHA256 verification.
- Checkout signatures, webhook signatures, admin passwords, and session tokens are compared using `crypto.timingSafeEqual`.
- Secret environment variables are never prefixed with `NEXT_PUBLIC_`.
- `/admin` never serializes tip rows or emails into unauthenticated HTML responses.
- CSV export neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, carriage return).
