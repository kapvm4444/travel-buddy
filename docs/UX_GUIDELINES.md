# UX Guidelines

Users: young to elderly, some with little English, mostly on phones, often in a hurry (station, hotel lobby). **If grandma can't do it in 3 taps, redesign it.**

## Platform: mobile first, also good on PC (D-061)

- Design phone first (360–430px). Everything must work one-handed.
- **Under 768px:** single column, bottom tab bar, bottom sheets, main button above the tabs.
- **768px and wider:** left sidebar instead of tabs, content max 64rem (single-column screens 40rem), cards in two columns where it helps (home, money, settings, profile), trips as a grid, sheets become a right side panel, main button bottom right.
- Test both widths for every change. Android Chrome and iOS Safari first; desktop Chrome/Edge too.
- No hover-only anything.
- **iOS specifics:** inputs at least 16px (Safari zooms otherwise); respect notch / home bar (`viewport-fit=cover` + `env(safe-area-inset-*)`); use `100dvh`; install = Share → "Add to Home Screen".
- Phone-native inputs: `type="date"`, `type="time"`, `type="email"`, `inputmode="decimal"`, `autocomplete="one-time-code"`.
- Keep pages light: weak 3G/4G at stations.

## Layout & sizing

- Body text **≥ 18px**, secondary text ≥ 16px. Never smaller.
- Tap targets **≥ 48×48px**, with spacing between them.
- High contrast (WCAG AA minimum). Do not rely on color alone — add icon or text (✅ / ⚠️).
- **Bottom tab bar** inside a trip: 📅 Schedule · 💰 Expenses · 🎒 Packing · 📎 Files. Icon + label always.
- One main action per screen, as a big button ("+ Add plan", "+ Add expense").
- No swipe-only or long-press-only actions. Every action has a visible button.
- Confirm destructive actions with a clear dialog: what will be deleted, red button with explicit text ("Yes, delete all files").
- Forms: few fields, optional ones grouped under "More details ▾". Native inputs (`type="date"`, `type="time"`, `inputmode="decimal"`) so phones show proper pickers/keypads.
- Show loading and success feedback ("Saved ✅").

## Wording — plain, friendly, no jargon

| Don't say | Say |
|---|---|
| Owes / debt / balance | **Has to give ₹500** / **Will get ₹500** |
| Settle up | **Mark as paid** / "Rahul gave Priya ₹500" |
| Split | **Divide between** |
| Itinerary | **Plan** / **Schedule** |
| Authenticate / OTP | **Enter the code sent to your email** |
| Geolocation / coordinates | **Place** / **Location** |
| Delete storage objects | **Delete all files** |

- Use names, not "you owe them": "**You have to give Priya ₹500**".
- Amounts always `₹1,250` (Indian grouping: `₹1,25,000`) via `Intl.NumberFormat('en-IN')`.
- Dates like "Wed, 17 Dec" / Gujarati equivalent; in date fields "17 Dec, 2026" (never 12/17/2026). Times in 12-hour "10:00 AM".

## Language (English / ગુજરાતી)

- **EN | GJ switch** in the header, visible on every screen including login, next to a sun / moon theme switch (two-sided switches, the active side filled). Saved to profile (and cookie before login).
- Font: **Noto Sans Gujarati** + Noto Sans (Google Fonts) for consistent rendering on old Android phones.
- **No tofu (□) rule — mixed scripts + emojis must always render.** Font stack on `body`, used by both UI languages:
  ```css
  font-family: "Noto Sans", "Noto Sans Gujarati", "Noto Sans Devanagari",
               system-ui, -apple-system, "Segoe UI", Roboto, sans-serif,
               "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji";
  ```
  - Load Noto Sans Gujarati in **both** languages (an English-UI user may still read Gujarati notes).
  - **Never** use a font with only a Latin subset as the only font on user-content elements.
  - Emojis come from system emoji fonts (no emoji image library).
  - **App UI emojis (categories, tabs, buttons) use only emojis from Emoji 11 (2018) or older.** Newer ones show as □ on older Android/Windows. Seen in the look-lab test: 🪪 (ID card, Emoji 13) rendered as tofu on Windows. User-typed emojis can't be controlled, so they're left as typed.
  - UTF-8 end to end: `<meta charset="utf-8">`, Postgres UTF8 (Supabase default), `encodeURIComponent` in WhatsApp links.
  - Measure length / truncate by grapheme (`Intl.Segmenter`), not `.length`, so emojis and Gujarati conjuncts never get cut in half (a half character shows as �).
  - Test string for QA: `ભાઈ Dinner 🍕👨‍👩‍👧 नमस्ते ✅ ₹1,250`.
- Translations in `messages/en.json` and `messages/gu.json`. Same keys in both.
- Gujarati text is often longer — layouts must wrap, never truncate key info.
- Numbers stay in Western digits (0–9) for amounts and times (decision; see `DECISIONS.md`).
- User-entered content (titles, notes) is shown as typed — not translated.

