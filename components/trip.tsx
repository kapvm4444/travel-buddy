"use client";
import { createContext, useContext } from "react";
import Link from "next/link";
import { useEffect } from "react";
import { useParams, usePathname } from "next/navigation";
import { LuBackpack, LuCalendarDays, LuHouse, LuPaperclip, LuRoute, LuWallet } from "react-icons/lu";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { useI18n } from "@/lib/i18n";
import { LAST_TRIP_KEY, OPENED_KEY } from "@/lib/trips";
import type { Person, Trip } from "@/lib/types";
import { LoadFailed } from "./load-failed";
import { useMe } from "./me";
import { Skeleton, cx } from "./ui";

type TripCtx = {
  trip: Trip;
  /** everyone ever on the trip (for names in history) */
  people: Person[];
  /** current members */
  members: Person[];
  mine: Person | undefined;
  editable: boolean;
  isCreator: boolean;
  person: (memberId: string) => Person | undefined;
  nameOfUser: (userId: string | null) => string;
  reload: () => Promise<void>;
};
const Ctx = createContext<TripCtx | null>(null);
export const useTrip = () => useContext(Ctx)!;

export function TripProvider({ children }: { children: React.ReactNode }) {
  const { tripId } = useParams<{ tripId: string }>();
  const { me } = useMe();
  const { t } = useI18n();
  const path = usePathname();
  const { data, reload, failed } = useLive(async () => {
    const [trip, people] = await Promise.all([
      db().from("trips").select("*").eq("id", tripId).single(),
      db().rpc("trip_people", { p_trip: tripId }),
    ]);
    return { trip: must(trip) as Trip, people: must(people) as Person[] };
  }, tripId);

  // the next time the app is opened, it opens this trip again (D-082)
  useEffect(() => {
    if (!data) return;
    try {
      localStorage.setItem(LAST_TRIP_KEY(me.id), tripId);
      // opened straight on a trip (link, reload): "My trips" must not jump back to it
      sessionStorage.setItem(OPENED_KEY, "1");
    } catch {}
  }, [data, me.id, tripId]);

  if (!data) {
    return (
      <div className="mx-auto max-w-[480px] p-4">
        {failed ? (
          <div className="space-y-3">
            <LoadFailed onRetry={reload} />
            <Link href="/" className="block text-center font-semibold underline">
              {t("trips.title")}
            </Link>
          </div>
        ) : (
          <Skeleton />
        )}
      </div>
    );
  }

  const { trip, people } = data;
  const base = `/trips/${tripId}`;
  const tabs = [
    [base, LuHouse, "tab.trip"],
    [`${base}/schedule`, LuCalendarDays, "tab.plan"],
    [`${base}/expenses`, LuWallet, "tab.money"],
    [`${base}/packing`, LuBackpack, "tab.packing"],
    [`${base}/files`, LuPaperclip, "tab.files"],
  ] as const;

  const value: TripCtx = {
    trip,
    people,
    members: people.filter((p) => !p.removed),
    mine: people.find((p) => p.user_id === me.id),
    editable: !trip.ended_at,
    isCreator: trip.created_by === me.id,
    person: (id) => people.find((p) => p.id === id),
    nameOfUser: (id) => (id === me.id ? t("common.you") : (people.find((p) => p.user_id === id)?.name ?? "—")),
    reload,
  };

  return (
    <Ctx.Provider value={value}>
      <div className="pb-[calc(9rem+env(safe-area-inset-bottom))] md:pb-28 md:pl-60">
        {trip.ended_at && <p className="bg-sub px-4 py-2 text-center text-sm font-semibold">{t("trips.ended")}</p>}
        {children}
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-[480px] grid-cols-5 border-t border-line bg-card pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:inset-y-0 md:right-auto md:mx-0 md:flex md:w-60 md:flex-col md:gap-1 md:border-t-0 md:border-r md:p-3">
        <Link href="/" className="mb-3 hidden items-center gap-2 px-3 py-2 font-display text-xl font-extrabold md:flex">
          <LuRoute className="text-pri" /> {t("app.name")}
        </Link>
        {tabs.map(([href, Icon, key]) => {
          const on = path === href || (href !== base && path.startsWith(href + "/")); // sub pages keep their tab lit
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cx("flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-xs md:min-h-12 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-base", on ? "font-bold md:bg-sub" : "text-mut md:hover:bg-sub")}>
              <Icon size={22} className={on ? "text-pri" : undefined} />
              <span className="line-clamp-2 max-w-full px-0.5 text-center leading-tight md:text-left">{t(key)}</span>
            </Link>
          );
        })}
      </nav>
    </Ctx.Provider>
  );
}
