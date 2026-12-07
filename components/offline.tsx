"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

export function Offline() {
  const { t } = useI18n();
  const [off, setOff] = useState(false);
  useEffect(() => {
    const check = () => setOff(!navigator.onLine);
    check();
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => {
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
    };
  }, []);
  return off ? <p role="status" className="bg-ink px-4 py-2 text-center text-sm font-semibold text-bg">{t("common.offline")}</p> : null;
}