## UX first (D-044) — top priority, above looks

Best possible experience beats pretty. Every screen gets these details:

**Drag & drop**
- Schedule: drag a plan to reorder within a day, or drop it on another day's chip to move it there (times stay, the user is asked to adjust them if they clash). Packing list: drag to reorder.
- Library: **dnd-kit** (touch sensors). Drag starts from a visible **grip handle** (so normal scrolling never grabs an item), with a lifted card, drop placeholder and auto-scroll near the screen edges.
- Every drag action also has a non-drag way to do it ("Move to day ▸" in the item's menu) for anyone who finds dragging hard.

**Sticky things**
- Top bar always visible. Schedule: day chips + current day header stay stuck while scrolling.
- Expenses: small sticky summary ("You have to give ₹1,250") when the big card scrolls away.
- Main action button ("Add plan" / "Add expense") sticks above the tab bar.
- In sheets/forms the Save button sticks to the bottom and stays above the phone keyboard.

**Clarity**
- During the trip, the schedule opens on **today** and scrolls to **what's next**, with a "Now" line between past and upcoming plans. Past plans are greyed.
- Plain labels, one main action per screen, numbers big, money always `₹1,25,000` style.
- Empty states always say what to do and have the button to do it.
- Inline validation while typing ("Amounts add up to ₹3,900 of ₹4,200 — ₹300 left").

**Speed & safety**
- **Optimistic updates:** changes appear instantly; on failure, roll back + toast.
- **Anything that needs the user's answer = modal dialog** (shadcn `AlertDialog` / `Dialog`), not a toast (D-046). Examples: "Mark as paid?" showing who, to whom and the amount; "Delete this plan?"; "Leave without saving?". Dialogs state exactly what will happen, with two big buttons: Cancel + a clear verb ("Yes, paid", "Delete plan"). Destructive ones use a red button; irreversible ones (delete trip, delete all files) also spell out what is lost.
- **Toasts are passive feedback only**: "Expense saved", "Plan moved to Day 3". No buttons and no Undo in toasts.
- Skeleton loaders, never a blank screen. Pull-to-refresh on lists.
- Unsaved form drafts survive accidental close / app switch.
- Offline banner: "No internet — showing last saved plan".

**Phone-native feel**
- Android/iOS back gesture closes the open sheet or dialog first (history state), never exits the app by surprise.
- Scroll position is kept when going back to a list.
- Correct keyboards: `inputmode="decimal"` for amounts, `type="tel"` for phone, `enterkeyhint="next"/"done"`, OTP auto-fill.
- Swipe actions (e.g. swipe a plan to delete) only as a shortcut. The same action is always available as a visible button.
- Tap targets ≥ 48px, nothing important within the bottom 16px gesture area.

## Visual feel — v2 (current, D-043)

- **shadcn-style, professional, bold, simple, a little warm.** Zinc neutrals, white cards with 1px borders, radius 10–16px, one strong accent colour, big numbers (countdown, totals) in the display font.
- **Icons:** `react-icons/lu` (Lucide) everywhere — tabs, buttons, categories (train, bed, utensils, camera, ticket...). **No emojis in app UI.**
- **Dialogs** for every question or confirmation (shadcn AlertDialog, centered, springy pop-in). **Toasts** (Sonner, top of screen) only for "done" messages, without buttons.
- **Fonts:** Anek Gujarati (headings, numbers) + Inter (text) + Noto Sans Gujarati (Gujarati fallback).
- **Money colours:** red = has to give, green = will get / paid (fixed in every accent).
- **Trip card:** dark card, huge countdown in the accent, route line of the trip's stops.
- **No mascot.**
- **Accent: Coral** — light `#f2542d` (white text on it), dark `#ff6a45` (near-black text on it). Neutrals: zinc (light bg `#f4f4f5`, cards `#fff`, ink `#09090b`, border `#e4e4e7`; dark bg `#09090b`, cards `#18181b`, ink `#fafafa`, border `#27272a`). Give/get: red `#dc2626`/`#f87171`, green `#16a34a`/`#4ade80`.
- **Motion: Lively** — rise-in on load, count-up totals, press scale .97, springy sheet, confetti only on "All settled". All off under reduced motion.
- Reference design: look lab v2 https://claude.ai/artifact/4QzRM5zS2htMhYmupPfFKU

- Selected state in segmented choices is high contrast (`bg-ink text-bg`), also in dark mode.

## Admin panel look

- **Classic shadcn dashboard with sidebar, default black & white (D-062).** Shared pieces in `app/admin/kit.tsx`. No animation, no mascot, no custom fonts needed. Desktop-friendly is fine here (owner only), but it must still work on a phone.
