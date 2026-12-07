"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LuCalendarDays, LuChevronRight, LuInbox, LuLuggage, LuPlus } from "react-icons/lu";
import { Avatar } from "@/components/avatar";
import { useConfirm } from "@/components/confirm";
import { DateField } from "@/components/date-field";
import { useMe } from "@/components/me";
import { Button, Card, Empty, Fab, Field, Header, Sheet, Skeleton, inputClass } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { fmtDate, todayStr } from "@/lib/dates";
import { LAST_TRIP_KEY, OPENED_KEY, pickTrip } from "@/lib/trips";
import type { Invite, Trip } from "@/lib/types";

export default function Trips() {
  const { t, lang } = useI18n();
  const { me } = useMe();
  const router = useRouter();
  const { data: trips } = useLive(
    async () => must(await db().from("trips").select("*").order("start_date")) as Trip[],
    "trips",
  );
  const { data: invites } = useLive(async () => must(await db().rpc("my_invites")) as Invite[], "invites");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", start: todayStr(), end: "" });
  const [busy, setBusy] = useState(false);
  const ask = useConfirm();

  // First time "My trips" is reached after opening the app or signing in: jump into the last trip, else the trip on now or
  // starting soonest. If every trip is over, stay here. Later visits (the back arrow) are left alone.
  const [deciding, setDeciding] = useState(true);
  useEffect(() => {
    if (!trips) return;
    let go: string | undefined;
    try {
      if (!sessionStorage.getItem(OPENED_KEY)) {
        sessionStorage.setItem(OPENED_KEY, "1");
        go = pickTrip(trips, todayStr(), localStorage.getItem(LAST_TRIP_KEY(me.id)))?.id;
      }
    } catch {}
    if (go) router.replace(`/trips/${go}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage decides, unknown during server render
    else setDeciding(false);
  }, [trips, me.id, router]);

  async function closeNew() {
    if (form.name.trim() && !(await ask({ title: t("common.discardAsk"), yes: t("common.discard"), danger: true }))) return;
    setForm({ name: "", start: todayStr(), end: "" });
    setOpen(false);
  }

  async function create() {
    if (form.end && form.end < form.start) return toast.error(t("trips.endBefore"));
    setBusy(true);
    const { data, error } = await db().rpc("create_trip", { p_name: form.name, p_start: form.start, p_end: form.end || null });
    setBusy(false);
    if (error) return toast.error(t("common.error"));
    router.push(`/trips/${data}`);
  }

  const card = (trip: Trip, i: number) => (
    <Link key={trip.id} href={`/trips/${trip.id}`} className="press rise block" style={{ animationDelay: `${i * 55}ms` }}>
      <Card className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-bold">{trip.name}</h2>
          <p className="flex items-center gap-2 text-sm text-mut">
            <LuCalendarDays />
            {fmtDate(trip.start_date, lang)}
            {trip.end_date && ` – ${fmtDate(trip.end_date, lang)}`}
          </p>
        </div>
        <LuChevronRight className="shrink-0 text-mut" />
      </Card>
    </Link>
  );

  return (
    <>
      <Header title={t("trips.title")}>
        <Link href="/inbox" aria-label={t("inbox.title")} className="press relative grid h-11 w-11 place-items-center rounded-xl border border-line bg-card text-xl">
          <LuInbox />
          {!!invites?.length && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-pri px-1 text-xs font-bold text-onpri">{invites.length}</span>
          )}
        </Link>
        <Link href="/profile" aria-label={t("profile.title")} className="press grid h-11 w-11 place-items-center">
          <Avatar seed={me.avatar_seed} path={me.avatar_path} size={40} name={me.name} />
        </Link>
      </Header>
      <main className="space-y-3 px-4 pb-32 pt-2 md:grid md:grid-cols-2 md:content-start md:gap-3 md:space-y-0 lg:grid-cols-3">
        {!trips || deciding ? (
          <div className="col-span-full">
            <Skeleton />
          </div>
        ) : trips.length === 0 ? (
          <div className="col-span-full">
            <Empty icon={<LuLuggage />} text={t("trips.empty")} />
          </div>
        ) : (
          <>
            {trips.filter((x) => !x.ended_at).map(card)}
            {trips.some((x) => x.ended_at) && <h2 className="col-span-full pt-4 text-lg font-bold text-mut">{t("trips.past")}</h2>}
            {trips.filter((x) => x.ended_at).reverse().map(card)}
          </>
        )}
      </main>
      <Fab onClick={() => setOpen(true)}>
        <LuPlus />
        {t("trips.new")}
      </Fab>
      <Sheet
        open={open}
        onClose={closeNew}
        title={t("trips.new")}
        footer={
          <Button className="w-full" onClick={create} disabled={busy || !form.name.trim() || !form.start}>
            {t("trips.create")}
          </Button>
        }
      >
        <Field label={t("trips.name")}>
          <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} />
        </Field>
        <Field label={t("trips.start")}>
          <DateField value={form.start} onChange={(v) => setForm({ ...form, start: v })} />
        </Field>
        <Field label={t("trips.end")} hint={t("common.optional")}>
          <DateField clearable min={form.start} value={form.end} onChange={(v) => setForm({ ...form, end: v })} />
        </Field>
      </Sheet>
    </>
  );
}
