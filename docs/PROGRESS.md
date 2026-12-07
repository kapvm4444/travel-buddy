# Progress and handoff — READ THIS TO RESUME

**If the user says "continue", "do continue and complete everything", or similar:**
read `CLAUDE.md`, then this file, then do **Next actions** from the top. Do not re-ask things listed under "Already decided".

**Keep this file current.** After each piece of work, update Current state, Next actions and Last updated, in the same change.

Last updated: 2026-12-07

## Current state in one line
**2026-12-07:** migrations 0001 to 0007 are all run (checked; older "must run" notes below are done). First git commit made; next: push, then deploy on Vercel.

**Base project complete, tested in desktop Chrome and in the production build** (`npm run build` + `npm start` on the LAN IP, 2026-12-02). Email code is the only login (D-064). Left: real phones, deploy, first git commit.

## UI round 2 (owner's small changes, started 2026-12-02)
15. Trip header split into two rows and "Log out" added to the avatar menu (D-091). Check on a real phone after deploy.
14. File label limit raised to 256 (D-090); migration 0010 run on Supabase 2026-12-07.
13. Files page: drag to arrange + search (D-088) done; migration 0009 run; tested in desktop Chrome (order kept after reload; search by label, file name, uploader). Two dummy test files are in "Lonavala Weekend" again; delete after checking. Drag by touch not yet checked on a real phone.
12. Files page: labels + in-app preview done (D-087), tested in desktop Chrome with a 5-page PDF and an image; migration 0008 run. Two test files left in "Lonavala Weekend" (ABC1257.pdf, IMG_8841.png) for the owner's phone check; delete afterwards. **Still to check on a real phone:** pinch zoom, PDF preview on iPhone and Android, packing list gestures.
11. Trip switcher now on every trip screen (D-086).
10. Packing list v2 checked by owner ("looks good"). "Add to home screen" button built (D-085); one-tap install can only be tested on https after deploy, iPhone steps on a real iPhone. **Next: Files page changes (ask).**
9. Packing list v2 (D-084) built, tests / typecheck / lint / build pass. Migration 0007 run on Supabase 2026-12-07; page loads. Behaviour not yet checked on a phone. **Next: owner checks it, then the Files page changes (not discussed yet, ask).**
1. Done: six-box code entry (`components/otp-input.tsx`), login + email change. Not yet checked in a browser at 390px / PC.
5. Migrations 0005 and 0006 run on Supabase 2026-12-07 (checked by query).
8. Trip switcher + open-the-right-trip (D-082) done. Demo trip #2 "Lonavala Weekend" (id 7e51784d-25e5-4fac-a8f9-2c5879472dab, 6-9 Dec 2026, 14 plans, members Khush/Meera/Papa/Priya, kapvm4444 invited, **no expenses on purpose** so the owner can test expenses from scratch). Dev server now on port 3001.
7. **Wallet / deposit feature: discussion only, nothing built.** Plan page: https://claude.ai/artifact/MKpjZkrkg7jwJYCJ76WLZV (decisions so far are in the artifact).
6. Who gives whom page rebuilt (D-080): person bills, partial payments, I paid everyone, history with delete, share removed. Waiting for owner and friend feedback.
4. In progress: Expenses page v2 (D-078), round 1 done (restructure, sub page, paging, day chips). Owner will verify and send round 2 (Splitwise-style improvements, each-person screen, payments history). Also done: close X on every pop-up, share pop-up buttons, trip home counts days.
3. Done: plan page v2 (D-075) - timeline, sticky, map preview, details modal, pencil, share pop-up, animations, file tags, WhatsApp format. Plan page checked on PC; phone check by owner pending.
2. Done: avatar style = DiceBear Thumbs, animated, random face + colours (D-074); lab page deleted.

