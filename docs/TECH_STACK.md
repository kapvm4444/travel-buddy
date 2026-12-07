# Tech Stack — everything used, and what for

Versions as installed on 2026-12-01. Update this file when anything is added or removed.

## Core
| Thing | Version | Used for |
|---|---|---|
| Node.js | 24 | Runs the app and scripts |
| npm | 12 | Package manager |
| TypeScript | 5.9 | Typed code |
| Next.js (App Router, Turbopack) | 16.4 | Pages, server actions, API routes, `proxy.ts` (login guard), PWA manifest, icons (`next/og`), fonts (`next/font`) |
| React / React DOM | 19.3 | UI |

## UI
| Thing | Version | Used for |
|---|---|---|
| Tailwind CSS (`@tailwindcss/turbopack`) | 4.3 | Styling, colour tokens, dark mode |
| radix-ui | 1.8 | Confirm dialogs (the primitive shadcn is built on). shadcn *style*, no shadcn CLI |
| vaul | 1.1 | Bottom sheets (what shadcn's Drawer uses) |
| sonner | 2.0 | "Done" toasts |
| react-icons (Lucide set) | 5.7 | All icons |
| pdfjs-dist | 6.5 | Draws PDF pages in the file preview (loaded only when a PDF is opened) |
| @dnd-kit/core, sortable, utilities | 6 / 10 / 3 | Drag to reorder plans and packing items, drop a plan on another day |
| canvas-confetti | 1.9 | Confetti when all money is settled |
| leaflet | 1.9 | Maps (day map, pin picker) |
| Google Fonts: Inter, Anek Gujarati, Noto Sans Gujarati, Noto Sans Devanagari | — | Text and headings; self-hosted by Next at build |
| Plain CSS | — | Lively motion (rise, pop, press). No animation library needed |

## Backend and data
| Thing | Version | Used for |
|---|---|---|
| Supabase Postgres (Mumbai `ap-south-1`) | hosted | Database, Row Level Security, SQL functions, triggers |
| Supabase Auth | hosted | Email code login |
| Supabase Storage | hosted | Trip files (private), profile photos |
| @supabase/supabase-js | 2.120 | Database/storage client |
| @supabase/ssr | 0.12 | Session cookies on the server |
| server-only | 0.0.1 | Build error if server code is imported in the browser |
| Node `crypto` | built-in | Admin password hash (scrypt), signed admin cookie |

## Outside services
| Service | Used for | Key needed |
|---|---|---|
| Brevo (SMTP) | Sending login emails (set inside Supabase) | yes, in Supabase only |
| OpenStreetMap tiles | Map pictures | no |
| Nominatim | Place search | no |
| DiceBear API 11.x ("thumbs", animated) | Default profile pictures (random seed only) | no |
| openstreetmap.org link | "Open in Maps" | no |
| WhatsApp `wa.me` link | Share plan / expenses / invite | no |
| Vercel (region `bom1`, Mumbai) + Vercel Cron | Hosting (not deployed yet), daily keep-alive | account |

## Built into the browser (no library)
`Intl` (₹ and date formats), `<input type="date|time">`, canvas photo resize, `localStorage` (theme, form drafts), History API (back gesture closes sheets), `crypto.getRandomValues` (ids; works over http too).

## Development
| Thing | Used for |
|---|---|
| ESLint 9 + eslint-config-next | Lint |
| `node --test` | Tests (built in) |
| @electric-sql/pglite | Runs the real SQL migration in memory to test security rules |
| @types/* | Types for node, react, leaflet, canvas-confetti |
| Git | Version control (initialised, nothing committed yet) |

## Considered and not used
next-intl (a 30-line dictionary does it), Motion/Framer and GSAP (CSS covers it), Lenis, shadcn CLI, react-leaflet, bcrypt (Node scrypt), jose (Node HMAC).

| Browser print (`window.print`) | built-in | "Download PDF" of the plan, no PDF library | no |
