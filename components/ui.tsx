"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AccountMenu } from "./account-menu";
import { TripSwitcher } from "./trip-switcher";
import { Drawer } from "vaul";
import { LuArrowLeft, LuMoon, LuSun, LuX } from "react-icons/lu";
import { useI18n } from "@/lib/i18n";
import { useBackClose } from "@/lib/back-close";
import { applyTheme } from "@/lib/theme";
import { useFeatures } from "./features";
import { useWide } from "@/lib/use-wide";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

type BtnProps = React.ComponentProps<"button"> & { variant?: "primary" | "outline" | "ghost" | "danger" | "wa"; small?: boolean };
export function Button({ variant = "primary", small, className, type = "button", ...p }: BtnProps) {
  return (
    <button
      type={type}
      className={cx(
        "press inline-flex items-center justify-center gap-2 rounded-xl font-semibold disabled:opacity-50",
        small ? "min-h-11 px-3 text-sm" : "min-h-12 px-4",
        variant === "primary" && "bg-pri text-onpri",
        variant === "outline" && "border border-line bg-card text-ink",
        variant === "ghost" && "text-ink",
        variant === "danger" && "border border-give/40 bg-card text-give",
        variant === "wa" && "bg-[#11703a] text-white",
        className,
      )}
      {...p}
    />
  );
}

export const inputClass = "h-12 w-full min-w-0 rounded-xl border border-line bg-card px-3 text-ink placeholder:text-mut";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-semibold">
        {label} {hint && <span className="font-normal text-mut">({hint})</span>}
      </span>
      {children}
    </label>
  );
}

export function Card({ className, ...p }: React.ComponentProps<"div">) {
  return <div className={cx("rounded-2xl border border-line bg-card p-4", className)} {...p} />;
}

/** Bottom sheet for forms and menus. `footer` stays stuck above the keyboard. */
/** `from="top"`: on phones the pop-up comes down from the top edge instead of up from the bottom (PC keeps the side panel). */
export function Sheet(p: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; from?: "top" }) {
  useBackClose(p.open, p.onClose);
  const wide = useWide();
  const { t } = useI18n();
  const top = p.from === "top" && !wide;
  return (
    <Drawer.Root open={p.open} onOpenChange={(o) => !o && p.onClose()} direction={wide ? "right" : top ? "top" : "bottom"}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[1000] bg-black/60" />
        <Drawer.Content
          aria-describedby={undefined}
          className={cx(
            "fixed z-[1001] flex flex-col border border-line bg-card text-ink outline-none",
            wide ? "inset-y-0 right-0 w-[28rem] max-w-full rounded-l-3xl" : top ? "inset-x-0 top-0 mx-auto max-h-[92dvh] max-w-[480px] rounded-b-3xl pt-[env(safe-area-inset-top)]" : "inset-x-0 bottom-0 mx-auto max-h-[92dvh] max-w-[480px] rounded-t-3xl",
          )}
        >
          {!wide && !top && <Drawer.Handle className="mt-3 !bg-line" />}
          <div className="flex items-start gap-2 pr-3 pt-1">
            <Drawer.Title className="min-w-0 flex-1 break-words px-4 pb-2 pt-3 font-display text-2xl font-bold">{p.title}</Drawer.Title>
            {/* same exit as swiping down or tapping outside, so forms still ask before dropping changes */}
            <button type="button" onClick={p.onClose} aria-label={t("common.close")} className="press mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line text-mut">
              <LuX size={22} />
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4">{p.children}</div>
          {p.footer && <div className="border-t border-line px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{p.footer}</div>}
          {top && <Drawer.Handle className="mb-3 mt-1 !bg-line" />}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** Two-choice switch: the active side is filled. */
function Switch<T extends string>({ value, options, onPick, label }: { value: T; options: { v: T; text: React.ReactNode; name: string }[]; onPick: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 rounded-xl border border-line bg-sub p-0.5">
      {options.map((o) => (
        <button
          key={o.v}
          aria-pressed={value === o.v}
          aria-label={o.name}
          onClick={() => value !== o.v && onPick(o.v)}
          className={cx("press grid h-10 min-w-10 place-items-center rounded-[10px] px-2 text-xs font-bold", value === o.v ? "bg-ink text-bg" : "text-mut")}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}

/** English / Gujarati switch: EN | GJ. */
export function LangToggle() {
  const { lang, setLang } = useI18n();
  return (
    <Switch
      label="Language"
      value={lang}
      onPick={setLang}
      options={[
        { v: "en", text: "EN", name: "English" },
        { v: "gu", text: "GJ", name: "ગુજરાતી" },
      ]}
    />
  );
}

/** Light / dark switch. Hide with HIDE_THEME_TOGGLE=true. */
export function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);
  const { themeToggle } = useFeatures();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, unknown during server render
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);
  if (!themeToggle) return null;
  return (
    <Switch
      label="Theme"
      value={dark ? "dark" : "light"}
      onPick={(v) => {
        applyTheme(v);
        setDark(v === "dark");
      }}
      options={[
        { v: "light", text: <LuSun size={16} />, name: "Light" },
        { v: "dark", text: <LuMoon size={16} />, name: "Dark" },
      ]}
    />
  );
}

/**
 * Trip screens start with a bar of buttons only (back, theme, language, menu); the trip name
 * (which switches trips) has the whole row under it, then the screen's `title` and buttons (D-091).
 * Trip home has no title row.
 */
export function Header({ title, back, children }: { title?: string; back?: string; children?: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const { t } = useI18n();
  const [, area, tripId, section] = path.split("/");
  const inTrip = area === "trips";
  const below = inTrip && Boolean(section);
  if (below) back ??= `/trips/${tripId}`;
  return (
    <>
    <header className="sticky top-0 z-30 bg-bg/95 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
      <div className="tb-bar flex items-center gap-2">
      {back && (
        <button onClick={() => router.push(back)} aria-label={t("common.back")} className={cx("press -ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-xl", inTrip && "mr-auto")}>
          <LuArrowLeft size={24} />
        </button>
      )}
      {!inTrip && <h1 className="line-clamp-2 min-w-0 flex-1 break-words text-xl font-extrabold leading-tight">{title}</h1>}
      {!below && children}
      <ThemeToggle />
      <LangToggle />
      {inTrip && <AccountMenu />}
      </div>
    </header>
    {/* not inside the header, so these scroll away and leave room on a phone; pages pin bars at the header's height */}
    {inTrip && (
      <h1 className="px-4 py-1 text-2xl font-extrabold leading-tight md:mx-auto md:w-full md:max-w-[64rem] md:px-6">
        <TripSwitcher />
      </h1>
    )}
    {below && (
      <div className="flex min-h-11 items-center gap-2 px-4 md:mx-auto md:w-full md:max-w-[64rem] md:px-6">
        <h2 className="min-w-0 flex-1 break-words text-lg font-bold">{title}</h2>
        {children}
      </div>
    )}
    </>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-20 animate-pulse rounded-2xl bg-card" />
      ))}
    </div>
  );
}

export function Empty({ icon, text, children }: { icon: React.ReactNode; text: string; children?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-3 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-pri/10 text-2xl text-pri">{icon}</span>
      <p className="max-w-[26ch] text-mut">{text}</p>
      {children}
    </Card>
  );
}

/** Main action stuck above the tab bar. */
export function Fab({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[480px] px-4 md:right-6 md:bottom-6 md:left-auto md:mx-0 md:w-72 md:px-0">
      <Button onClick={onClick} className="pointer-events-auto w-full shadow-lg">
        {children}
      </Button>
    </div>
  );
}
