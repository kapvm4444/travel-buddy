"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LuBackpack, LuCalendarDays, LuMapPin, LuPaperclip, LuSettings, LuUserPlus, LuWallet } from "react-icons/lu";
import { Avatar } from "@/components/avatar";
import { useTrip } from "@/components/trip";
import { Card, Header } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { dayDiff, fmtDate, fmtTime, nowTime, todayStr } from "@/lib/dates";
import { inr } from "@/lib/money";
import type { Plan } from "@/lib/types";

function CountUp({ to, format = String }: { to: number; format?: (n: number) => string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, unknown during server render
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(to);
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 700);
      setN(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <>{format(n)}</>;
}

export default function TripHome() {
  const { trip, members } = useTrip();
  const { t, lang } = useI18n();
  const base = `/trips/${trip.id}`;
  const { data } = useLive(async () => {
    const [plans, expenses, packing, files] = await Promise.all([
      db().from("schedule_items").select("*").eq("trip_id", trip.id).order("date").order("start_time"),
      db().from("expenses").select("amount_paise").eq("trip_id", trip.id),
      db().from("packing_items").select("packed").eq("trip_id", trip.id),
      db().from("trip_files").select("id").eq("trip_id", trip.id),
    ]);
    return { plans: must(plans) as Plan[], expenses: must(expenses), packing: must(packing), files: must(files) };
  }, trip.id);

  const today = todayStr();
  const toStart = dayDiff(today, trip.start_date);
  const total = trip.end_date ? dayDiff(trip.start_date, trip.end_date) + 1 : null;
  const finished = Boolean(trip.ended_at) || Boolean(trip.end_date && today > trip.end_date);
  const next = data?.plans.find((p) => p.date > today || (p.date === today && p.start_time.slice(0, 5) >= nowTime()));
  const stops = [...new Set(data?.plans.flatMap((p) => (p.place_name ? [p.place_name.split(",")[0]] : [])) ?? [])].slice(0, 4);
  const reached = new Set(data?.plans.filter((p) => p.date <= today && p.place_name).map((p) => p.place_name!.split(",")[0]));
  // total days of the trip, counted like the Plan page's day chips (plans outside the dates stretch it)
  const span = [trip.start_date, trip.end_date, ...(data?.plans.map((p) => p.date) ?? [])].filter(Boolean).sort() as string[];
  const tripDays = Math.min(91, dayDiff(span[0], span[span.length - 1]) + 1);
  const spent = data?.expenses.reduce((n, e) => n + Number(e.amount_paise), 0) ?? 0;

  const tiles = [
    [`${base}/schedule`, LuCalendarDays, String(data ? tripDays : "…"), t("home.days")],
    [`${base}/expenses`, LuWallet, data ? inr(spent) : "…", t("home.spent")],
    [`${base}/packing`, LuBackpack, data ? `${data.packing.filter((p) => p.packed).length} / ${data.packing.length}` : "…", t("home.packed")],
    [`${base}/files`, LuPaperclip, String(data?.files.length ?? "…"), t("home.filesCount")],
  ] as const;

  return (
    <>
      <Header back="/">
        <Link href={`${base}/settings`} aria-label={t("members.title")} className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-card">
          <LuSettings />
        </Link>
      </Header>
      <main className="space-y-3 px-4 pt-2 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0">
        <div className="space-y-3">
        <section className="rise rounded-2xl border border-line bg-[#09090b] p-4 text-[#fafafa] dark:bg-card">
          <p className="flex items-center gap-2 text-sm text-[#a1a1aa]">
            <LuCalendarDays />
            {fmtDate(trip.start_date, lang)}
            {trip.end_date && ` – ${fmtDate(trip.end_date, lang)}`}
          </p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3">
            {finished ? (
              <span className="font-display text-4xl font-extrabold">{t("home.over")}</span>
            ) : toStart > 0 ? (
              <>
                <span className="font-display text-7xl font-extrabold leading-none text-pri">
                  <CountUp to={toStart} />
                </span>
                <span className="text-lg font-semibold">{t("home.daysToGo")}</span>
              </>
            ) : (
              <span className="font-display text-4xl font-extrabold text-pri">
                {total ? t("home.dayOf", { day: 1 - toStart, total }) : t("plan.day", { n: 1 - toStart })}
              </span>
            )}
          </p>
          {stops.length > 1 && (
            <ol className="mt-4 grid auto-cols-fr grid-flow-col">
              {stops.map((s, i) => (
                <li key={s} className="relative min-w-0 pt-4 text-center text-xs text-[#a1a1aa]">
                  {i > 0 && <span className={`absolute right-1/2 top-[5px] h-0.5 w-full ${reached.has(s) ? "bg-pri" : "bg-[#3f3f46]"}`} />}
                  <span className={`absolute left-1/2 top-0 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 ${reached.has(s) ? "border-pri bg-pri" : "border-[#71717a] bg-[#09090b]"}`} />
                  <span className="block truncate px-1">{s}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="rise flex items-center justify-between gap-2" style={{ animationDelay: "55ms" }}>
          <Link href={`${base}/settings`} className="flex min-w-0 -space-x-2" aria-label={t("home.people")}>
            {members.slice(0, 7).map((p) => (
              <Avatar key={p.id} seed={p.avatar_seed} path={p.avatar_path} name={p.name} />
            ))}
            {members.length > 7 && <span className="grid h-9 w-9 place-items-center rounded-full bg-sub text-xs font-bold">+{members.length - 7}</span>}
          </Link>
          <Link href={`${base}/settings`} className="press flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-line bg-card px-3 text-sm font-semibold">
            <LuUserPlus /> {t("home.invite")}
          </Link>
        </div>

        <Link href={`${base}/schedule`} className="press rise block" style={{ animationDelay: "110ms" }}>
          <Card className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pri/10 text-xl text-pri">
              <LuMapPin />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-mut">{t("home.next")}</p>
              <p className="truncate font-display text-lg font-bold">
                {next ? `${fmtDate(next.date, lang)} · ${fmtTime(next.start_time)} · ${next.title}` : t("home.noNext")}
              </p>
            </div>
          </Card>
        </Link>

        </div>
        <div className="grid grid-cols-2 gap-3">
          {tiles.map(([href, Icon, value, label], i) => (
            <Link key={href} href={href} className="press rise block min-w-0" style={{ animationDelay: `${165 + i * 55}ms` }}>
              <Card className="h-full">
                <Icon size={22} className="text-pri" />
                <p className="mt-2 truncate font-display text-2xl font-bold">{value}</p>
                <p className="text-sm text-mut">{label}</p>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
