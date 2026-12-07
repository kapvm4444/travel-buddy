# Travel Buddy — Base Guide for AI Agents & Developers

> **Resuming? ("continue", "complete everything")** → read [`docs/PROGRESS.md`](docs/PROGRESS.md) right after this file and carry on from "Next actions".
>
> **Read this file first.** Then read the docs listed under "Doc map". This file is the single entry point for any AI agent (Claude, Codex, Cursor, Copilot, etc.) or human developer.

## What this project is

A private, web-only travel companion for a small group of friends & family (5–15 people). One account per person, login with **email + OTP (no password)**. Users create **trips**; inside each trip:

1. **Schedule** — day-by-day plan (date, time, place with map pin, notes).
2. **Expenses** — Splitwise-like: who paid, split among all or selected people, who has to give whom.
3. **Packing list** — personal checklist per person.
4. **Trip files** — tickets, bookings, bill photos (with a "delete all files" button after the trip).
5. **WhatsApp share** + **map view** of a day.

Plus a separate **admin panel** (username + password, owner only).

Not a product. No public signup marketing, no payments, no roles inside a trip (everyone edits everything).

## Doc map

| File | What's in it |
|---|---|
| `docs/PROGRESS.md` | **Current state, next actions, handoff** |
| `docs/REQUIREMENTS.md` | Full feature requirements (source of truth for *what*) |
| `docs/TECH_STACK.md` | Every library, tool and service, and what it is for |
| `docs/ARCHITECTURE.md` | Stack, folder layout, auth flow, how pieces connect (*how*) |
| `docs/DATA_MODEL.md` | Database tables, columns, RLS rules, storage layout |
| `docs/UX_GUIDELINES.md` | Accessibility for elderly users, Gujarati/English, wording rules |
| `docs/DECISIONS.md` | Every decision taken + why (append-only log) |
| `docs/SETUP.md` | Accounts, env vars, local run, deploy, free-tier limits |
| `docs/ROADMAP.md` | Build phases & TODO checklist |
| `docs/OPEN_QUESTIONS.md` | Unresolved items — ask the owner before deciding |
| `docs/NAMING.md` | Every place the app name is used (rename checklist) |
| `CHANGELOG.md` | Every change, newest first |
| `README.md` | Short public-style description of the project |
| `AGENTS.md` | Pointer for other AI tools (points back to this file; Next.js dev adds its own block there, leave it) |

## Where things are (outside docs/)

| Path | What |
|---|---|
| `app/`, `components/`, `lib/`, `messages/` | The app (pages, shared UI, helpers, English + Gujarati texts) |
| `supabase/migrations/` | Database SQL, run in order (0001 to 0007). Run new ones in the Supabase SQL editor |
| `supabase/email-templates/` | Login email HTML (pasted into three Supabase templates) |
| `scripts/` | `admin-hash.mjs` (admin password hash), `dev-login-code.mjs` (test-only login code for `+test` emails) |
| `tests/` | `npm test` (money, texts, requests, database rules) |

## MANDATORY RULES for anyone changing this project

1. **Every change gets a `CHANGELOG.md` entry** — features, bug fixes, refactors, dependency bumps, schema changes, config changes. No exceptions. Format is in `CHANGELOG.md`.
2. **Keep docs in sync in the same change.** If you change:
   - any work at all → update `docs/PROGRESS.md` (state + next actions)
   - a feature's behavior → update `docs/REQUIREMENTS.md`
   - a table/column/policy → update `docs/DATA_MODEL.md` + add a SQL migration file
   - stack/structure/flow → update `docs/ARCHITECTURE.md`
   - env vars / setup steps → update `docs/SETUP.md`
   - any choice between alternatives → append to `docs/DECISIONS.md`
   - finished/added a task → tick/add it in `docs/ROADMAP.md`
   - resolved a question → move it out of `docs/OPEN_QUESTIONS.md` into `DECISIONS.md`
   - used the app name anywhere new → add a row in `docs/NAMING.md`
3. **Never decide an open question silently.** Ask the owner, or leave it in `OPEN_QUESTIONS.md`.
4. **All UI text goes through translation files** (`messages/en.json`, `messages/gu.json`). No hard-coded user-facing strings. Add both languages in the same change (mark Gujarati `TODO-gu` if unsure, and list it in `OPEN_QUESTIONS.md`).
5. **Follow `docs/UX_GUIDELINES.md`** — big text, big buttons, plain words. Users include elderly people with limited English. **Mobile first (Android + iOS), but must also look right on PC** — check both widths (D-061).
6. **Security is not optional:** RLS on every table. **No env value, key or token may reach the browser** — no `NEXT_PUBLIC_` variables; the browser talks only to `/api/sb` and server actions (D-048). Admin routes check the admin session on the server.
7. **Money is stored as integer paise** (₹1 = 100). Never floats.
8. **Keep it simple.** Small group, free tiers. No microservices, no extra paid services, no new dependency when a few lines do it.

## Quick facts

- Stack: Next.js 16 (App Router, TypeScript) + Supabase (Mumbai) + Tailwind 4 + radix/vaul (shadcn style), for Vercel. **Next 16 differs from older versions: read `node_modules/next/dist/docs/` first.**
- Auth: Supabase **email OTP** only (Brevo SMTP). Phone / WhatsApp login was removed (D-064).
- Project name: **"Travel Buddy" is a temporary working name** — never hard-code it; see `docs/NAMING.md`.
- Maps: Leaflet + OpenStreetMap tiles, Nominatim search. No API keys.
- Languages: English + Gujarati (`lib/i18n.tsx`).
- Currency: INR only.
- Check before finishing: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
