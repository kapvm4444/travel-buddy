"use client";
import { useEffect, useRef, useState } from "react";
import { LuRefreshCw, LuTrash2 } from "react-icons/lu";
import { useI18n } from "@/lib/i18n";
import { useConfirm } from "./confirm";

export const REFRESH_EVENT = "tb:refresh";

/** Pull down at the top of a screen to reload its lists. */
export function PullToRefresh() {
  const [pull, setPull] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    let distance = 0;
    const down = (e: TouchEvent) => {
      const inOverlay = (e.target as Element).closest?.("[role=dialog],[role=alertdialog],.leaflet-container,.touch-none");
      start = window.scrollY <= 0 && !inOverlay ? e.touches[0].clientY : null;
      distance = 0;
    };
    const move = (e: TouchEvent) => {
      if (start === null) return;
      distance = Math.max(0, e.touches[0].clientY - start);
      setPull(Math.min(64, distance / 2));
    };
    const up = () => {
      if (start !== null && distance > 120) window.dispatchEvent(new Event(REFRESH_EVENT));
      start = null;
      setPull(0);
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", up);
    window.addEventListener("touchcancel", up);
    return () => {
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
      window.removeEventListener("touchcancel", up);
    };
  }, []);
  if (!pull) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-50 flex justify-center">
      <span className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card text-pri shadow" style={{ transform: `translateY(${pull}px) rotate(${pull * 6}deg)` }}>
        <LuRefreshCw />
      </span>
    </div>
  );
}

/** Swipe left to delete: a shortcut only, every row also has a visible way to delete. */
export function SwipeAway({ onSwipe, disabled, children }: { onSwipe: () => void; disabled?: boolean; children: React.ReactNode }) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [dx, setDx] = useState(0);
  if (disabled) return <>{children}</>;
  const end = () => {
    if (dx < -90) onSwipe();
    start.current = null;
    setDx(0);
  };
  return (
    <div className="relative">
      {dx < 0 && (
        <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-give">
          <LuTrash2 size={22} />
        </span>
      )}
      <div
        style={{ transform: `translateX(${dx}px)`, touchAction: "pan-y" }}
        onTouchStart={(e) => {
          // the drag handle belongs to reordering
          start.current = (e.target as Element).closest(".touch-none") ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchMove={(e) => {
          if (!start.current) return;
          const x = e.touches[0].clientX - start.current.x;
          const y = e.touches[0].clientY - start.current.y;
          if (Math.abs(y) > Math.abs(x)) return;
          setDx(Math.max(-130, Math.min(0, x)));
        }}
        onTouchEnd={end}
        onTouchCancel={end}
      >
        {children}
      </div>
    </div>
  );
}

/** One-time hint for iPhone: Safari has no install button of its own. */
export function InstallHint() {
  const { t } = useI18n();
  const ask = useConfirm();
  useEffect(() => {
    try {
      const ios = /iPhone|iPod/.test(navigator.userAgent);
      const installed = matchMedia("(display-mode: standalone)").matches;
      if (!ios || installed || location.protocol !== "https:" || localStorage.getItem("installHint")) return;
      localStorage.setItem("installHint", "1");
      ask({ title: t("profile.install"), body: t("profile.installIos"), info: true });
    } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
