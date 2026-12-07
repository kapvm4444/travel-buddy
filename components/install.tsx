"use client";
// "Add to home screen" (D-085). Android and PC Chrome can open the real install box;
// iPhone gives websites no way to do that, so the button shows the steps instead.
import { useState, useSyncExternalStore } from "react";
import { LuCheck, LuEllipsisVertical, LuGlobe, LuShare, LuSmartphone, LuSquarePlus } from "react-icons/lu";
import { Button } from "@/components/ui";
import { useI18n, type MsgKey } from "@/lib/i18n";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

let offer: InstallEvent | null = null;
let installed = false;
const watchers = new Set<() => void>();
const changed = () => watchers.forEach((f) => f());

// the browser sends this once, soon after loading, so catch it for the whole app and keep it
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e as InstallEvent;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    changed();
  });
}

function way(): "done" | "box" | "ios" | "android" | "pc" {
  if (installed || matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "done";
  if (offer) return "box";
  const ua = navigator.userAgent;
  // newer iPads call themselves a Mac, but a Mac has no touch screen
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return /Android/.test(ua) ? "android" : "pc";
}

const subscribe = (f: () => void) => {
  watchers.add(f);
  return () => void watchers.delete(f);
};

export function InstallButton({ className }: { className: string }) {
  const { t } = useI18n();
  const how = useSyncExternalStore(subscribe, way, () => "pc" as const);
  const [steps, setSteps] = useState(false);
  async function press() {
    if (!offer) return setSteps(!steps);
    const box = offer;
    offer = null; // each offer works only once
    await box.prompt();
    changed();
  }

  const list: [typeof LuGlobe, MsgKey][] = {
    ios: [[LuGlobe, "install.ios1"], [LuShare, "install.ios2"], [LuSquarePlus, "install.ios3"]],
    android: [[LuGlobe, "install.android1"], [LuEllipsisVertical, "install.android2"], [LuSquarePlus, "install.android3"]],
    pc: [[LuSquarePlus, "install.pc"]],
    done: [[LuCheck, "install.done"]],
    box: [],
  }[how] as [typeof LuGlobe, MsgKey][];

  return (
    <div>
      <Button variant="ghost" onClick={press} aria-expanded={how === "box" ? undefined : steps} className={className}>
        <LuSmartphone className="text-pri" /> {t("install.button")}
      </Button>
      {steps && how !== "box" && (
        <ol className="mt-2 space-y-3 rounded-xl bg-sub p-3">
          {list.map(([Icon, key], i) => (
            <li key={key} className="flex items-center gap-3">
              <Icon size={22} className="shrink-0 text-pri" />
              <span>
                {list.length > 1 && `${i + 1}. `}
                {t(key)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
