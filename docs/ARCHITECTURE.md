# Architecture

Stack and libraries: see `TECH_STACK.md`.

## The one rule
The browser holds **no env values, no keys and no tokens** (D-048). It talks only to this app.

```
Browser (client pages)
  │  db()  → same-origin /api/sb/rest/v1/...  or  /api/sb/storage/v1/...
  ▼
app/api/sb/[...path]/route.ts   adds apikey + user token from the httpOnly cookie
  ▼
Supabase  → Row Level Security decides what that user may do
```
Auth is **not** reachable through the bridge. Login, sign out and contact changes are server actions.

## Folders
```
proxy.ts                       login guard + rolling 90-day cookie (Next 16 "middleware")
app/login/                     page + server actions (send / verify code)
app/code/                      public page behind the email "Copy code" button (code after #; copies on open or on tap)
app/(app)/inbox/               trip invitations (accept / decline); bell with count on the trip list
components/trip-pdf.tsx        print-only plan page behind "Download PDF" (print dialog -> Save as PDF)
components/account-menu.tsx    avatar button + Menu pop-up in trip headers (My trips, Inbox, Profile, Settings)
components/date-field.tsx      date field: "17 Dec, 2026", opens the calendar on tap, optional clear button
components/plan-files.tsx       file chips + picker for plans (tags on Files, D-075)
components/otp-input.tsx       six-box code field (login, email change)
components/load-failed.tsx     "Try again / Sign out and start fresh" card shown when the profile or a trip cannot load
app/api/reset/                 public GET: deletes login cookies, redirects to /login (used by Start fresh)
app/account-actions.ts         sign out, change email
app/api/sb/[...path]/          database + storage bridge
app/(app)/                     signed-in screens: trips, onboarding, profile, join/[code]
app/(app)/trips/[tripId]/      home, schedule, expenses (+ expenses/balances: who gives whom), packing, files, settings
app/admin/                     separate login; (panel)/ = sidebar dashboard, users, trips, storage; kit.tsx = shadcn-style parts
app/manifest.ts, icon, apple-icon   installable web app
components/                    ui, confirm dialog, avatar, trip context, map, place picker, sortable
lib/                           money, dates, share, files, i18n, theme, back-close, use-live, use-draft
lib/supabase/                  config, server, admin, client
messages/en.json, gu.json      all UI text
supabase/migrations/           SQL, numbered
tests/                         money + database security tests
```

## Auth
- Email code: `signInWithOtp` / `verifyOtp` in server actions. Length 6 (`OTP_LENGTH`).
- Session cookie `tb-auth`: httpOnly, Secure on https, 90 days, renewed **only on page loads** (D-063). The cookie holds the user's own token; the token's content names the Supabase project, so a signed-in user could read that in browser dev tools. No key is in it.
- Invitations are matched to a person by their **verified** email (`my_invites()`), never by anything the browser sends.

## Admin
Username + scrypt hash from env, signed httpOnly cookie (12 h, `/admin` only), 5 wrong tries lock for 15 minutes (per server instance). Every page and action calls `requireAdmin()` before using the service-role client.

## Data and freshness
Screens load on open and reload when the app returns to the foreground or comes online. No realtime. Schedule moves and ticks are optimistic. Each list is also saved on the phone and shown if the connection drops (cleared on the sign-in screen).

## Money
Integer paise. `lib/money.ts` does equal split, balances and "who gives whom". The database function `save_expense` refuses splits that do not add up and checks the payer is a member of the trip (default: the caller); the person who typed it is kept in `created_by`.

## Files
Photos are shrunk on the phone. Path `trip-files/{trip_id}/{uuid}.{ext}` (ASCII); the real name is in `trip_files`. Opened with 5-minute signed links through the bridge. Max 8 MB; over 3 MB goes through `/api/upload` in pieces.

## Writes through the bridge
Non-GET requests must carry this site's `Origin`. Only an allow-list of headers is passed back.
