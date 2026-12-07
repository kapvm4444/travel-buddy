"use client";
import { createContext, useContext, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { db } from "@/lib/supabase/client";
import { signOut } from "@/app/account-actions";
import { must, useLive } from "@/lib/use-live";
import { useI18n } from "@/lib/i18n";
import type { Profile } from "@/lib/types";
import { LoadFailed } from "./load-failed";
import { Skeleton } from "./ui";

const Ctx = createContext<{ me: Profile; reload: () => Promise<void> } | null>(null);
export const useMe = () => useContext(Ctx)!;

export function MeProvider({ children }: { children: React.ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const path = usePathname();
  const { data: me, reload, failed } = useLive(
    async () => {
      const r = await db().from("profiles").select("*").maybeSingle();
      // a valid login for an account that no longer exists (deleted by the admin): back to sign-in, not a dead end
      if (!r.error && !r.data) {
        await signOut();
        location.replace("/login");
      }
      return must(r) as Profile;
    },
    "me",
  );

  useEffect(() => {
    if (!me) return;
    if (me.blocked) {
      toast.error(t("login.blocked"));
      signOut().then(() => location.replace("/login"));
    } else if (!me.name && path !== "/onboarding") {
      router.replace(`/onboarding?next=${encodeURIComponent(path)}`);
    }
  }, [me, path]); // eslint-disable-line react-hooks/exhaustive-deps

  // the saved language follows the person to a new phone
  useEffect(() => {
    if (me?.name && me.language !== lang && !document.cookie.includes("lang=")) setLang(me.language);
  }, [me]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!me) {
    return (
      <div className="mx-auto max-w-[480px] p-4">
        {failed ? <LoadFailed onRetry={reload} /> : <Skeleton />}
      </div>
    );
  }
  return <Ctx.Provider value={{ me, reload }}>{children}</Ctx.Provider>;
}
