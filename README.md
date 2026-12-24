# Buy Me a Chai

A friendly, **Buy Me a Coffee**–style multi-creator support platform built with Next.js 15, Drizzle ORM (PostgreSQL / Supabase), Supabase Storage, Tailwind CSS v4, Google OAuth, and Razorpay Standard Checkout.

Anyone — creators, writers, artists, teachers, builders, or storytellers — can sign in with Google, claim a `/username` page, upload a custom avatar and banner, and start collecting voluntary support in under a minute. No account is required for supporters.

![Buy Me a Chai Creator Dashboard](docs/screenshots/dashboard.jpg)

---

## Features

- **Multi-creator pages (`/[username]`)** — Clean cover banner, overlapping avatar (with smart Title Case display names), supporter count, bio, social links, and a clutter-free supporter wall.
- **Simple Buy Me a Coffee–style support card** — Inline `☕ × [1] [3] [5] [qty]` selector, optional name, optional message, and a single bold **Support ₹X** button. Supports UPI, Indian debit/credit cards, and netbanking via Razorpay (with optional USD support when enabled).
- **Warm masala-chai design & dark mode** — Masala-chai caramel (`#A8541A`) accent on crisp milk-white/cream surfaces (`#FFFFFF` / `#FBF5EC`), plus warm espresso dark mode (`#14100D` / `#1E1813`) with an accessible theme toggle.
- **Creator onboarding & dashboard (`/onboarding`, `/dashboard`)** — Claim a unique username with live availability checking, copy your shareable link, inspect supporter notes, track gross/net/available balances, and save UPI/bank payout details.
- **Custom avatars & banners (Supabase Storage)** — Upload JPG, PNG, or WebP images right from `/onboarding`, `/dashboard`, or directly on your own `/[username]` banner:
  - Profile pictures (max 5 MB input) auto center-crop & resize to **`400 × 400 px`** WebP/JPEG (`creator-media/avatars/...`) with `referrerPolicy="no-referrer"` and automatic chai-initials fallback (`CreatorAvatar`).
  - Page banners (max 10 MB input) auto center-crop & resize to **`1600 × 400 px`** WebP/JPEG (`creator-media/banners/...`) with banner color swatches as the fallback.
- **Lightweight Google OAuth (multi-provider ready)** — Built-in OAuth 2.0 flow with HTTP-only HMAC-signed cookies and an `auth_identities` table designed for future GitHub OAuth auto-linking by verified email. `avatar_source` (`"default" | "oauth" | "upload"`) ensures custom uploads and removals are never overwritten by OAuth re-logins.
- **Platform Razorpay account + creator balance ledger** — Collects payments centrally through your platform Razorpay account, verifies checkout callbacks (`/api/payments/verify`) and raw-body webhooks (`/api/webhooks/razorpay`) with HMAC-SHA256 + `crypto.timingSafeEqual`, deduplicates notifications atomically, and tracks per-creator gross, platform fee (`PLATFORM_FEE_PERCENT`, defaults to `0%`), net, and paid-out balances.
- **Platform `/admin` dashboard** — Password-protected (`ADMIN_PASSWORD`) operator dashboard with tip moderation (hide/show/delete), formula-safe RFC-4180 CSV export, and a **Creators & Payouts** tab to view creator balances/UPI IDs and record payouts.
- **Razorpay KYC policy pages** — Pre-built `/about`, `/contact`, `/terms`, `/privacy`, and `/refund` pages linked discreetly in the footer.

---

## Architecture Overview

