# Requirements

Source of truth for **what** the app does. Update this when behavior changes.

## 0. Context & goals

- Group of 4–6 people (could grow to 10–15) planning 10–15 day trips.
- Pain today: plan changed 3–4 times → recreate PDF → resend to WhatsApp group. App must make the plan **live, editable by everyone, always current**.
- Reusable for any future trip, not one-off.
- Web only. No app store install. Should be installable to home screen (PWA).
- **Mobile first, responsive.** Designed for a phone held in one hand; on PC/tablet it uses a proper wider layout with a sidebar (D-061).
- Users of all ages, some not comfortable with English → **Gujarati option**, very simple UI and wording (see `UX_GUIDELINES.md`).

## 1. Authentication & users

- **One login way, no passwords:** enter email → 6-digit code by email (D-064). No mobile number / WhatsApp login.
- Unauthenticated visitors can see only the login page. Nothing else.
- First login → ask for **display name** (and language preference: English / ગુજરાતી).
- **My Profile page:** every user can update their own info any time — name, language, profile picture, **email** (code sent to the new email). Users cannot edit other users' profiles; only admin can.
- **Stay logged in ~90 days:** session cookie lives 90 days and renews on use. Users only see login again after 90 days of not opening the app, or after logging out.

### Profile pictures
- Default: **random DiceBear "Thumbs" avatar, animated** (random face, thumb colour and background colour), generated at signup (random seed, never the email).
- "🔀 New picture" button reshuffles the random avatar.
- User can **upload own photo** (camera or gallery). Resized/cropped to a square of about 256px on the phone before upload. "Remove photo" goes back to DiceBear.
- Invited people get a random DiceBear avatar until they sign in and pick their own.
- Avatar shown everywhere a person appears: member lists, expense payer/split lists, "last edited by", who-gives-whom.

### Finding people
- When adding someone to a **trip**: search box matches **name or email** across all app users (picture + name + email). Choosing someone, or typing a new email, **sends an invitation** (D-065). They are not in the trip until they accept.
- When choosing people for an **expense** (split between): the same search-with-avatar UI, limited to that trip's members. "Select all" stays the default.
- Anyone can log in with any email, but sees only trips they are a member of. (Admin can block users.)
- No roles inside trips: **every member can view, add, edit, delete** schedule items, expenses, settlements, files.
  - Exceptions: deleting the **whole trip** and **"delete all trip files"** → only the **trip creator** or the **admin**.
- Every editable record shows **"Last edited by <name> · <time ago>"**.

## 2. Trips

- Create trip: name (required), start date, end date (optional), cover emoji (optional).
- Trip home shows: dates, members, quick links to Schedule / Expenses / Packing / Files.
- **Adding members — two ways (both supported):**
  1. **By email (invitation):** any member searches by name / email, or types an email. The person gets the invitation in their **Inbox** (bell icon on the trip list, with a count). **Join trip** adds them; **No thanks** removes the invitation. Works even if they never signed in before: after their first login with that email the invitation is waiting in the Inbox. Invited emails show under People as "Waiting for reply" and any member can cancel.
  2. **Invite link:** each trip has a join link. Share in WhatsApp; **a brand-new person** opening it is sent to login, then onboarding (name), then lands in the trip already joined (D-067). Any logged-in person opening it joins. Creator can reset the link (old link stops working).
- Only people **in** the trip can be in expenses. Someone who has not accepted yet can be covered by a member adding the expense **on their behalf** once they have joined; elders who will not use the app should join (a family member can sign them in) and then others can add their expenses for them.
- Members can be removed by any member, **only if their balance is ₹0** (otherwise warn).
- Trip list on home: active trips first, ended trips below ("Past trips").
- **End Trip:** the trip stays fully editable (even after its end date) until the **creator** presses **"End Trip"**. Then:
  - Trip becomes **read-only** for everyone (view, share, download only). Banner: "This trip has ended 🏁".
  - Creator or admin can press **"Reopen trip"** to make it editable again.
  - Packing lists stay editable (personal, harmless) — optional, decide at build time.

