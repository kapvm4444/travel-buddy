"use client";
// Load data, and reload when the app comes back to the foreground (D-019: no realtime).
import { useCallback, useEffect, useRef, useState } from "react";

const PREFIX = "tb-cache:";

/** Called on the sign-in screen so one person never sees another's saved lists. */
export function clearCache() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
    sessionStorage.removeItem("tb-opened"); // the next sign-in opens the right trip again (lib/trips.ts)
  } catch {}
}

const offline = (e: unknown) => !navigator.onLine || /failed to fetch|networkerror|load failed/i.test(String(e));

export function useLive<T>(load: () => Promise<T>, key: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });
  const reload = useCallback(async () => {
    const store = PREFIX + location.pathname + ":" + key;
    // the phone already knows it is offline: show the saved copy without waiting
    if (!navigator.onLine) {
      try {
        const saved = localStorage.getItem(store);
        if (saved) setData((now) => now ?? (JSON.parse(saved) as T));
      } catch {}
    }
    try {
      const fresh = await loader.current();
      setData(fresh);
      setFailed(false);
      try {
        localStorage.setItem(store, JSON.stringify(fresh));
      } catch {}
    } catch (e) {
      console.error(e);
      setFailed(true);
      // only for a dropped connection: a refused request must not show old data
      if (!offline(e)) return;
      try {
        const saved = localStorage.getItem(store);
        if (saved) setData((now) => now ?? (JSON.parse(saved) as T));
      } catch {}
    }
  }, [key]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data on mount; the offline copy is a browser-only value
    reload();
    const onShow = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("online", onShow);
    window.addEventListener("tb:refresh", reload);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("online", onShow);
      window.removeEventListener("tb:refresh", reload);
    };
  }, [reload, key]);
  return { data, setData, reload, failed };
}

/** Supabase returns errors instead of throwing; make them throw. */
export function must<T>(r: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
}
