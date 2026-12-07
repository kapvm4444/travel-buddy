"use client";
import { signOut } from "@/app/account-actions";
import { useI18n } from "@/lib/i18n";
import { useConfirm } from "./confirm";

/** Asks first, then ends the login on this phone only. */
export function useLogOut() {
  const { t } = useI18n();
  const ask = useConfirm();
  return async () => {
    if (!(await ask({ title: t("profile.signOutAsk"), yes: t("profile.signOut") }))) return;
    await signOut();
    location.replace("/login");
  };
}
