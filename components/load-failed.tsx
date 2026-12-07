"use client";
// Shown when the app cannot load what it needs. Gives a way out: try again, or wipe this phone's
// login and saved data and start with a fresh session.
import { LuLogOut, LuRefreshCw } from "react-icons/lu";
import { useI18n } from "@/lib/i18n";
import { Button, Card } from "./ui";

const KEEP = ["theme"];

export function startFresh() {
  try {
    Object.keys(localStorage).filter((k) => !KEEP.includes(k)).forEach((k) => localStorage.removeItem(k));
    sessionStorage.clear();
  } catch {}
  location.replace("/api/reset");
}

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <Card role="alert" className="space-y-3">
      <p className="font-semibold text-give">{t("common.error")}</p>
      <Button className="w-full" onClick={onRetry}>
        <LuRefreshCw /> {t("common.retry")}
      </Button>
      <Button variant="outline" className="w-full" onClick={startFresh}>
        <LuLogOut /> {t("common.fresh")}
      </Button>
      <p className="text-sm text-mut">{t("common.freshHint")}</p>
    </Card>
  );
}