```text
Landing Page (/)                 Claim username bar + 3-step explainer + creator showcase
  │
  ├─ Google Sign-In (/login)     /api/auth/google → /api/auth/google/callback
  │                              findOrCreateCreatorFromOAuth() + auth_identities table
  │                              Sets HTTP-only HMAC cookie (chai_creator_session)
  │
  ├─ Onboarding (/onboarding)    Username check, avatar upload, bio, chai price, banner color
  │
  ├─ Creator Dashboard (/dashboard)
  │    ├─ Supporters             Paid tips & notes for the signed-in creator
  │    ├─ Payouts & UPI          Balance ledger, UPI ID, payout history
  │    └─ Page settings          Avatar (400×400), banner (1600×400), colors, socials
  │
  ├─ Public Creator Page (/[username])
  │    ├─ Editable inline banner (visible only to page owner)
  │    ├─ POST /api/payments/create-order  → Server computes price & fee breakdown
  │    ├─ Razorpay Standard Checkout       → UPI / Cards / Netbanking
  │    ├─ POST /api/payments/verify        → HMAC check + idempotent capture + notify
  │    └─ POST /api/webhooks/razorpay      → Raw-body HMAC check + idempotent capture
  │
  └─ Platform Admin (/admin)     Password-protected tips moderation, CSV export & payouts
```

### Key files

| Path | Responsibility |
| --- | --- |
| `src/config/site.ts` | Brand config, reserved usernames, unit limits, cover color presets, fee/USD helpers |
| `src/db/schema.ts` | PostgreSQL schema: `creators`, `auth_identities`, `tips`, `payouts` |
| `src/db/index.ts` | Lazy Drizzle client tuned for Supabase PgBouncer transaction poolers (`prepare: false`) |
| `src/lib/creator-auth.ts` | Google OAuth 2.0, HMAC session cookies, `findOrCreateCreatorFromOAuth()`, React `cache()` |
| `src/lib/creators-service.ts` | Public creator lookups, featured creators, ledger calculations, admin payout helpers |
| `src/lib/tips-service.ts` | Public/admin tip queries, idempotent payment capture, single-fire notification claiming |
| `src/lib/supabase-storage.ts` | Lightweight Supabase Storage REST client (auto-creates public `creator-media` bucket) |
| `src/lib/image-resize.ts` | Client-side center-crop & WebP/JPEG resizer (`400×400` avatars, `1600×400` banners) |
| `src/lib/razorpay.ts` | Lazy Razorpay SDK client, amount resolution, timing-safe HMAC verification |
| `src/lib/notifications.ts` | Optional parallel Discord, Telegram, and Resend email alerts |
| `src/lib/auth.ts` | Timing-safe password check and HMAC session cookies for `/admin` |
| `src/components/CreatorAvatar.tsx` | Safe avatar component with `referrerPolicy="no-referrer"` and chai-initials fallback |
| `src/components/CreatorBanner.tsx` | Banner component with inline owner upload/remove controls and color fallback |
| `src/components/TipForm.tsx` | Simplified Buy Me a Coffee–style checkout card |

---

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Core variables:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string — for Supabase, prefer the **Transaction pooler** URL (port `6543`) for IPv4 compatibility |
| `SUPABASE_URL` | Your Supabase project URL (`https://<ref>.supabase.co`) for media storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Secret (`sb_secret_...`) or legacy `service_role` key (server-side only — **never** prefix with `NEXT_PUBLIC_`) |
| `GOOGLE_CLIENT_ID` | Google OAuth Web Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Web Client Secret |
| `RAZORPAY_KEY_ID` | Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Same Key ID exposed to Razorpay Checkout in the browser |
| `RAZORPAY_KEY_SECRET` | Razorpay Key Secret (server-side only) |
| `RAZORPAY_WEBHOOK_SECRET` | Secret string configured on your Razorpay webhook endpoint |
| `ADMIN_PASSWORD` | Password for platform `/admin` sign-in |
| `SESSION_SECRET` | Random 32-byte hex string used to sign session & OAuth state cookies (`openssl rand -hex 32`) |

Optional variables:

