# Changelog

Every change to this project gets an entry here — features, fixes, refactors, schema, config, dependencies. Newest first.

Format:
```
## YYYY-MM-DD — short title
- Type: feature | fix | refactor | schema | config | docs | deps
- What changed:
- Files / docs touched:
- By: (person or AI agent/model)
```

---

## 2026-12-07 - Trip name on its own row; "Log out" in the menu
- Type: fix, feature
- What changed: D-091. On phones the trip name was squeezed to a few letters. Trip screens now have a top bar with only buttons (back, settings on trip home, theme, language, avatar menu) and the trip name on a full row below. "Sign out" is renamed "Log out" and is also in the avatar menu, with the same question before logging out.
- Files / docs touched: components/ui.tsx, trip-switcher.tsx, account-menu.tsx, log-out.ts (new), app/(app)/profile/page.tsx, messages/*.json, docs/*
- By: Claude Sonnet 5.5

## 2026-12-07 - Longer file labels
- Type: change, schema
- What changed: D-090. A file label can now be 256 characters instead of 80 (input box and database rule). Migration `0010_label_256.sql`.
- Files / docs touched: app/(app)/trips/[tripId]/files/page.tsx, supabase/migrations/0010, tests/db.test.mjs, docs/*, CLAUDE.md
- By: Claude Sonnet 5.5

## 2026-12-07 - Login email shows only the code; no localhost links
- Type: fix, config
- What changed: D-089. The "Copy code" button is removed from the login email and the `/code` page is deleted. The email's localhost address came from the Supabase Site URL setting, now `https://travel.khush.pro`; the new template is pasted into the three Supabase email templates. No hard-coded address of the app is left in the code that redirects anywhere.
- Files / docs touched: supabase/email-templates/login-code.html, app/code (deleted), proxy.ts, docs/*
- By: Claude Sonnet 5.5

## 2026-12-07 - Files: arrange by drag, and search
- Type: feature, schema
- What changed: D-088. Members drag files into their own order (one order for the whole trip, new uploads on top); a search box finds files by label, file name or who uploaded. Dragging and "Delete all files" are hidden while searching. The file picker on a plan follows the same order. Migration `0009_file_order.sql`.
- Files / docs touched: app/(app)/trips/[tripId]/files/page.tsx, schedule/page.tsx, lib/packing.ts, lib/types.ts, messages/*.json, supabase/migrations/0009, tests/db.test.mjs, docs/*
- By: Claude Sonnet 5.5

## 2026-12-07 - Files: labels and in-app preview; tab "Packing list"
- Type: feature, schema, deps
- What changed: D-087. After an upload a pop-up asks for a name for each file (can be skipped); a pencil changes it later; the stored file and its name are unchanged. Files, plan attachments and bills now open in an almost full screen preview inside the app (close button top right, zoom buttons, pinch, Ctrl + wheel) instead of a new tab. New dependency `pdfjs-dist` 6.5.438 (loaded only when a PDF is opened). Migration `0008_file_label.sql` run on Supabase. The bottom tab now says "Packing list".
- Files / docs touched: components/file-preview.tsx (new), app/(app)/trips/[tripId]/files/page.tsx, app/(app)/layout.tsx, expenses/page.tsx, components/plan-files.tsx, components/trip.tsx, lib/files.ts, lib/types.ts, messages/*.json, supabase/migrations/0008, tests/db.test.mjs, package.json, docs/*
- By: Claude Sonnet 5.5

## 2026-12-07 - First git commit
- Type: config
- What changed: whole project committed for the first time, remote `origin` added by the owner, database migrations 0005 to 0007 confirmed present in Supabase. Not pushed or deployed yet.
- Files / docs touched: CHANGELOG.md, docs/PROGRESS.md
- By: Claude Sonnet 5.5

## 2026-12-07 - Same top bar on every trip screen
- Type: feature
- What changed: owner's correction of D-086. Every trip screen now starts exactly like the trip home: back arrow, trip name with the switch arrow, theme, language, menu. The screen's name and its own buttons are in a row below (scrolls away). The pill button is gone. Back goes to the trip home from tab screens, to Expenses from Settlements.
- Files / docs touched: components/ui.tsx, components/trip-switcher.tsx, app/(app)/trips/[tripId]/page.tsx, docs/*
- By: Claude Sonnet 5.5

## 2026-12-07 - Menu rows did nothing
- Type: fix
- What changed: every row of the avatar Menu closed the pop-up without opening its page. Closing on the click removed the pop-up's back-button history entry before the new page had loaded, which cancelled the navigation. Pop-ups full of links (Menu, Switch trip) now use `useLinkMenu`: they close when the new page arrives and their links replace that history entry. Also: "My trips" jumped back into the trip when the app had been opened directly on a trip screen; viewing a trip now counts as the session's first opening (D-082).
- Files / docs touched: lib/back-close.ts, components/account-menu.tsx, components/trip-switcher.tsx, components/trip.tsx
- By: Claude Sonnet 5.5

## 2026-12-07 - Trip switcher on every trip screen
- Type: feature
- What changed: D-086. Plan, Expenses, Settlements, Packing, Files and People screens show a button with the trip name under the header (only with 2+ trips); trip home keeps the arrow on its title. Switching stays on the same screen of the other trip. Switcher moved into its own component.
- Files / docs touched: components/trip-switcher.tsx (new), components/ui.tsx, app/(app)/trips/[tripId]/page.tsx, docs/*
- By: Claude Sonnet 5.5

## 2026-12-07 - "Add to home screen" button
- Type: feature
- What changed: D-085. Button in the avatar Menu and on My profile (replaces the text card there). Android / PC Chrome: opens the browser's install box; iPhone, or Android without an offer: shows three steps. Always shown (owner's choice): when already installed it says so; on PC with no offer it shows one step. One-tap needs https.
- Files / docs touched: components/install.tsx, components/account-menu.tsx, app/(app)/profile/page.tsx, messages/*.json, docs/*
- By: Claude Sonnet 5.5

## 2026-12-07 - Database: migrations 0005 to 0007 applied
- Type: schema
- What changed: ran 0005 (plan files), 0006 (expense without date) and 0007 (packing sections) on the Supabase project, in one transaction, from the SQL editor. Checked by query afterwards. Until now the packing page failed with "Could not find the table public.packing_sections".
- Files / docs touched: docs/PROGRESS.md
- By: Claude Sonnet 5.5

## 2026-12-07 - Packing list: quantity, sections, filter, bulk actions
- Type: feature, schema
- What changed: D-084. Title "Packing list". Optional quantity (numbers, shown as "5 x Socks"). Own sections with one-tap name suggestions, "+" on each section, rename / delete (asks: keep the items or delete them too). Drag items between sections. Press and hold to select several, then move or delete. Pencil on each row to edit. Filter button: sort (My order, A to Z, Packed last) and show (All, Not packed, Packed). Check all, Uncheck all, Delete all. Long names slide instead of wrapping (they wrap when the phone asks for reduced motion). Migration `0007_packing_sections.sql` must be run.
- Files / docs touched: app/(app)/trips/[tripId]/packing/page.tsx, lib/packing.ts, lib/types.ts, components/slide-text.tsx, components/confirm.tsx (optional second action), app/globals.css, messages/*.json, supabase/migrations/0007, tests/packing.test.mjs, tests/db.test.mjs, package.json, docs/*
- By: Claude Sonnet 5.5

## 2026-12-07 - Menu on trip screens
- Type: feature
- What changed: D-083. Every trip screen (home, plan, expenses, packing, files, settings, settlements) now has the person's avatar at the right end of the header (with a count when invitations are waiting). It opens a Menu pop-up: My trips, Inbox (with count), My profile, People and settings of this trip. Before, the only way out of a trip was the back arrow on the trip home page.
- Files / docs touched: components/account-menu.tsx (new), components/ui.tsx, messages/*.json
- By: Claude Sonnet 5.5

## 2026-12-07 - Trip switcher and "open the right trip"
- Type: feature
- What changed: D-082. (1) On the trip home page a **down arrow beside the trip name** (only when the person has 2 or more trips) opens a **Switch trip** pop-up: open trips first, past trips below, the current one ticked, and a "My trips" button. On phones the pop-up comes **down from the top** (new `from="top"` option of `Sheet`); on PC it stays a side panel. (2) The app **remembers the last trip** (per person, in this browser). (3) The first time "My trips" is reached after opening the app or signing in, it jumps to: the remembered trip if it is still open, else the trip that is on now, else the one starting soonest; if every trip is over, it stays on "My trips". The back arrow still reaches "My trips" (only the first visit per session redirects; the flag resets on the sign-in screen). A trip is over when its end date has passed or the creator ended it. New `lib/trips.ts` with tests (`tests/trips.test.mjs`, now part of `npm test`).
- Files / docs touched: lib/trips.ts, tests/trips.test.mjs, package.json, components/ui.tsx, components/trip.tsx, app/(app)/page.tsx, app/(app)/trips/[tripId]/page.tsx, lib/use-live.ts, messages/*.json, docs/*
- By: Claude Sonnet 5.5

## 2026-12-02 - Expenses top card: total at the top left, bigger
- Type: feature
- What changed: the total trip spend (label and amount) is pinned to the top left of the card and the amount is bigger (text-4xl to text-5xl). The Settlements button and Your share stay in the right column.
- Files / docs touched: app/(app)/trips/[tripId]/expenses/page.tsx
- By: Claude Sonnet 5.5

## 2026-12-02 - Expense form and date fields, round 2 (owner's list of 8)
- Type: feature
- What changed: D-081. (1) Type buttons (Food, Transport...) are at the very top of the add / edit expense form. (2) "Who paid?" is now "Paid by". (3) "Divide between" is now "Expense for", with an **Everyone | Select** switch (same look as Equally | Exact amounts): Everyone hides the people, Select shows the person chips as before. (4) "Each person's part" is now "Per person". (5) **Exact amounts are pre-filled**: switching to Exact, changing the amount, switching Everyone/Select or ticking / un-ticking a person re-fills every box with the equal share (to the paisa). (6) The On a day / General switch is gone: the date field has a clear (X) button; empty date = no date (general expense). (7) "Bill photo" is now "Attach photo". (8) The "Who gives whom" button on the top card is now a small **Settlements** button above "Your share" in the same column and width; the sub page is titled Settlements. Dates: every date field in the app (new trip, trip settings, plan, expense) shows **17 Dec, 2026** and opens the calendar on tap, using a new `DateField` (a transparent native date input on top, so the real picker is kept). The owner-only admin panel keeps native date inputs.
- Files / docs touched: components/date-field.tsx (new), lib/dates.ts, app/(app)/page.tsx, trips/[tripId]/{expenses,expenses/balances,schedule,settings}/page.tsx, messages/*.json, docs/*
- By: Claude Sonnet 5.5

## 2026-12-02 - Who gives whom page rebuilt: person-wise bills, partial payments, history
- Type: feature
- What changed: D-080. The sub page `/expenses/balances` now has one drop-down section per person (you first). Inside, one drop-down per other person with the **bill between the two of them** line by line like a bank statement (each expense's share, payments already made, total at the bottom). Each bill has an **amount box** (starts at the full amount, can be any smaller amount) and **Mark as paid**; the top card has **I paid everyone** (settles every bill you owe in one go, after a confirmation). New **Payment history** drop-down: every payment (who gave whom, date, who recorded it) with a delete button (confirmation first) for wrong entries. Anyone in the trip can record or delete a payment. WhatsApp sharing was removed from the expenses screens (text `money.share` removed). New `pairStatement()` in lib/money.ts with a test that each person's bills add up to their balance.
- Files / docs touched: app/(app)/trips/[tripId]/expenses/balances/page.tsx, lib/money.ts, tests/money.test.mjs, messages/*.json, docs/*
- By: Claude Sonnet 5.5

## 2026-12-02 - Expenses: details always shown, only days with expenses, general (no date) expenses, animation
- Type: feature + schema
- What changed: D-079. (1) The "More details" drop-down in the add / edit expense pop-up is gone; type, bill photo and date are always visible. (2) Day chips list only days that have expenses (plus All days). (3) An expense can have **no date**: a switch "On a day / General (no date)" in the form; such expenses (pre-bookings: trains, hotels) show under a **General** chip, sort after dated ones, and appear as "General" in By day. (4) Picking another day slides the chips into view and the list fades in from the side, one card after another (same motion as the Plan page, direction follows the chip order).
- Schema: migration `0006_expense_without_date.sql` makes `expenses.spent_on` nullable. **Must be run in the Supabase SQL editor.** Until then everything works except saving an expense as "General".
- Files / docs touched: app/(app)/trips/[tripId]/expenses/page.tsx, lib/types.ts, messages/*.json, supabase/migrations/0006_expense_without_date.sql, docs/*
- By: Claude Sonnet 5.5

## 2026-12-02 - Expense form: details shown right away
- Type: feature
- What changed: removed the "More details" drop-down in the add / edit expense pop-up; date, type and bill photo are always visible. Unused text `common.moreDetails` removed.
- Files / docs touched: app/(app)/trips/[tripId]/expenses/page.tsx, messages/*.json
- By: Claude Sonnet 5.5

## 2026-12-02 - Expenses page restructure, round 1 (UI round 2, item 4)
- Type: feature
- What changed: D-078. Tab "Money" renamed "Expenses" (Gujarati stays હિસાબ, page title now હિસાબ too). Removed from the Expenses page: the sticky "you have to give" bar, the Who-gives-whom card, the Each-person card and Payments-made. New order: top card (total + your share + "Who gives whom" button), day chips (All days + one per trip day), the transactions list, then By type / By day. Transactions: more space between rows, full titles (no cut-off), bigger amount, "X paid · date", and a pill line: "Added by X" only when someone other than the payer typed it in, plus "Last edited by X". 20 expenses at a time with "Show more expenses"; the day filter is a database query. New sub page `/trips/[id]/expenses/balances` ("Who gives whom") holds the payment list, Mark as paid and Share on WhatsApp (moved from the main page); the Expenses tab stays lit there. Unused texts removed.
- Not done on purpose (owner will detail later): each-person balances and the payments-made history have no screen right now (the data is still stored); deleting a payment is not possible until that screen returns.
- Files / docs touched: app/(app)/trips/[tripId]/expenses/page.tsx, expenses/balances/page.tsx (new), components/trip.tsx, messages/*.json, docs/*
- By: Claude Sonnet 5.5

## 2026-12-02 - Trip home: days instead of plan count
- Type: feature
- What changed: the calendar tile on the trip home now shows the total number of days of the trip (start to end date, stretched by plans outside the dates, same as the Plan page chips) instead of the number of plans. Text key `home.plans` became `home.days`.
- Files / docs touched: app/(app)/trips/[tripId]/page.tsx, messages/*.json
- By: Claude Sonnet 5.5

## 2026-12-02 - Fix: plan timeline progress and dot position
- Type: fix
- What changed: the line was already part-filled at the top of the page and had a stretch left empty at the bottom. The reading point now moves from just under the day chips (top of page) to the bottom of the screen (end of page), so the line is empty at the top and full at the end; the extra bottom space is outside the line. The lit dot was 1px left of the line (stray negative margin), now centred.
- Files / docs touched: app/(app)/trips/[tripId]/schedule/page.tsx
- By: Claude Sonnet 5.5

## 2026-12-02 - Share pop-up: clearer buttons
- Type: feature
- What changed: "Share full schedule" is the primary orange button, "Share this day" stays WhatsApp green, "Download PDF" has a red PDF file icon (generic PDF icon; Adobe's own logo is a trademark).
- Files / docs touched: app/(app)/trips/[tripId]/schedule/page.tsx
- By: Claude Sonnet 5.5

## 2026-12-02 - Close button on every pop-up
- Type: feature
- What changed: every `Sheet` (edit plan, add expense, new trip, email change, share, details, map...) has an X button at the top right. It runs the same close as swiping down, so forms with changes ask "Leave without saving your changes?" first and close right away when nothing changed. New trip and email-change pop-ups now ask too. Swipe-down and tap-outside are unchanged.
- Files / docs touched: components/ui.tsx, app/(app)/page.tsx, app/(app)/profile/page.tsx
- By: Claude Sonnet 5.5

## 2026-12-02 - Maps: two fingers to move on phones
- Type: feature
- What changed: D-077. On touch phones, read-only maps (plan details, day map) no longer capture one-finger swipes, so the page scrolls; pinch still moves and zooms. Place picker unchanged.
- Files / docs touched: components/map.tsx, docs/DECISIONS.md
- By: Claude Sonnet 5.5

## 2026-12-02 - Plan map moved into View details, zoomed out
- Type: feature
- What changed: D-076. Removed the map preview from plan cards (and `components/map-preview.tsx`); the map now shows only in View details at zoom 11 so the city is visible. `MapView` got a `zoom` prop, the `still` mode was removed.
- Files / docs touched: components/map.tsx, components/map-preview.tsx (deleted), app/(app)/trips/[tripId]/schedule/page.tsx, docs/REQUIREMENTS.md, DECISIONS.md, ARCHITECTURE.md
- By: Claude Sonnet 5.5

## 2026-12-02 - Plan page redesign (UI round 2, item 3)
- Type: feature + schema
- What changed: D-075. Time sits above a full-width card on a timeline whose line fills with the scroll and whose dots light up; day chips and each plan's time are sticky (the time sticks just under the chips, whatever height they have). Card shows title, place, a still map preview (only when a place is set; Leaflet loads when the card nears the screen), file chips, and "View details" (modal with all details, a bigger map and notes). Pencil button on the card edits (the card itself no longer opens the editor). One Share button under the day chips opens a pop-up with share day / share full / PDF (the three buttons at the bottom are gone). Changing the day slides the chips smoothly and the cards fade in from the side with a stagger (also on first load). Plans can tag files from the Files section with a note on what each is for (pick from a dropdown or upload a new one, which also lands in Files). WhatsApp text now follows the owner's format (`*Trip*`, `*18 Dec, Fri (Day 1)*`, `- 6 AM = Title (Place)`), no map link. The "Open in Maps" button and `plan.openMaps` text were removed. Fixed: Leaflet's own layers painted over the sticky time (map wrapper now isolated).
- Schema: migration `0005_plan_files.sql` adds `schedule_items.attachments jsonb`. **Must be run in the Supabase SQL editor.** Until then plans save as before, only without file tags.
- Files / docs touched: app/(app)/trips/[tripId]/schedule/page.tsx, components/map-preview.tsx, components/plan-files.tsx, components/map.tsx (still mode), app/globals.css, lib/share.ts, lib/dates.ts, lib/types.ts, messages/*.json, supabase/migrations/0005_plan_files.sql, docs/*
- By: Claude Sonnet 5.5

## 2026-12-02 - Avatars: Thumbs, all random
- Type: feature
- What changed: D-074. Default avatar style changed from Constellation to DiceBear Thumbs (animated). Seed picks face, thumb colour and background colour. `public/avatar-lab.html` deleted. Existing avatar_seed values keep working (they just render in the new style).
- Files / docs touched: components/avatar.tsx, public/avatar-lab.html (deleted), CLAUDE.md, docs/DECISIONS.md, REQUIREMENTS.md, TECH_STACK.md, OPEN_QUESTIONS.md, ROADMAP.md, PROGRESS.md
- By: Claude Sonnet 5.5

## 2026-12-02 - Six-box code entry
- Type: feature
- What changed: new `OtpInput` (one box per digit over one invisible real input, so paste, backspace and one-time-code autofill still work). Used on the login code screen (auto-submits at 6 digits) and the email-change sheet (new + old code).
- Files / docs touched: components/otp-input.tsx, app/login/page.tsx, app/(app)/profile/page.tsx, docs/ARCHITECTURE.md, docs/PROGRESS.md
- By: Claude Sonnet 5.5

## 2026-12-02 - Docs audit before a new session
- Type: docs
- What changed: PROGRESS refreshed (migrations 0001-0004, 9 tests, production test results, pending avatar choice, running servers, outdated setup-guide artifact); ROADMAP, README, OPEN_QUESTIONS, DATA_MODEL cleaned of old "pending member" / WhatsApp / mobile-only wording; CLAUDE.md now lists README.md, AGENTS.md and a "Where things are" table.
- Files / docs touched: CLAUDE.md, README.md, docs/PROGRESS.md, docs/ROADMAP.md, docs/OPEN_QUESTIONS.md, docs/DATA_MODEL.md
- By: Claude Sonnet 5.5

## 2026-12-02 - Try again / Start fresh on load errors
- Type: feature
- What changed: D-073. New `LoadFailed` card (Try again, Sign out and start fresh) used by the profile and trip loaders; new public route `app/api/reset/route.ts` clears login cookies and redirects to `/login`; `proxy.ts` allows `/api/reset`; English + Gujarati texts. Verified on the production build: session gone (bridge 401), saved data cleared, theme kept.
- Files / docs touched: components/load-failed.tsx, components/me.tsx, components/trip.tsx, app/api/reset/route.ts, proxy.ts, messages/*.json, docs/DECISIONS.md, docs/ARCHITECTURE.md
- By: Claude Sonnet 5.5

## 2026-12-02 - Fix: stuck "Something went wrong" after an account is deleted
- Type: fix
- What changed: D-072. A browser still holding a valid login for a deleted account showed the error screen with no way out (profile lookup returned no row). `MeProvider` now signs out and goes to `/login`. Reproduced and verified on the production build.
- Files / docs touched: components/me.tsx, docs/DECISIONS.md, docs/PROGRESS.md
- By: Claude Sonnet 5.5

## 2026-12-02 - Production build check + security headers
- Type: config | docs
- What changed: D-071. Production build tested on the network IP (login over plain http, onboarding, trip, plan with place search, PDF page, 5 MB chunked upload, 9 MB refused, expense RPCs, invitations, admin panel and its pages, signed-out 401 / redirects). `next.config.ts` now sends nosniff, frame-deny, referrer and permissions headers and hides `X-Powered-By`. Test data and the stored test file were removed afterwards.
- Files / docs touched: next.config.ts, docs/DECISIONS.md, docs/PROGRESS.md, docs/SETUP.md
- By: Claude Sonnet 5.5

## 2026-12-02 - Invitations, on-behalf expenses, switches, PDF, email button
- Type: feature | schema
- What changed: D-065..D-070. Migration `0004_invites_and_payer.sql` (run on Supabase): `trip_invites` + `invite_member`, `my_invites`, `trip_pending`, `respond_invite`, `cancel_invite`; `add_member` dropped; `trip_people` / `search_people` without phone; `save_expense(..., p_paid_by)`. New Inbox page and bell; People list shows "Waiting for reply"; expense form "Who paid?" and "Added by"; EN | GJ and sun / moon switches in `components/ui.tsx`; Download PDF (`components/trip-pdf.tsx`, print CSS); email template rounded with one Copy code button (`{{ .SiteURL }}/code#code`), `/code` copies on open.
- Files / docs touched: supabase/migrations/0004*, supabase/email-templates/login-code.html, app/(app)/{inbox,page.tsx,trips/[tripId]/{settings,expenses,schedule}}, app/code, components/{ui,trip-pdf}.tsx, lib/types.ts, messages/*.json, app/globals.css, tests/db.test.mjs, docs/*
- By: Claude Sonnet 5.5

## 2026-12-02 - Remove mobile number / WhatsApp login
- Type: refactor
- What changed: login, profile and add-member now use email only. Deleted `app/api/auth/send-otp`, `lib/phone.ts` (email check moved to `lib/email.ts`), WhatsApp login env vars and feature flag, unused translation keys. `OTP_LENGTH` is now one number. Database untouched (phone columns stay unused).
- Files / docs touched: app/login, app/account-actions.ts, app/(app)/profile, app/(app)/trips/[tripId]/settings, proxy.ts, components/features.tsx, app/layout.tsx, messages/*.json, lib/*, .env.example, CLAUDE.md, docs/* (D-064)
- By: Claude Sonnet 5.5

## 2026-12-01 — Responsive layout, admin dashboard, full test
- Type: feature | fix | docs
- What changed: D-060 to D-063. PC layout (sidebar, columns, side panels); shadcn-style admin with sidebar; email copy button removed; discard prompt; offline saved copy. **Fixed:** back gesture could leave the app when a dialog and sheet closed together; people could be signed out by the cookie renewal (email change, repeat sign-in); leftover sign-in cookies; admin sign-in dark strip. New tests for cookie and origin checks. Test data deleted.
- Files / docs touched: app/, components/, lib/, proxy.ts, supabase/email-templates/, tests/, docs/
- By: Claude (Sonnet 5.5)

## 2026-12-01 — End-to-end browser test and fixes
- Type: fix | schema | docs
- What changed: **Critical:** API had no table privileges (migration 0003). Fixed "Paid {amount}" placeholder, cut-off trip titles, visible day scrollbar, unclear selected options in dark mode, long "add person" button, keep-alive route. Added translation placeholder test; DB test now matches the real project's privileges. Day-button drop target made stable.
- Files / docs touched: supabase/migrations/0003_grants.sql, tests/, app/, components/, messages/, docs/
- By: Claude (Sonnet 5.5)

## 2026-12-01 — Handoff docs
- Type: docs
- What changed: Added `docs/PROGRESS.md` (resume with "continue"); removed stale v1 look from UX_GUIDELINES and other outdated wording.
- Files / docs touched: CLAUDE.md, README.md, docs/
- By: Claude (Sonnet 5.5)

## 2026-12-01 — Login email design and copy-code page
- Type: feature | config | docs
- What changed: D-058. Email template (app colours), `/code` page, templates saved in Supabase, setup guide now covers every env variable.
- Files / docs touched: supabase/email-templates/, app/code/, proxy.ts, docs/
- By: Claude (Sonnet 5.5)

## 2026-12-01 — Domains, 8 MB uploads, 6-digit codes, UX gaps
- Type: feature | config | schema | docs
- What changed: D-054 to D-057. Chunked upload route, migration 0002, local-network/http support, OpenStreetMap links, pull-to-refresh, swipe delete, install hint, Today button, keep-alive, admin amount edit, test-code script, setup guide artifact.
- Files / docs touched: app/, components/, lib/, messages/, supabase/, scripts/, next.config.ts, vercel.json, docs/
- By: Claude (Sonnet 5.5)

## 2026-12-01 — App built (first version)
- Type: feature | schema | config | docs | deps
- What changed: Next.js app with login, trips, schedule, expenses, packing, files, admin; migration `0001_init.sql` installed on Supabase Mumbai; server-only env with `/api/sb` bridge; tests. Fixed during testing: trip deletion with expenses; deleting files after End Trip. Decisions D-047 to D-053. Added `docs/TECH_STACK.md`.
- Files / docs touched: app/, components/, lib/, messages/, supabase/, tests/, scripts/, docs/
- By: Claude (Opus 5.5 planning, Sonnet 5.5 build)

## 2026-12-01 — Project planning & documentation
- Type: docs
- What changed: Requirements finalized through owner interview. Added: My Profile (users edit own name/language), mobile-only (Android + iOS) target, 90-day sessions, DiceBear avatars + own upload, people search by name/email. Mobile-number login evaluated and deferred (D-022). Resolved open questions D-026–D-033: payer always self, End Trip/Reopen, Gujarati QA + no-tofu rule, 10 MB files, own domain, self email change, animated Constellation avatars (DiceBear 11.x), WhatsApp OTP on hold. Then D-034–D-036: WhatsApp OTP confirmed (primary) + email fallback, add people by phone/email/link, masked phone numbers via `search_people` RPC. D-037: working name "Travel Buddy"; added `docs/NAMING.md` (rename checklist). D-038–D-042: UI direction (simple + playful, Motion, no Lenis), plain admin, dark mode, countdown + mascot, fonts. Published the look-lab preview artifact (colour moods × light/dark, playfulness levels, EN/GU). D-043: UI v2 — professional shadcn style, react-icons (Lucide), Sonner, Anek Gujarati + Inter, mascot dropped; look lab updated to v2. D-044: UX-first rules (drag & drop via dnd-kit, sticky elements, optimistic updates, undo toasts, back gesture, etc.). D-045: Coral accent + Lively motion finalized. D-046: dialogs for interactions, toasts passive only; look lab "Mark as paid" now uses a dialog. Created base docs: CLAUDE.md, AGENTS.md, README.md, docs/REQUIREMENTS.md, ARCHITECTURE.md, DATA_MODEL.md, UX_GUIDELINES.md, DECISIONS.md, SETUP.md, ROADMAP.md, OPEN_QUESTIONS.md. No code yet.
- By: Claude (Opus 5.5)
