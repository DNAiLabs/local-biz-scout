# Local Biz Scout (v2, Next.js)

A private tool for finding local businesses that need a website, building them a site (3 options to show side by side), and tracking outreach. Everything runs on free services. You don't need API keys or a credit card.

> The old Streamlit prototype lives in [`/legacy`](legacy/) and is not part of the app.

## What it does

**Private dashboard (`/dashboard`, one password)**
- **Today**: a few New leads to contact today, spread across categories (barber, auto, smoke/vape/hookah, food truck, gym/boxing, bar…), plus follow-ups due or overdue.
- **Find leads**: area + niche → OpenStreetMap (Nominatim + Overpass, free). Shows name, address, phone, a **NO WEBSITE** flag, and a **Cash only** flag (suggested from the listing; you can edit it). Filters for "no website only" and "cash only". One click saves a lead.
- **Leads**: status (New / Contacted / Interested / Sold / Not interested), category, cash-only flag, notes, follow-up date, a pitch script with the business name and link filled in, and copy-link buttons.
- **Playbooks**: rules per industry (barber, salon, auto repair, body shop, plumbing/HVAC, landscaping, restaurant, smoke/vape/hookah storefront, general). Each one sets which modules make sense, 3 packages (Starter / Pro / Premium), which package to recommend and why, the owner tools, and suggested automations.
- **Sites**: one click per lead generates 3 site options. The editor has a live preview, plus per-business feature switches: booking, pay button, reviews, punch card (optional add-on, **off by default**), install as phone app, and chat assistant.

**Client sites (public)**
| URL | What |
|---|---|
| `/p/<slug>` | The site (default option). `?v=a`, `?v=b`, `?v=c` show each option |
| `/p/<slug>/options` | Side-by-side comparison of the 3 options to send the owner |
| `/p/<slug>/team`, `/p/<slug>/team/<member>` | Team page with live "On now / Off today" status, and a page per barber/stylist with bio, specialties, weekly schedule, and a Book button |
| `/p/<slug>/gallery` | Gallery + customer photo submissions (owner approves) |
| `/p/<slug>/book` | Booking / quote / reservation request form |
| `/p/<slug>/checkin` | Digital punch card (only when switched on) |
| `/p/<slug>/app` | Quick home the installed phone app opens on (Book, Check in, Pay, Reviews…) |
| `/p/<slug>/admin` | **Owner app**, protected by that site's PIN: bookings, photo and review approval, prices, team schedules, hours, deals, punch cards, auto-messages |
| `/work` | Your portfolio (sites marked "Show in portfolio") |

Every site includes photos, reviews (with a "Leave a review" form, plus Google/Yelp buttons), and booking or quote requests. Each of those can be switched off per business.

**Payments**: there are no payment SDKs and card data never touches our site. Paste the shop's own Square/Stripe Payment Link, Cash App, Venmo, or Zelle in the editor's Payments tab to turn the button on. Sample sites show a labeled placeholder.

**Chat assistant**: a free FAQ bot (`lib/chat.ts`) that answers only from the business's own data (hours, address, services/prices, booking, pay, punch card, team). Anything it doesn't know gets "call/text the shop". It never makes up an answer.

**Phone app (PWA)**: each business gets its own manifest (name, icon generated from its initials, theme color, start URL `/p/<slug>/app`), a service worker for basic offline use, and an "Add to home screen" prompt with iPhone and Android steps.

## Run it locally

```bash
npm install
cp .env.example .env.local     # set ADMIN_PASSWORD
npm run dev                    # http://localhost:3000  → redirects to login
```

Local data is saved to `data/db.json` (git-ignored).

## Deploy on Vercel (free Hobby plan)

