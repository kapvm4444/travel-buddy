"use client";
import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 768px)";

/** Tablet / PC width. False during server render. */
export const useWide = () =>
  useSyncExternalStore(
    (changed) => {
      const mq = matchMedia(QUERY);
      mq.addEventListener("change", changed);
      return () => mq.removeEventListener("change", changed);
    },
    () => matchMedia(QUERY).matches,
    () => false,
  );