| Variable | Default | Description |
| --- | --- | --- |
| `PLATFORM_FEE_PERCENT` | `0` | Platform fee percentage deducted in creator ledger (0–30%) |
| `RAZORPAY_ENABLE_USD` | `false` | Set to `true` only after Razorpay activates international USD payments |
| `USD_TO_INR_RATE` | `85` | Conversion rate used when USD is enabled/converted |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical public URL (used for OAuth callback, share links, OpenGraph) |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | `hello@example.com` | Platform support contact email shown on policy pages |
| `DISCORD_WEBHOOK_URL` | — | Optional Discord channel webhook for tip alerts |
| `TELEGRAM_BOT_TOKEN` | — | Optional Telegram bot token for tip alerts |
| `TELEGRAM_CHAT_ID` | — | Optional Telegram chat ID for tip alerts |
| `RESEND_API_KEY` | — | Optional Resend API key for email alerts |
| `NOTIFICATION_FROM_EMAIL` | — | Verified Resend sender (quote if containing `<...>`) |
| `NOTIFICATION_TO_EMAIL` | — | Alert recipient inbox |

> **Tip:** In `.env`, avoid spaces after `=` and wrap values containing `<` or `>` in double quotes (e.g. `"Buy Me a Chai <tips@yourdomain.com>"`).

### 3. Push the database schema

Create the `creators`, `auth_identities`, `tips`, and `payouts` tables in PostgreSQL:

```bash
npm run db:push
```

### 4. Configure Google OAuth

1. In [Google Cloud Console](https://console.cloud.google.com), create a project and configure the **Google Auth Platform / OAuth Consent Screen** (add your Gmail under **Test users** while in Testing mode).
2. Create an **OAuth client ID** of type **Web application**:
   - **Authorized JavaScript origins:** `http://localhost:3000`
   - **Authorized redirect URIs:** `http://localhost:3000/api/auth/google/callback`
3. Paste the Client ID and Secret into `.env`. (For production, add your live domain's origin and callback URI and publish the OAuth app.)

### 5. Configure Razorpay (Test Mode first)

1. Sign up at [dashboard.razorpay.com](https://dashboard.razorpay.com) and switch to **Test Mode**.
2. Under **Settings → API Keys**, click **Generate Test Key** and paste the Key ID into both `RAZORPAY_KEY_ID` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`, and the secret into `RAZORPAY_KEY_SECRET`.
3. Generate `RAZORPAY_WEBHOOK_SECRET` with `openssl rand -hex 24`. Once deployed (or tunneled via `ngrok` / `cloudflared`), add a webhook pointing to `https://your-domain.com/api/webhooks/razorpay` for events `payment.captured`, `order.paid`, and `payment.failed`.

### 6. Run locally

```bash
npm run dev
```

- Landing page: `http://localhost:3000`
- Sign in / create page: `http://localhost:3000/login`
- Creator dashboard: `http://localhost:3000/dashboard`
- Platform admin: `http://localhost:3000/admin`

Useful scripts:

- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint check
- `npm run build` — Production build check
- `npm run db:generate` — Generate SQL migrations
- `npm run db:push` — Push schema to Postgres

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import it into [Vercel](https://vercel.com) (framework preset: **Next.js**).
3. Add all environment variables from `.env.example` with your production `NEXT_PUBLIC_SITE_URL`.
4. Add `https://<your-domain>/api/auth/google/callback` to your Google OAuth client and `https://<your-domain>/api/webhooks/razorpay` to your Razorpay webhooks.
5. Push your schema to your production database (`npm run db:push`).

---

## Security Notes

- Client-submitted payment amounts for chai units are never trusted — `create-order` derives the charge directly from the creator's saved `unitPriceInr` on the server.
- Raw webhook bodies are read via `request.text()` before HMAC-SHA256 verification.
- Checkout signatures, webhook signatures, admin passwords, session tokens, and OAuth states are verified using `crypto.timingSafeEqual`.
- Uploaded media is MIME-checked, size-limited, center-cropped, and stored outside the database in Supabase Storage; previous files are automatically removed on replace/delete.
- Secret keys (`SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`) are strictly server-side.
- CSV export neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, carriage return).