## Demo trip for UI testing (created 2026-12-02, delete when done)
"Goa Getaway", 18-24 Dec 2026, id `498bafee-eabb-41e9-917a-748da1b060ec`: 29 plans over 7 days (with map places), 10 expenses (one exact split) + 1 settlement, 6 files (4 PDF, 2 bill images), packing lists for Khush and Meera. Members: Khush (+test1, creator), Meera (+test2), Papa (+test3), Priya (+test4), Khush V (owner's real kapvm4444@gmail.com account, never delete). Test accounts are `khushvachhani47+testN@gmail.com`; delete them + the trip afterwards (admin panel). Dev server runs on port 3000 (`npm run dev -- -H 0.0.0.0`, phone: http://192.168.0.84:3000). Chrome cookies are per address, so window 1 = localhost:3000 (Khush), window 2 = 192.168.0.84:3000 (Meera); `127.0.0.1` is not in allowedDevOrigins and does not load scripts in dev.

## Production check (2026-12-02)
Fixed afterwards: stale login of a deleted account left the app on "Something went wrong" (D-072). After deleting test accounts, other browsers that were signed in as them now return to the login page.
`npm run build` + `npm start` on the LAN IP: everything above works in the production build (details in CHANGELOG). Open items: real phones, deploy, first git commit.

## Added 2026-12-02 (owner's list of 7)
1. Expense on behalf of another member + "Added by" (migration 0004 run on Supabase).
2. Invitations + Inbox (bell on trip list).
3. EN | GJ and light / dark switches.
4. All docs updated (this file, CHANGELOG, DECISIONS D-064..D-070, REQUIREMENTS, DATA_MODEL, ARCHITECTURE, ROADMAP, SETUP, UX).
5. Email template: rounded, one Copy code button (pasted into all three Supabase templates and verified 2026-12-02; needs Site URL after deploy).
6. Download PDF of the schedule.
7. First-time people via invite link or invitation email (already worked; verified).

## Done
- All features in `REQUIREMENTS.md` coded (see `ROADMAP.md`), apart from the two under "Not built".
- Supabase project in **Mumbai**: migrations `0001` to `0004` run ; `0005` to `0007` run 2026-12-07 (0004 = invitations, on-behalf payer); email OTP length 6; Brevo SMTP set by owner; three email templates saved (from `supabase/email-templates/login-code.html`).
- Checks passing: `npm test` (9), `npm run typecheck`, `npm run lint`, `npm run build`.
- Verified in a browser: login screen (dark, light, Gujarati), `/code` copy button, signed-out redirects/401s, LAN address loads, no env value in browser files.
- Setup guide for the owner (private artifact, **partly outdated**: still describes WhatsApp setup and the old email button): https://claude.ai/artifact/L3RyK2LwmDWRpUJAtpaXFY
- Look reference (historical): https://claude.ai/artifact/4QzRM5zS2htMhYmupPfFKU


## Tested (2026-12-02, production build on the LAN IP)
Login over http, onboarding, create trip, plan with place search, PDF page contents, 5 MB chunked upload, 9 MB refused, expense functions (incl. bad split), invitations, admin panel and its pages, signed-out 401 / redirects, security headers, stale-login recovery (D-072), "Try again / Start fresh" (D-073). Earlier in the day in dev: invitation inbox (new user accepts), expense on behalf of another member ("Added by"), invite link for a brand-new user, header switches at 390px.

## Tested (2026-12-01)
Login (real mail), wrong code, onboarding, sign out, email change (both codes), trips (create, add by email, invite link, reset link, end/reopen, delete incl. stored files), remove member (blocked with balance / works when settled), schedule (add, edit, delete, discard prompt, draft, back gesture, place search, map, drag order, drag to day, share), money (equal, exact, paid, delete expense and payment, bill photo), packing (add, tick, drag, swipe delete, private), files (small, 5 MB in pieces, 9 MB refused, open, delete, delete all), pull-to-refresh, offline copy, profile, Gujarati, light/dark, PC and phone layouts, admin (login, wrong password, lockout, users, block, trips, members, expense amount, storage clear, deletes), security probes.

Data now: empty, apart from the **owner's own real account** (kapvm4444@gmail.com, "Haridwar 2026" trip, created 2026-12-01). Never delete it. Test accounts use `khushvachhani47+testN@gmail.com`; delete them and their trips after each test.

## Next actions (in order)
0. Done 2026-12-07: Supabase Site URL is `https://travel.khush.pro`; the email has no button (D-089).
1. **Real phones** on the home network (`npm run build && npm start`): touch drag and swipe, keyboard over Save, safe areas, native date/time pickers, back gesture on Android and iOS.
2. Owner checks a received code email in Gmail.
3. Gujarati wording review by a native speaker.
5. Ask the owner: first git commit; deploy (domains); then the small UI corrections the owner mentioned (not listed yet, ask).

Test notes: codes via `scripts/dev-login-code.mjs` (press "Send code" first); automated drags need several pointer-move steps; admin can be tested without the owner's password by exporting temporary ADMIN_* variables before `npm run dev`; restart the dev server (delete `.next`) if a hydration error appears after many edits.

## Things possibly running on the owner's PC (stop when done)
Production server `npm start` on port 3000 (`http://192.168.0.84:3000`, old build, no UI round 2) and a dev server on port 3001. Stop the first before `npm run dev`. If `npm run dev` shows "Something went wrong": see `SETUP.md` ("If npm run dev shows...").

## Open with the owner
See `OPEN_QUESTIONS.md`. Push only when asked.

## Already decided (details in `DECISIONS.md`)
Coral on zinc, Lively motion, dialogs for questions, mobile first and PC friendly (D-061), email codes only (6 digits), payer can be any member (D-066), people join by invitation (D-065), End Trip by creator, 8 MB files, open-source maps, no env value in the browser, neo-brutalist **email** (the app itself keeps its shadcn-style look).

## Not deployed yet
Domains `travel.khush.pro` (live), `travel.idestinytechlab.com` (owner handles DNS). The login email shows only the code (D-089).

## How the owner likes to work
- Discuss new features before building them; build when told.
- Never ask for secrets in chat; the owner types them into `.env` or dashboards.
- Brief, plain replies.

## Traps
- Next.js 16: middleware is `proxy.ts`; read `node_modules/next/dist/docs/` before using unfamiliar APIs.
- Supabase free plan throttles quick template saves ("Too Many Requests"); wait and retry.
- On Windows, long heredocs with quotes can hang the shell; write a script file and run it.
