# Roadmap & TODO

`[x]` = code written. Main signed-in flows tested in Chrome on 2026-12-01; what is left to test is listed in `PROGRESS.md`.

## Built (2026-12-01)
- [x] Scaffold, theme (coral, light/dark), English + Gujarati, fonts, git init
- [x] Email login code, 90-day session, onboarding, My Profile (name, language, picture, email)
- [x] Trips, trip home, add by name/email, invite link, End/Reopen, delete
- [x] Schedule: days, add/edit, place search + pin, day map, drag to reorder / move day, overlap warning, "Now" line, WhatsApp share
- [x] Expenses: equal/exact, bill photo, who gives whom, mark as paid, by type/day, share
- [x] Arrange and search files (D-088)
- [x] File labels and in-app preview (D-087; check on real phones)
- [x] "Add to home screen" button (D-085; test on real phones after deploy)
- [x] Packing list with drag reorder
- [x] Packing list: quantity, sections, filter, select many, check / uncheck / delete all (D-084; needs migration 0007 and a browser check)
- [x] Trip files, delete all
- [x] Admin panel
- [x] Web app manifest + icons
- [x] Database migration installed on Supabase (Mumbai)
- [x] Tests: money maths, database security rules

## Setup left (owner)
- [x] Fill `.env` (see SETUP.md)
- [x] Brevo SMTP in Supabase, email templates
- [ ] Domain + Vercel deploy

## Verify
- [x] Walked through every signed-in screen with test users in Chrome (dev and production build)
- [x] Production build run and tested on the home network (2026-12-02)
- [ ] Real phones: Android Chrome and iOS Safari, browser and installed
- [ ] Gujarati review by a native speaker
- [ ] Accessibility pass

## Added after the first build
- [x] Pull-to-refresh, iPhone install hint, swipe-to-delete, Today button, sticky day heading, daily keep-alive, admin amount edit, name/email filter in large expense groups, 8 MB uploads, domains + home network

## Added 2026-12-01 (later)
- [x] "Leave without saving?" on edits
- [x] Saved copy of lists shown when offline (a full reload without internet still needs a connection: no service worker)
- [x] Responsive PC layout
- [x] shadcn-style admin dashboard with sidebar

## Later stage
- [x] Email shows only the code; Copy code button and `/code` page removed (D-089)

## Later ideas
Copy packing list from a previous trip, trip info board, polls, budget, activity log, realtime, percent/share split, Hindi.


## Added 2026-12-02
- [x] Expense on behalf of another member ("Who paid?") + "Added by" line (D-066)
- [x] Trip invitations with an Inbox (accept / decline), pending list, cancel (D-065)
- [x] New person via invite link or email: login, name, then already in the trip (D-067)
- [x] EN | GJ and light / dark switches (D-070)
- [x] Email: rounded card, one Copy code button, no "tap and hold" line (D-069)
- [x] Download PDF of the schedule (D-068)
- [x] New email template pasted into the three Supabase templates
- [x] Set Supabase Site URL to the real https domain
- [x] Security headers, stale-login recovery, Try again / Start fresh screen (D-071..D-073)
- [x] Avatar style: Thumbs, all random (D-074); lab page deleted
- [ ] Small UI corrections the owner mentioned (to be listed)
- [ ] First git commit (ask the owner)
- [ ] Optional later: Content-Security-Policy with a tested allow-list
