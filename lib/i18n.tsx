"use client";
// Two languages, one dictionary lookup. No i18n library needed (D-047).
import { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import en from "@/messages/en.json";
import gu from "@/messages/gu.json";
import type { Lang } from "./types";

export type MsgKey = keyof typeof en;
const dict: Record<Lang, Record<string, string>> = { en, gu };

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (key: MsgKey, vars?: Record<string, string | number>) => string };
const I18n = createContext<Ctx | null>(null);

export function I18nProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const [lang, set] = useState<Lang>(initial);
  const router = useRouter();
  const setLang = (l: Lang) => {
    set(l);
    document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    router.refresh();
  };
  const t: Ctx["t"] = (key, vars) =>
    (dict[lang][key] ?? dict.en[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => String(vars?.[k] ?? m));
  return <I18n.Provider value={{ lang, setLang, t }}>{children}</I18n.Provider>;
}

export const useI18n = () => useContext(I18n)!;
