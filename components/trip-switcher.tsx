"use client";
// The trip name at the top of every trip screen; with two or more trips it switches between them (D-082, D-086).
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LuCheck, LuChevronDown } from "react-icons/lu";
import { Sheet, cx } from "@/components/ui";
import { useLinkMenu } from "@/lib/back-close";
import { fmtDate } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import type { Trip } from "@/lib/types";

export function TripSwitcher() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [, , tripId, ...section] = usePathname().split("/");
  const { open, show, close, follow } = useLinkMenu();
  const { data: trips } = useLive(async () => must(await db().from("trips").select("*").order("start_date")) as Trip[], "trips");
  // two lines must still fit the header's height: pages pin their own bars right under it
  const title = <span className="line-clamp-2 break-words leading-[1.375rem]">{trips?.find((x) => x.id === tripId)?.name}</span>;
  if ((trips?.length ?? 0) < 2) return title;

  const href = (id: string) => ["/trips", id, ...section].join("/");
  const row = (x: Trip) => (
    <li key={x.id}>
      {/* stays on the same screen (plan, expenses...) of the other trip */}
      <Link href={href(x.id)} replace onClick={() => follow(href(x.id))} className={cx("press flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2", x.id === tripId ? "border-pri bg-pri/10" : "border-line")}>
        <span className="min-w-0 flex-1">
          <span className="block break-words font-semibold leading-snug">{x.name}</span>
          <span className="block text-sm text-mut">
            {fmtDate(x.start_date, lang)}
            {x.end_date && ` – ${fmtDate(x.end_date, lang)}`}
          </span>
        </span>
        {x.id === tripId && <LuCheck className="shrink-0 text-pri" />}
      </Link>
    </li>
  );

  return (
    <>
      <button type="button" onClick={show} aria-haspopup="dialog" className="press -ml-1 flex max-w-full items-center gap-1 rounded-lg px-1 text-left">
        {title}
        <LuChevronDown size={22} className="shrink-0 text-pri" />
      </button>
      <Sheet
        from="top"
        open={open}
        onClose={close}
        title={t("trips.switch")}
        footer={
          <button type="button" onClick={() => router.replace("/")} className="press min-h-12 w-full rounded-xl border border-line font-semibold">
            {t("trips.title")}
          </button>
        }
      >
        <ul className="space-y-2">{trips?.filter((x) => !x.ended_at).map(row)}</ul>
        {trips?.some((x) => x.ended_at) && (
          <>
            <h3 className="pt-1 text-base font-bold text-mut">{t("trips.past")}</h3>
            <ul className="space-y-2">{trips.filter((x) => x.ended_at).reverse().map(row)}</ul>
          </>
        )}
      </Sheet>
    </>
  );
}
