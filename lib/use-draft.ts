"use client";
// Keeps a half-filled form if the app is closed or switched away.
import { useCallback, useRef, useState } from "react";

export function useDraft<T>(key: string) {
  const [form, set] = useState<T | null>(null);
  const before = useRef("");
  const read = (): T | null => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  };
  const save = (v: T) => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {}
  };
  /** Opens a form. A new (id-less) form restores the saved draft. */
  const open = useCallback(
    (initial: T & { id?: string | null }) => {
      before.current = JSON.stringify(initial);
      set(initial.id ? initial : { ...initial, ...read() });
    },
    [key], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const update = (patch: Partial<T>) =>
    set((f) => {
      if (!f) return f;
      const next = { ...f, ...patch };
      if (!(next as { id?: string }).id) save(next);
      return next;
    });
  const close = () => set(null);
  const clear = () => {
    try {
      localStorage.removeItem(key);
    } catch {}
  };
  /** An existing entry with unsaved edits. New entries are kept as a draft instead. */
  const changed = () => Boolean((form as { id?: string } | null)?.id) && JSON.stringify(form) !== before.current;
  return { form, open, update, close, clear, changed };
}
