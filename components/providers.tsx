"use client";
import { useEffect } from "react";
import { Toaster } from "sonner";
import { I18nProvider } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { applyTheme } from "@/lib/theme";
import { ConfirmProvider } from "./confirm";
import { FeaturesProvider, type Features } from "./features";

export function Providers({ lang, features, children }: { lang: Lang; features: Features; children: React.ReactNode }) {
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyTheme();
    mq.addEventListener("change", follow);
    return () => mq.removeEventListener("change", follow);
  }, []);
  return (
    <FeaturesProvider value={features}>
    <I18nProvider initial={lang}>
      <ConfirmProvider>{children}</ConfirmProvider>
      <Toaster position="top-center" duration={2200} offset={64} mobileOffset={64} />
    </I18nProvider>
    </FeaturesProvider>
  );
}