1. Go to vercel.com → **Add New → Project** → import `DNAiLabs/local-biz-scout` and pick the `v2-nextjs` branch (or merge it into `main` first).
2. Framework preset: **Next.js** (auto-detected). Leave the build settings at their defaults.
3. **Environment Variables**: add `ADMIN_PASSWORD` (pick a strong one).
4. **Storage, strongly recommended** (so leads, bookings, reviews, and punch cards are saved): Project → **Storage** → **Create / Marketplace → Upstash (Redis)** → free plan → connect it to the project. Vercel adds `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `_TOKEN`) for you. The app detects them automatically.
5. **Redeploy** after adding the env vars. Then open `https://<your-app>.vercel.app` and sign in.
6. Optional: set `NEXT_PUBLIC_SITE_URL=https://<your-app>.vercel.app` so copied links and QR posters use your real domain, and `CONTACT_EMAIL` so OpenStreetMap knows who's calling.

## Storage (pick one)

All storage goes through one interface (`lib/store/adapter.ts`). To switch, change the env vars. You don't need to change any code.

| Adapter | When | Saves? |
|---|---|---|
| **file** (`data/db.json`) | Default for `npm run dev` | Yes, locally. On Vercel it falls back to `/tmp`, which gets wiped, so you'll see a warning banner |
| **upstash** | Vercel + free Upstash Redis (auto-detected from env) | Yes. **Use this in production** |
| **content** (read-only) | `STORAGE_ADAPTER=content`, or nothing set up yet | Reads committed JSON only |

**Committed sites (no DB needed for public pages):** any `content/sites/<slug>.json` file renders at `/p/<slug>`, even with no database. In the editor, go to Publish → **Download site JSON** and commit the file. The PIN, counter code, bookings, and members are stripped out, so it's safe in a public repo. Seed leads live in `content/leads/`. Database copies override committed files with the same slug once you edit them.

**What needs the free DB turned on (Upstash) on Vercel:** saving leads, editing sites, booking requests, new reviews, customer photos, punch card check-ins, and owner-app changes. Without it, public sample pages still render from committed JSON, but forms say they can't save yet.

`Vercel Postgres/Neon` or `Supabase` can be added later as another adapter that implements the same `StorageAdapter` interface.

## Env vars

| Var | Required | What |
|---|---|---|
| `ADMIN_PASSWORD` | **yes** | Password for `/dashboard` |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN`) | recommended on Vercel | Free Upstash Redis storage |
| `STORAGE_ADAPTER` | no | Force `file` / `upstash` / `content` |
| `NEXT_PUBLIC_SITE_URL` | no | Public URL used in copied links and QR posters |
| `CONTACT_EMAIL` | no | Sent in the User-Agent to OpenStreetMap |

## Punch card (optional add-on)

Off by default for every business. Switch it on from the lead page ("Optional add-on: digital punch card") or the editor under Basics → Features. A customer checks in with their phone number. A punch only counts with the shop's **counter code** (set or rotate it in the Loyalty tab; print the QR poster at `/dashboard/sites/<slug>/qr`). Without the code, the check-in waits for the owner to confirm. Limit: one punch per 12 hours. Only phone numbers are stored. Use "Redeem reward" to reset a full card.

## Stubbed / next steps

- **Auto-messages** (booking confirmations, reminders, review requests) are queued in each site's outbox and shown in the owner app, but **not sent**. Next step: a free or low-cost SMS/email sender that empties the outbox.
- **Photo uploads** are link-only (paste an image URL). Next step: implement `MediaAdapter.putImage` (`lib/store/media.ts`) with Vercel Blob or Supabase Storage.
- **AI chat**: `lib/chat.ts` defines a `ChatEngine` interface. Next step: add `/api/public/sites/[slug]/chat` that uses an AI key from env when present and falls back to the FAQ engine.
- Rate limiting is in-memory per server instance (fine for a first pass).

## Data sources

Business data © OpenStreetMap contributors (ODbL). Demo photos in `public/img` were AI-generated placeholders made for this project. Sample prices, reviews, and schedules on concept sites are clearly labeled as samples.
