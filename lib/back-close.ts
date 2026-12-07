"use client";
// Android/iOS back gesture closes the top sheet or dialog instead of leaving the page.
// One history entry per open overlay, reconciled in a single step: calling history.back()
// once per overlay went back twice when a dialog and a sheet closed together.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const stack: (() => void)[] = []; // open overlays, newest last
let entries = 0; // history entries we added
let ignore = 0; // popstate events we caused ourselves
let timer: ReturnType<typeof setTimeout> | undefined;

function reconcile() {
  clearTimeout(timer);
  // short wait so React can close what it is going to close
  timer = setTimeout(() => {
    const extra = entries - stack.length;
    if (extra > 0) {
      entries = stack.length;
      // after navigating elsewhere the current entry is not ours: leave history alone
      if (history.state?.sheet) {
        ignore++;
        history.go(-extra);
      }
    }
    while (entries < stack.length) history.pushState({ ...history.state, sheet: ++entries }, "");
  }, 30);
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    if (ignore > 0) {
      ignore--;
      return;
    }
    if (entries === 0) return; // a normal page back
    entries--;
    stack[stack.length - 1]?.(); // it stays on the stack until it really closes
    reconcile(); // if it chose to stay open, its entry is added again
  });
}

export function useBackClose(open: boolean, close: () => void) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const item = () => latest.current();
    stack.push(item);
    reconcile();
    return () => {
      const i = stack.indexOf(item);
      if (i >= 0) stack.splice(i, 1);
      reconcile();
    };
  }, [open]);
}

/**
 * Open state for a pop-up full of links. It closes itself once the new page is there: closing it on the click
 * would take back the pop-up's history entry and cancel the navigation. Give those links `replace`, so the new
 * page takes that entry's place, and `onClick={() => follow(href)}` for a link to the page already shown.
 */
export function useLinkMenu() {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  if (openOn && openOn !== path) setOpenOn(null);
  return {
    open: openOn === path,
    show: () => setOpenOn(path),
    close: () => setOpenOn(null),
    follow: (href: string) => href === path && setOpenOn(null),
  };
}
