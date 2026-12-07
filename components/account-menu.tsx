"use client";
// On trip screens: one avatar button that opens a menu with the ways out of the trip (D-083).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LuInbox, LuLogOut, LuLuggage, LuSettings, LuUser } from "react-icons/lu";
import { Avatar } from "@/components/avatar";
import { InstallButton } from "@/components/install";
import { useLogOut } from "@/components/log-out";
import { useMe } from "@/components/me";
import { Sheet } from "@/components/ui";
import { useLinkMenu } from "@/lib/back-close";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import type { Invite } from "@/lib/types";

export function AccountMenu() {
  const { me } = useMe();
  const { t } = useI18n();
  const path = usePathname();
  const tripId = path.match(/^\/trips\/([^/]+)/)?.[1];
  const { open, show, close, follow } = useLinkMenu();
  const logOut = useLogOut();
  const { data: invites } = useLive(async () => must(await db().rpc("my_invites")) as Invite[], "invites");
  const count = invites?.length ?? 0;

  const row = "press flex min-h-14 items-center gap-3 rounded-xl border border-line px-3 font-semibold";
  /** `replace` and no closing on click: see useLinkMenu */
  const to = (href: string) => ({ href, replace: true, onClick: () => follow(href), className: row });

  return (
    <>
      <button type="button" onClick={show} aria-label={t("menu.title")} aria-haspopup="dialog" className="press relative grid h-11 w-11 shrink-0 place-items-center">
        <Avatar seed={me.avatar_seed} path={me.avatar_path} size={40} name={me.name} />
        {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-pri px-1 text-xs font-bold text-onpri">{count}</span>}
      </button>
      <Sheet open={open} onClose={close} title={t("menu.title")}>
        <div className="space-y-2 pb-2">
          <Link {...to("/")}>
            <LuLuggage className="text-pri" /> {t("trips.title")}
          </Link>
          <Link {...to("/inbox")}>
            <LuInbox className="text-pri" />
            <span className="flex-1">{t("inbox.title")}</span>
            {count > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-pri px-1.5 text-sm font-bold text-onpri">{count}</span>}
          </Link>
          <Link {...to("/profile")}>
            <LuUser className="text-pri" /> {t("profile.title")}
          </Link>
          {tripId && (
            <Link {...to(`/trips/${tripId}/settings`)}>
              <LuSettings className="text-pri" /> {t("members.title")}
            </Link>
          )}
          {/* same look as the rows above */}
          <InstallButton className="w-full !min-h-14 !justify-start !gap-3 border border-line !px-3" />
          <button type="button" onClick={logOut} className={`${row} w-full text-give`}>
            <LuLogOut /> {t("profile.signOut")}
          </button>
        </div>
      </Sheet>
    </>
  );
}