## 3. Schedule

- Grouped by day: **"Day 1 · Wed, 17 Dec"** (day number computed from trip start date).
- Each entry:
  - **Date** (required)
  - **Start time** (required)
  - **End time** (optional)
  - **Title** (required) — e.g. "Reach hotel"
  - **Category** (optional, with icon): 🚆 Travel, 🏨 Stay, 🍽️ Food, 📸 Sightseeing, 🛒 Shopping, ⭐ Other
  - **Location** (optional): search a place or drop a pin on map. Stores name + lat/lng.
  - **Notes** (optional) — "carry ID", "PNR 1234"
- Sorted by date then start time. Highlight **overlap** if end time crosses next entry's start (warning only).
- The map shows only inside **View details** (nothing without a location), zoomed out so the whole city is visible. No external link, no map on the card (D-075, D-076).
- Card is short: time (above, sticky), title, place, attached files, **View details** (modal: notes, bigger map, files). Edit with the pencil button.
- **Files on a plan:** pick files already in the Files section (dropdown) or upload a new one (it also goes to Files), each with a short note on what it is for (D-075).
- **Map view of a day:** all located entries of that day as numbered pins in time order.
- "Today" button jumps to current day during trip.
- **Share:** one Share button under the day chips opens a pop-up: share this day, share full schedule (WhatsApp), download PDF. Text format: `*Trip name*`, then `*18 Dec, Fri (Day 1)*` and `- 6 AM = Title (Place)` lines. No map links.

## 4. Expenses

- Currency: **INR (₹) only.**
- Add expense:
  - **Name / what for** (required) — e.g. "Dinner at Lake View"
  - **Amount** (required)
  - **Who paid?** defaults to the person adding, but can be set to any trip member (D-066): add an expense **on behalf of** someone who is not here or cannot add it. The list always shows **"Added by {name}"** (the person who typed it in), even when someone else paid.
  - **Date** (default today)
  - **Split between:** all members (default) or tick selected members
  - **Split type:** **Equally** (default) or **Exact amounts** (must add up to total; show remaining)
  - **Category** (optional): 🍽️ Food, 🚕 Transport, 🏨 Stay, 🎟️ Tickets, 🛒 Shopping, ⭐ Other
  - **Bill photo** (optional) — stored as trip file
- Equal split rounding: paise remainder goes one paisa each to first members (total always exact).
- **Settle up:** record "Rahul gave Priya ₹500" (cash/UPI). Reduces balances.
- **Summary screen (plain words):**
  - Per person: "Total spent for group", "Your share", and the result: **"Rahul has to give ₹500"** / **"Priya will get ₹500"** / **"All clear ✅"**.
  - **Who gives whom:** minimal list of payments to clear everything — "Rahul → Priya: ₹500".
  - Totals by category (if categories used) and by day.
- ~~Share expense summary to WhatsApp~~ removed for now (D-080).
- Any member can edit/delete any expense or settlement.

**Switch trip** is available on every trip screen when the person has two or more trips (D-086).

**Add to home screen:** a button in the Menu and on My profile installs the app (Android) or shows the steps (iPhone); always shown, and says so if already installed (D-085).

## 5. Packing list

- **Personal only** — each member has their own list per trip, visible only to them.
- Add item, tick packed, edit, delete, reorder (D-084).
- Optional quantity, numbers 1 to 999, shown as "5 x Socks"; nothing when empty.
- Own sections (suggested names or any name). Items without one are under "Other". "+" on a section adds straight into it. Deleting a section asks: keep the items or delete them too.
- Drag items between sections. Press and hold to select several, then move or delete.
- Filter pop-up: sort My order / A to Z / Packed last (inside each section); show All / Not packed / Packed. Drag only in My order with All.
- Check all, Uncheck all, Delete all (items and sections, asks first).
- A long name slides inside its row instead of wrapping.
- "Copy from a previous trip" (nice to have — v1.1).

## 6. Trip files (documents vault)

