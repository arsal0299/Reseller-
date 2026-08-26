# Reseller Child Site — v3

## What's new in v3
- **Matches the real mother-site API** — I read your updated mother
  site's actual `api/v1/[...slug].js` and `api/_lib/shared.js` and
  rewrote `api/_lib/tempNumbClient.js` to match exactly: correct error
  shape (`{ message: "..." }`, not `{ error: "..." }`), correct success
  shape (`{ success, services/countries/request/otp/orders }`), and full
  **Server 1-4 support** including Server 4 (MRF SMS), which orders by a
  numeric `countryId` instead of a country code.
- **Admin Number Catalog** now lets you pick a server (1/2/3/4), browse
  that server's live services and countries, and add them to your
  catalog — Server 4 entries store `provider_country_id` automatically.
- **Admin 2FA (TOTP)** — Settings → Security → "Set up 2FA". Works with
  Google Authenticator, Authy, 1Password, etc. Implemented with Node's
  built-in `crypto` module only, no external package. Once enabled,
  admin login requires the password *and* a 6-digit code.
- **"Log out all admin sessions"** — Security page has a button that
  instantly invalidates every admin cookie ever issued (bumps a session
  version stored in the database). Use this if a device or session is
  ever suspected of being compromised.
- **Admin cookie hardened to `SameSite=Strict`** (customer cookie stays
  `Lax`, since customers may arrive via external links). This blocks
  cross-site cookie replay against admin endpoints outright.
- **Security headers** added via `vercel.json`: `X-Frame-Options: DENY`
  (clickjacking), `X-Content-Type-Options: nosniff`, HSTS,
  `Referrer-Policy`, `Permissions-Policy`, `noindex` on `/admin/*`, and
  `Cache-Control: no-store` on all `/api/*` responses.
- **"Created by Mr.Arsalan"** footer on every public-facing page
  (login, register, forgot/reset password, and the customer app shell).

A standalone reseller website that fulfills orders through Temp-Numb using
**one** stored API key (yours), while its own customers only ever see this
site — their own login, their own wallet, their own retail prices.

## Stack
Vite + React + TypeScript (frontend) · Vercel serverless functions in
`/api` (backend) · Supabase/Postgres (database) · Tailwind v4.

## Setup

1. **Database**: create a Supabase project, run `db/schema.sql` in the SQL
   editor.
