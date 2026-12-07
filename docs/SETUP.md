# Setup

## Run locally
```
npm install
copy .env.example .env.local    # or use .env
npm run dev                     # http://localhost:3000
npm test                        # money maths + database security rules
npm run typecheck && npm run lint && npm run build
```

## Environment variables
**All server only. Never add a `NEXT_PUBLIC_` prefix (D-048).** Keep `.env` out of git (already ignored).

| Name | Purpose |
|---|---|
| `SUPABASE_URL` | Project URL (Supabase → Settings → Data API) |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key (Settings → API Keys) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key, admin panel only |
| `ADMIN_USERNAME` | Admin login |
| `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` | `npm run admin:hash` prints both |
| `HIDE_THEME_TOGGLE` | `true` hides the testing light/dark button |

The database password is not used by the app. Keep it in a password manager, not in `.env`.

## Supabase
Project: Mumbai (`ap-south-1`).
- [x] Run `supabase/migrations/0001_init.sql` in the SQL editor (done 2026-12-01). Creates tables, rules and both storage buckets.
- [x] **SMTP (Brevo):** Authentication → Emails → SMTP Settings: host `smtp-relay.brevo.com`, port `587`, username = Brevo "Login", password = Brevo **SMTP key**, sender = a verified Brevo sender. Brevo free: 300 emails/day. If sending fails, check Brevo → Security → Authorised IPs.
- [x] **Email templates** set (2026-12-01) from `supabase/email-templates/login-code.html`, subject `{{ .Token }} is your code`. Re-paste into all three after editing the file (wait ~30s between saves). No link in the email (D-060).
- [x] Email OTP length set to 6 (matches `OTP_LENGTH` in `lib/app-config.ts`).
- [x] `0002_file_limit.sql` run (8 MB).
- [x] `0003_grants.sql` run. **Needed:** new Supabase projects do not give the API access to new tables; every new table needs explicit grants.
- [ ] Authentication → Rate Limits: keep OTP limits on. All logins come from the server's IP.

## Opening the app
- **Home network:** `npm run build` then `npm start`, open `http://<pc-ip>:3000` (allow Node in Windows Firewall). Over http the app works but cannot be installed to the home screen.
- **Domains:** deploy (Vercel: import repo, add every variable above), add `travel.khush.pro` and `travel.idestinytechlab.com` to the project, create the DNS records shown. `vercel.json` pins region `bom1` and pings `/api/ping` daily so Supabase is not paused. Each domain has its own login.
- Own server behind a reverse proxy instead: pass `Host` and `X-Forwarded-Proto`.
- New domain? Add it to `DOMAINS` in `next.config.ts`.

## Testing logins without an inbox
`node --env-file=.env scripts/dev-login-code.mjs you+test1@example.com` prints a code (test addresses only). Press "Send code" in the app first.

## Free-tier limits
| Service | Limit |
|---|---|
| Supabase DB / Storage | 500 MB / 1 GB |
| Supabase pausing | paused after 7 days without activity; restore from dashboard |
| Vercel request body | 4.5 MB → big files go in 3 MB pieces; app limit 8 MB |
| Brevo | 300 emails/day |
| Nominatim | 1 request/second |
| Vercel Hobby | non-commercial use |


## Email template button (D-069)
The login email's **Copy code** button opens `{{ .SiteURL }}/code#<code>`. In Supabase: Authentication > URL Configuration > **Site URL** must be the real https domain (`https://travel.khush.pro`) once deployed; until then the button points at the wrong place. The template is `supabase/email-templates/login-code.html` (paste it into all three templates: Magic link / OTP, Confirm sign up, Change email).


## If `npm run dev` shows "Something went wrong" or will not start
1. Make sure no other `next dev` / `next start` is running for this folder (Next 16 allows one): stop it, or end the Node process on port 3000.
2. Delete the `.next` folder and start again. A stale cache (left behind after a build, or after the folder changed while a server ran) is the usual cause.
3. Hard-reload the browser tab so it drops the old bundle.

## Run the production build locally (also on phones in the home network)
`npm run build` then `npm start` (listens on all addresses, port 3000). Open `http://<your PC's IPv4>:3000`. Stop it before running `npm run dev`.