- Members can drag files into their own order (same order for everyone; new uploads on top) and search by name, label or uploader (D-088).
- After uploading, the person can give each file a name (label); editable later; the file keeps its own name (D-087).
- Tapping a file (also on a plan or a bill) shows it inside the app, almost full screen, with zoom and a close button.
- Upload PDF / images (tickets, bookings, ID copies, bill photos). Max 8 MB per file (D-054); photos are compressed first.
- List with name, size, uploaded by, date. Tap to preview.
- Visible to all trip members only.
- **"Delete all files of this trip"** — creator or admin only, strong confirmation. Removes stored files only; schedule & expenses stay (bill photo links show "file removed").
- Show storage used by this trip.

## 7. Admin panel (`/admin`)

- Separate login: **username + password** (from env vars), not OTP. Only the owner.
- Layout: shadcn-style dashboard with sidebar (Dashboard, Users, Trips, Storage).
- Can:
  - **View** all users (name, email, last login, trips count) and all trips (members, counts, storage used).
  - **Manage users:** edit name, block/unblock, delete user, add/remove user from any trip.
  - **Storage control:** storage per trip + total vs 1 GB free limit; delete any trip's files.
  - **Edit any trip data:** open any trip with full edit rights (schedule, expenses, members), delete trip.

## 8. Language & accessibility

- English + Gujarati, always reachable in the header as an **EN | GJ switch**, next to a light / dark **switch** (sun / moon). Preference saved per user.
- See `UX_GUIDELINES.md` for sizes, wording, and patterns.
- **Mixed-language input:** anyone can type any mix of Gujarati, English, Hindi/other scripts and emojis in any field, in either UI language. It must store and display exactly as typed, with **no tofu (□), no "?" and no broken glyphs**, on Android and iOS.
- **Language QA:** every screen is tested in both languages in a real browser (Claude in Chrome), then a native Gujarati speaker reviews.

## 9. Non-goals (v1)

- No multi-currency, no payments/UPI integration, no offline editing, no chat, no native apps, no public sharing without login, no activity log (only "last edited by").


## Trip PDF (D-068)
- Schedule page: **Download PDF** button. Opens the print dialog with a clean page (trip name, dates, people, every day with times, places, notes); choose "Save as PDF". Works in English and Gujarati.

## Expenses page (D-078)
- Tab and page are called **Expenses** (Gujarati: હિસાબ).
- Top card: total trip spend, your share, and a button to the **Who gives whom** sub page (payment list, Mark as paid, share on WhatsApp).
- Day chips: All days (default) + one per trip day; filters the list.
- Transactions come first: full title, amount, "X paid · date", pills "Added by X" (only if the adder is not the payer) and "Last edited by X". 20 at a time, "Show more expenses" loads 20 more.
- Below the list: totals By type and By day.
- Not on screen right now: per-person balances and the history of payments made (to be designed with the owner).
- Expense form: no hidden section; date, type and bill photo are always shown. **Date is optional**: "General (no date)" is for things booked earlier (trains, hotels) and appears under the **General** chip and in By day as "General".
- Day chips on the Expenses page show only days that have expenses.
- **Who gives whom** sub page (D-080): a drop-down per person; inside, a bill with each other person (every expense share and payment, total at the bottom), a custom/partial amount and **Mark as paid**; **I paid everyone** for your own bills; a **Payment history** with delete for mistakes. Bills are between two people (not simplified).
- Expense form (D-081): type buttons on top; Paid by; Expense for = Everyone | Select; Equally | Exact amounts with exact boxes pre-filled and re-filled when amount / people / split change; optional date with a clear button; Attach photo.
- Dates in forms show as "17 Dec, 2026" and open a calendar on tap.
- **Trip header (D-091):** buttons (back, theme, language, avatar menu) in the top bar; the trip name on its own row below, on every trip screen. The avatar menu has Log out, which asks first.
- **Switching trips (D-082):** the trip name on every trip screen has a down arrow (2+ trips) that opens a Switch trip pop-up (top on phones, side panel on PC). The app remembers the last trip and opens it when the app is opened or after signing in; if that trip is over it opens the one on now or starting soonest; if none is open it shows My trips.
