# Naming Registry

Working name: **Travel Buddy** (slug `travel-buddy`). **Temporary** — the final name is not chosen yet (D-037).

Purpose: list **every place the app name appears**, so a rename is a checklist, not a search.

## Rules

1. **One source in code:** the display name lives in `messages/en.json` → `app.name` and `messages/gu.json` → `app.name`. The slug and short name live in one constant (`lib/app-config.ts`: `APP_NAME`, `APP_SHORT_NAME`, `APP_SLUG`). All code reads from these. Never hard-code the name in components.
2. **Anyone who adds a new place where the name appears adds a row below** (and a CHANGELOG entry). Same rule as other docs — see CLAUDE.md.
3. On rename: work through the table top to bottom, tick each row, then add a `DECISIONS.md` entry + CHANGELOG entry.

## Where the name is used

Status: ✅ exists now · 🔜 planned (created during build)

### In the repo

| # | Place | Value now | Status | Notes |
|---|---|---|---|---|
| 1 | `README.md` heading | Travel Buddy | ✅ | |
| 2 | `CLAUDE.md` heading | Travel Buddy | ✅ | |
| 3 | This file | Travel Buddy / travel-buddy | ✅ | |
| 4 | Project folder | `E:\personal-projects\travel-buddy` | ✅ | Optional rename; local only |
| 5 | `package.json` → `name` | `travel-buddy` | 🔜 | lowercase slug |
| 6 | `lib/app-config.ts` → `APP_NAME`, `APP_SHORT_NAME`, `APP_SLUG` | | 🔜 | **single code source** |
| 7 | `messages/en.json` / `gu.json` → `app.name` | | 🔜 | Gujarati spelling too |
| 8 | Next.js `metadata.title` / `<title>` | via #6 | 🔜 | |
| 9 | PWA `manifest` → `name`, `short_name` | via #6 | 🔜 | `short_name` ≤ 12 chars (home-screen label). **Already-installed phones keep the old name/icon until reinstalled** |
| 10 | App icons / favicon / splash | | 🔜 | If the icon contains the name or letter |
| 11 | WhatsApp share texts (footer like "— sent from Travel Buddy") | via #7 | 🔜 | |
| 12 | Admin panel title | via #6 | 🔜 | |

### Outside the repo (dashboards / services)

| # | Place | Status | Notes |
|---|---|---|---|
| 12b | Domains `travel.khush.pro`, `travel.idestinytechlab.com` (`next.config.ts`) | ✅ | |
| 13 | GitHub repo name | 🔜 | Rename keeps redirects |
| 14 | Vercel project name | 🔜 | Changes the default `*.vercel.app` URL |
| 15 | Domain / subdomain | 🔜 | Chosen after the final name. Update Supabase Auth → URL config (Site URL, redirect URLs) + Send SMS hook URL |
| 16 | Supabase project name | 🔜 | Cosmetic only |
| 17b | `supabase/email-templates/login-code.html` header ("TRAVEL BUDDY"), also pasted into 3 Supabase templates | ✅ | |
| 17a | Brevo sender name | 🔜 | |
| 17 | Supabase email templates (OTP email subject/body) | 🔜 | e.g. "Your Travel Buddy login code" |
| 18 | Brevo sender address (`login@<domain>`) | 🔜 | Domain re-verification if the domain changes |
| 19 | **WhatsApp OTP template text (Meta)** | 🔜 | ⚠️ If the template mentions the app name, changing it needs **Meta re-approval** (can take hours–days). Prefer a template **without** the app name |
| 20 | WhatsApp Business display name | 🔜 | Friend's account — probably not ours to change |
| 21 | Google Fonts / DiceBear | — | No name used |

## Rename log

| Date | Old | New | By |
|---|---|---|---|
| — | — | — | — |