2. **Env vars** (Vercel project settings, or `.env` locally — see
   `.env.example`):
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `RESELLER_KEY_ENCRYPTION_SECRET` — generate with
     `openssl rand -hex 32`
   - `JWT_SECRET` — any long random string
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD` — your admin login (single owner,
     no admin user table needed)
3. **Install & run**:
   ```
   npm install
   npm run dev        # frontend, localhost:5173
   vercel dev          # serves /api locally alongside it (or use `npm run functions:serve` if you set up Netlify instead)
   ```
4. Visit `/admin/login`, sign in, go to **Settings**, paste your Temp-Numb
   API key (`nma_live_...`). It's encrypted before it touches the database
   and is never sent back to any browser afterward.
5. Go to **Admin → Security** and set up 2FA (strongly recommended).
6. Go to **Admin → Number Catalog** / **SMM Catalog**, pick a server
   (1-4) at the top, pull in services from Temp-Numb, set your retail
   prices, enable the ones you want to sell.
7. Customers register at `/register` and can start buying once you've
   enabled at least one service and they've topped up (or you've credited
   them manually from **Admin → Users**).

## What's new in v2
- **Atomic order placement/refund**: `db/schema.sql` now has Postgres
  functions `place_number_order`, `refund_number_order`,
  `place_smm_order`, `refund_smm_order`. The balance check, deduction,
  and order-row insert all happen inside one database transaction (with
  `select ... for update` locking the customer row), so two concurrent
  requests from the same customer can no longer both pass the balance
  check before either one deducts. `api/orders.js`, `api/smm-orders.js`,
  and `api/orders-release.js` now call these instead of doing separate
  read-then-write calls.
- **Rate limiting on auth endpoints**: `api/_lib/rateLimit.js` tracks
  attempts per IP in a new `auth_attempts` table. Applied to customer
  login, customer register, forgot-password, and admin login — max 8
  attempts per 15 minutes per endpoint per IP, then a 429 response.
- **Profile page** (`/app/profile`): logged-in customers can now update
  their display name and change their password (requires current
  password) without going through the forgot-password email flow.

## What's implemented
- Customer auth (register/login/logout) — bcrypt + JWT in an HttpOnly cookie
- **Forgot / reset password** — `/forgot-password` and `/reset-password`
  pages, token emailed via a pluggable `api/_lib/email.js` (Resend by
  default; if `RESEND_API_KEY` isn't set, the reset link is logged to the
  server console instead, for local dev)
- **Profile page** — change display name and password while logged in
- Admin auth — single owner login via env-var credentials, separate JWT cookie
- Admin: Settings (encrypted API key), Number Catalog, SMM Catalog, Orders,
  SMM Orders, Users (ban/unban, manual balance adjustment), Announcements,
  Wallet (see note below)
- Customer: Dashboard, Buy Numbers, SMM Panel, Order History with OTP
  polling + release/refund, Wallet with top-up request, Profile
- Every Temp-Numb call goes through `api/_lib/tempNumbClient.js`, the only
  file that ever decrypts and uses your key. Every call is logged to
  `provider_api_log`.
- **Atomic** balance check → deduct → call Temp-Numb → refund-on-failure
  sequencing on both number orders and SMM orders (see "What's new in v2").
- **Rate limiting** on login, register, forgot-password, admin login.
- Reseller's own insufficient-balance handling: if a Temp-Numb call fails
  because *your* Temp-Numb wallet is empty, the child-site customer never
  sees that — they get a generic "This service is temporarily under
  maintenance. Please try again later." message (and their child-site
  wallet is refunded automatically). Behind the scenes, `reseller_settings`
  gets a `low_balance_alert = true` flag, and the admin panel shows a red
  banner ("Top up & clear") linking straight to Admin → Wallet. The banner
  clears itself once you submit a new balance figure there.

## How the "insufficient balance" detection works (read this before going live)
Temp-Numb's documented API doesn't specify an exact error shape for "this
reseller's wallet is empty." `tempNumbClient.js` currently guesses based on:
- HTTP status `402`, or
- the error message containing words like "insufficient", "low balance",
  "top up", "wallet...empty", etc (see the regex in `callTempNumb`).

Once you have a live key, place a request when your Temp-Numb balance is
genuinely at zero, check what `provider_api_log` recorded for that call,
and adjust the detection regex/status code in `api/_lib/tempNumbClient.js`
to match Temp-Numb's real response exactly — otherwise a real insufficient-
balance failure might get shown to customers as a generic order-failed
error instead of the "under maintenance" message, or (less likely) an
unrelated error might get mislabeled as a balance issue.

## Known gaps to close before going live
1. **Reseller wallet balance display**: Temp-Numb's documented API has no
   "my balance" endpoint, so `Admin → Wallet` is a manually-synced number,
   not live. The low-balance *alert* (banner) is automatic and reactive —
   it fires the moment a real order fails — but there's no proactive
   live number until Temp-Numb exposes a balance endpoint.
2. **Provider response shapes are assumed**: I mapped `GET /services`,
   `GET /smm/services`, `POST /request_number`, and `POST /smm/order`
   responses based on field names implied by your spec
   (`service`, `country`, `price`, `id`/`request_id`, `number`/`phone_number`,
   etc). Once you've got a live key, check the actual JSON Temp-Numb
   returns and adjust the field references in `api/_lib/tempNumbClient.js`
   and the two admin catalog pages if they differ. Same applies to the
   insufficient-balance detection — see the section above.
3. **Payments**: top-up is manual-request-then-admin-approves. Swap
   `api/wallet-topup.js` for a real payment gateway webhook later — the
   ledger (`wallet_transactions`) shape doesn't need to change.
4. **No email verification on signup.** Anyone can register with an email
   they don't own. Rate limiting is in place, but verification isn't.
5. **Rate limiting is IP-based and best-effort**, using a Postgres table
   rather than a dedicated rate-limiting service — fine at small scale,
   but on serverless with many concurrent cold starts behind different
   edge IPs (or a shared NAT/proxy), it's not as precise as something
   like Upstash Ratelimit. Good enough to stop casual brute-forcing, not
   a substitute for a WAF if this ever gets targeted seriously.

## Security notes
- The API key never reaches the browser: it's encrypted at rest, decrypted
  only inside `tempNumbClient.js` on the server, and every route that
  calls Temp-Numb runs server-side (`/api/*`).
- Customer and admin sessions use separate HttpOnly, SameSite=Lax cookies.
- All provider calls are logged with request + response bodies in
  `provider_api_log` for support/dispute purposes.
