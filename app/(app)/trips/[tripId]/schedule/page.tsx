"use client";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { DndContext, MeasuringStrategy, closestCenter, pointerWithin, useDroppable, type CollisionDetection, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { IconType } from "react-icons";
import { FaFilePdf } from "react-icons/fa";
import { LuBedDouble, LuCalendarPlus, LuCamera, LuInfo, LuMap, LuMapPin, LuMessageCircle, LuPencil, LuPlus, LuShare2, LuShoppingBag, LuStar, LuTrainFront, LuTrash2, LuTriangleAlert, LuUtensils } from "react-icons/lu";
import { useConfirm } from "@/components/confirm";
import { DateField } from "@/components/date-field";
import { SwipeAway } from "@/components/gestures";
import { FileChips, FilePicker } from "@/components/plan-files";
import { PlacePicker } from "@/components/place-picker";
import { Sortable, useDragSensors } from "@/components/sortable";
import { useTrip } from "@/components/trip";
import { TripPdf } from "@/components/trip-pdf";
import { Button, Card, Empty, Fab, Field, Header, Sheet, Skeleton, cx, inputClass } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { useDraft } from "@/lib/use-draft";
import { addDays, dayDiff, fmtDate, fmtTime, nowTime, todayStr } from "@/lib/dates";
import { planText, whatsappUrl } from "@/lib/share";
import { PLAN_CATEGORIES, type Attachment, type Category, type Plan, type TripFile } from "@/lib/types";

const MapView = dynamic(() => import("@/components/map"), { ssr: false });

const icons: Record<Category, IconType> = {
  travel: LuTrainFront, stay: LuBedDouble, food: LuUtensils, sightseeing: LuCamera, shopping: LuShoppingBag, other: LuStar,
};

type Form = {
  id?: string; title: string; date: string; start_time: string; end_time: string; category: Category | "";
  place_name: string | null; lat: number | null; lng: number | null; notes: string; attachments: Attachment[];
};

// a day chip wins when the finger is over it; otherwise sort within the list
const collision: CollisionDetection = (args) => {
  const chip = pointerWithin(args).filter((c) => String(c.id).startsWith("day:"));
  return chip.length ? chip : closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => !String(c.id).startsWith("day:")) });
};

function DayChip({ date, n, active, onClick }: { date: string; n: number; active: boolean; onClick: () => void }) {
  const { t, lang } = useI18n();
  const { setNodeRef, isOver } = useDroppable({ id: `day:${date}` });
  const ref = useRef<HTMLButtonElement | null>(null);
  // a stable ref: re-attaching on every render loses the drop target while dragging
  const attach = useCallback(
    (el: HTMLButtonElement | null) => {
      setNodeRef(el);
      ref.current = el;
    },
    [setNodeRef],
  );
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);
  return (
    <button
      ref={attach}
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "press min-h-12 shrink-0 rounded-xl border px-3 py-1 text-left text-xs transition-colors duration-300",
        active ? "border-ink bg-ink text-bg" : "border-line bg-card text-mut",
        isOver && "!border-pri ring-2 ring-pri",
      )}
    >
      {t("plan.day", { n })}
      <span className="block font-display text-base font-bold">{fmtDate(date, lang)}</span>
    </button>
  );
}

export default function Schedule() {
  const { trip, editable, nameOfUser, members } = useTrip();
  const { t, lang } = useI18n();
  const ask = useConfirm();
  const sensors = useDragSensors();
  const { data: plans, setData, reload } = useLive(
    async () => must(await db().from("schedule_items").select("*").eq("trip_id", trip.id).order("date").order("start_time")) as Plan[],
    trip.id,
  );
  const { data: files, reload: reloadFiles } = useLive(
    async () => must(await db().from("trip_files").select("*").eq("trip_id", trip.id).order("created_at", { ascending: false })) as TripFile[],
    trip.id,
  );
  const tripFiles = files ?? [];
  const today = todayStr();
  const [picked, setPicked] = useState<string | null>(null);
  const [dir, setDir] = useState(1); // which way the cards slide in after changing the day
  const [map, setMap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [chipsH, setChipsH] = useState(64);
  const chipsRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const draft = useDraft<Form>(`draft:plan:${trip.id}`);

  // days: trip start .. latest of end date / any plan; plus plans before the start
  const last = [trip.end_date, ...(plans?.map((p) => p.date) ?? [])].filter(Boolean).sort().at(-1) ?? trip.start_date;
  const first = [trip.start_date, ...(plans?.map((p) => p.date) ?? [])].sort()[0];
  const span = Math.min(90, Math.max(0, dayDiff(first, last as string)));
  const days = Array.from({ length: span + 1 }, (_, i) => addDays(first, i));
  const [pdf, setPdf] = useState(false);
  const dayNo = (d: string) => dayDiff(trip.start_date, d) + 1;
  const day = picked ?? (days.includes(today) ? today : days.includes(trip.start_date) ? trip.start_date : days[0]);
  const all = day === "all";
  const shown = (plans ?? []).filter((p) => all || p.date === day);
  const now = nowTime();
  const isPast = (p: Plan) => p.date < today || (p.date === today && (p.end_time ?? p.start_time).slice(0, 5) < now);
  const nextToday = (plans ?? []).find((p) => p.date === today && p.start_time.slice(0, 5) >= now)?.id;
  const detail = plans?.find((p) => p.id === detailId) ?? null;

  const idx = (d: string) => (d === "all" ? -1 : days.indexOf(d));
  const pick = (d: string) => {
    if (d === day) return;
    setDir(idx(d) >= idx(day) ? 1 : -1);
    setPicked(d);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // the sticky times sit right under the sticky day chips, whatever height the chips have
  useEffect(() => {
    const el = chipsRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setChipsH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The line fills and the dots light up as you scroll. The "reading point" starts just under the sticky chips at the
  // top of the page and ends at the bottom of the screen at the end of the page, so the line is empty at the very top
  // and completely full at the very bottom.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const ul = listRef.current;
      if (!ul) return;
      const top = chipsRef.current?.getBoundingClientRect().bottom ?? 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      const anchor = top + p * (window.innerHeight - top);
      ul.style.setProperty("--fill", `${Math.max(0, Math.min(ul.offsetHeight, anchor - ul.getBoundingClientRect().top))}px`);
      ul.querySelectorAll<HTMLElement>("[data-tl]").forEach((el) => el.toggleAttribute("data-reached", el.getBoundingClientRect().top < anchor));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [day, plans]);

  // during the trip, open scrolled to what is next
  const scrolled = useRef(false);
  useEffect(() => {
    if (!plans || scrolled.current) return;
    scrolled.current = true;
    document.getElementById("now-line")?.scrollIntoView({ block: "center" });
  }, [plans]);

  const openNew = () =>
    draft.open({ title: "", date: all ? trip.start_date : day, start_time: "10:00", end_time: "", category: "", place_name: null, lat: null, lng: null, notes: "", attachments: [] });
  const openEdit = (p: Plan) =>
    draft.open({ ...p, start_time: p.start_time.slice(0, 5), end_time: p.end_time?.slice(0, 5) ?? "", category: p.category ?? "", notes: p.notes ?? "", attachments: p.attachments ?? [] });

  async function closeForm() {
    if (draft.changed() && !(await ask({ title: t("common.discardAsk"), yes: t("common.discard"), danger: true }))) return;
    draft.close();
  }

  async function save() {
    const f = draft.form!;
    if (f.end_time && f.end_time < f.start_time) return void toast.error(t("plan.badEnd"));
    setBusy(true);
    const attachments = f.attachments.map((a) => ({ file_id: a.file_id, label: a.label.trim() }));
    const hadFiles = !!plans?.find((p) => p.id === f.id)?.attachments?.length;
    const row = {
      trip_id: trip.id, title: f.title.trim(), date: f.date, start_time: f.start_time, end_time: f.end_time || null,
      category: f.category || null, place_name: f.place_name?.trim() || null, lat: f.lat, lng: f.lng, notes: f.notes.trim() || null,
      // only sent when used, so plans still save before migration 0005 has been run
      ...(attachments.length || hadFiles ? { attachments } : {}),
    };
    const { error } = f.id ? await db().from("schedule_items").update(row).eq("id", f.id) : await db().from("schedule_items").insert(row);
    setBusy(false);
    if (error) return void toast.error(t("common.error"));
    if (!f.id) draft.clear();
    draft.close();
    setPicked(all ? "all" : f.date);
    await reload();
    toast.success(t("common.saved"));
  }

  async function remove(plan: { id?: string; title: string } = draft.form!) {
    if (!(await ask({ title: t("plan.deleteAsk", { title: plan.title }), yes: t("common.delete"), danger: true }))) return;
    const { error } = await db().from("schedule_items").delete().eq("id", plan.id!);
    if (error) return void toast.error(t("common.error"));
    draft.close();
    setDetailId(null);
    await reload();
    toast.success(t("common.deleted"));
  }

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || !plans) return;
    const moved = plans.find((p) => p.id === active.id);
    if (!moved) return;
    const target = String(over.id);

    if (target.startsWith("day:")) {
      const date = target.slice(4);
      if (date === moved.date) return;
      setData(plans.map((p) => (p.id === moved.id ? { ...p, date } : p))); // optimistic
      const { error } = await db().from("schedule_items").update({ date }).eq("id", moved.id);
      if (error) toast.error(t("common.error"));
      else toast.success(t("plan.moved", { day: fmtDate(date, lang) }));
      return void reload();
    }

    const list = plans.filter((p) => p.date === moved.date);
    const from = list.findIndex((p) => p.id === moved.id);
    const to = list.findIndex((p) => p.id === target);
    if (from < 0 || to < 0 || from === to) return;
    // the time slots stay in order; the plans move between them
    const next = arrayMove(list, from, to).map((p, i) => ({ ...p, start_time: list[i].start_time, end_time: list[i].end_time }));
    const changed = next.filter((p) => {
      const old = list.find((x) => x.id === p.id)!;
      return old.start_time !== p.start_time || old.end_time !== p.end_time;
    });
    if (!changed.length) return;
    const body = changed.map((p) => `${p.title}: ${fmtTime(p.start_time)}`).join(" · ");
    if (!(await ask({ title: t("plan.reorderAsk"), body, yes: t("plan.reorderYes") }))) return;
    setData([...plans.filter((p) => p.date !== moved.date), ...next].sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time)));
    const results = await Promise.all(
      changed.map((p) => db().from("schedule_items").update({ start_time: p.start_time, end_time: p.end_time }).eq("id", p.id)),
    );
    if (results.some((r) => r.error)) toast.error(t("common.error"));
    await reload();
  }

  const share = (list: Plan[]) => {
    setShareOpen(false);
    window.open(whatsappUrl(planText(trip.name, list, dayNo, (n) => t("plan.day", { n }), lang)), "_blank", "noopener");
  };

  const pins = shown.flatMap((p) => (p.lat != null ? [{ lat: p.lat, lng: p.lng!, label: `${fmtTime(p.start_time)} ${p.title}` }] : []));
  const f = draft.form;

  const timeText = (p: Plan) => (
    <>
      {fmtTime(p.start_time)}
      {p.end_time && <span className="font-sans text-sm font-normal text-mut"> – {fmtTime(p.end_time)}</span>}
    </>
  );

  const card = (p: Plan, i: number, handle: React.ReactNode) => {
    const Icon = icons[p.category ?? "other"];
    const after = shown[i + 1];
    const overlap = p.end_time && after && after.date === p.date && after.start_time < p.end_time;
    return (
      <div className={cx("plan-in mb-3", isPast(p) && "opacity-60")} data-tl style={{ "--d": `${Math.min(i, 8) * 70}ms`, "--dx": `${dir * 28}px` } as React.CSSProperties}>
        <div className={cx("tl-time sticky z-10 bg-bg py-1.5 font-display text-base font-bold tabular-nums", all ? "top-[var(--tstick)]" : "top-[var(--stick)]")}>
          <span className="tl-dot" />
          {timeText(p)}
        </div>
        <Card className="min-w-0 !p-3">
          <div className="flex items-start gap-1">
            <span className="flex min-h-11 min-w-0 flex-1 gap-2">
              <Icon className="mt-1.5 shrink-0 text-pri" />
              <span className="min-w-0">
                <span className="block break-words font-display text-lg font-bold leading-snug">{p.title}</span>
                {p.place_name && (
                  <span className="mt-0.5 flex items-center gap-1 text-sm text-mut">
                    <LuMapPin className="shrink-0" />
                    <span className="min-w-0 break-words">{p.place_name}</span>
                  </span>
                )}
              </span>
            </span>
            {editable && (
              <button onClick={() => openEdit(p)} aria-label={t("plan.edit")} className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line text-mut">
                <LuPencil size={18} />
              </button>
            )}
            {handle}
          </div>
          <FileChips attachments={p.attachments} files={tripFiles} />
          {overlap && (
            <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-give">
              <LuTriangleAlert /> {t("plan.overlap")}
            </p>
          )}
          <Button variant="outline" small className="mt-3 w-full" onClick={() => setDetailId(p.id)}>
            <LuInfo /> {t("plan.details")}
          </Button>
        </Card>
      </div>
    );
  };

  return (
    <>
      <Header title={t("plan.title")}>
        {!all && pins.length > 0 && (
          <button onClick={() => setMap(true)} aria-label={t("plan.map")} className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-card">
            <LuMap />
          </button>
        )}
      </Header>
      <DndContext id="plans" sensors={sensors} collisionDetection={collision} measuring={{ droppable: { strategy: MeasuringStrategy.Always } }} onDragEnd={onDragEnd}>
        <div ref={chipsRef} className="no-scrollbar sticky top-[calc(4rem+max(0px,env(safe-area-inset-top)-0.75rem))] z-20 flex gap-2 overflow-x-auto bg-bg px-4 py-2 md:mx-auto md:max-w-[40rem] md:flex-wrap md:px-6">
          <button onClick={() => pick("all")} aria-pressed={all} className={cx("press min-h-12 shrink-0 rounded-xl border px-3 text-sm font-semibold transition-colors duration-300", all ? "border-ink bg-ink text-bg" : "border-line bg-card")}>
            {t("plan.all")}
          </button>
          {days.includes(today) && day !== today && (
            <button onClick={() => pick(today)} className="press min-h-12 shrink-0 rounded-xl border border-pri px-3 text-sm font-bold text-pri">
              {t("plan.today")}
            </button>
          )}
          {days.map((d) => (
            <DayChip key={d} date={d} n={dayNo(d)} active={d === day} onClick={() => pick(d)} />
          ))}
        </div>
        <main className="tb-narrow space-y-3 px-4 pt-2">
          {shown.length > 0 && (
            <Button variant="wa" className="w-full" onClick={() => setShareOpen(true)}>
              <LuShare2 /> {t("plan.share")}
            </Button>
          )}
          {!plans ? (
            <Skeleton />
          ) : shown.length === 0 ? (
            <Empty icon={<LuCalendarPlus />} text={t("plan.empty")} />
          ) : (
            <SortableContext items={shown.map((p) => p.id)} strategy={verticalListSortingStrategy}>
              <ul
                key={day}
                ref={listRef}
                className="relative mb-28 pl-7"
                style={{ "--stick": `calc(4rem + max(0px, env(safe-area-inset-top) - 0.75rem) + ${chipsH}px)`, "--tstick": `calc(4rem + max(0px, env(safe-area-inset-top) - 0.75rem) + ${chipsH}px + 2.25rem)` } as React.CSSProperties}
              >
                <span className="tl-line" aria-hidden="true" />
                <span className="tl-fill" aria-hidden="true" />
                {shown.map((p, i) => (
                  <Fragment key={p.id}>
                    {all && p.date !== shown[i - 1]?.date && (
                      <li className="sticky top-[var(--stick)] z-10 bg-bg py-1 pt-3 font-display text-lg font-bold">
                        {t("plan.day", { n: dayNo(p.date) })} · {fmtDate(p.date, lang)}
                      </li>
                    )}
                    {p.id === nextToday && (
                      <li id="now-line" className="flex items-center gap-2 text-sm font-bold text-pri">
                        {t("plan.now")}
                        <span className="h-0.5 flex-1 bg-pri" />
                      </li>
                    )}
                    <Sortable id={p.id} disabled={!editable || all} label={t("plan.drag")}>
                      {(handle) => (
                        <SwipeAway disabled={!editable} onSwipe={() => remove(p)}>
                          {card(p, i, handle)}
                        </SwipeAway>
                      )}
                    </Sortable>
                  </Fragment>
                ))}
              </ul>
            </SortableContext>
          )}
        </main>
      </DndContext>

      {pdf && plans && <TripPdf trip={trip} plans={plans} people={members} onDone={() => setPdf(false)} />}

      {editable && (
        <Fab onClick={openNew}>
          <LuPlus /> {t("plan.add")}
        </Fab>
      )}

      <Sheet open={shareOpen} onClose={() => setShareOpen(false)} title={t("plan.shareTitle")}>
        <div className="space-y-2 pb-2">
          {!all && (
            <Button variant="wa" className="w-full" onClick={() => share(shown)}>
              <LuMessageCircle /> {t("plan.shareDay")}
            </Button>
          )}
          <Button className="w-full" onClick={() => share(plans ?? [])}>
            <LuMessageCircle /> {t("plan.shareAll")}
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              setShareOpen(false);
              setPdf(true);
            }}
          >
            <FaFilePdf className="text-[#e2231a]" /> {t("plan.pdf")}
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={detail !== null}
        onClose={() => setDetailId(null)}
        title={detail?.title ?? ""}
        footer={
          detail &&
          editable && (
            <Button
              className="w-full"
              onClick={() => {
                openEdit(detail);
                setDetailId(null);
              }}
            >
              <LuPencil /> {t("plan.edit")}
            </Button>
          )
        }
      >
        {detail && (
          <>
            <p className="font-display text-lg font-bold">
              {t("plan.day", { n: dayNo(detail.date) })} · {fmtDate(detail.date, lang)}
              <span className="block text-base">{timeText(detail)}</span>
            </p>
            {detail.category && (
              <p className="flex items-center gap-2 text-mut">
                {(() => {
                  const Icon = icons[detail.category];
                  return <Icon className="text-pri" />;
                })()}
                {t(`cat.${detail.category}`)}
              </p>
            )}
            {detail.place_name && (
              <p className="flex items-center gap-2">
                <LuMapPin className="shrink-0 text-pri" /> {detail.place_name}
              </p>
            )}
            {detail.lat != null && <MapView pins={[{ lat: detail.lat, lng: detail.lng!, label: detail.place_name ?? detail.title }]} zoom={11} className="h-56" />}
            {detail.notes && <p className="whitespace-pre-wrap break-words rounded-xl bg-sub px-3 py-2">{detail.notes}</p>}
            <FileChips attachments={detail.attachments} files={tripFiles} />
            {detail.updated_by && <p className="text-sm text-mut">{t("common.lastEdited", { name: nameOfUser(detail.updated_by) })}</p>}
          </>
        )}
      </Sheet>

      <Sheet open={map} onClose={() => setMap(false)} title={t("plan.map")}>
        {map && <MapView pins={pins} className="h-[60dvh]" />}
        {pins.length === 0 && <p>{t("plan.noPlaces")}</p>}
      </Sheet>

      <Sheet
        open={f !== null}
        onClose={closeForm}
        title={t(f?.id ? "plan.edit" : "plan.add")}
        footer={
          <div className="flex gap-2">
            {f?.id && (
              <Button variant="danger" onClick={() => remove()} aria-label={t("common.delete")}>
                <LuTrash2 />
              </Button>
            )}
            <Button className="flex-1" onClick={save} disabled={busy || !f?.title.trim() || !f?.date || !f?.start_time}>
              {t("common.save")}
            </Button>
          </div>
        }
      >
        {f && (
          <>
            <Field label={t("plan.what")}>
              <input className={inputClass} value={f.title} maxLength={120} onChange={(e) => draft.update({ title: e.target.value })} enterKeyHint="next" />
            </Field>
            <Field label={t("plan.date")}>
              <DateField value={f.date} onChange={(v) => draft.update({ date: v })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("plan.start")}>
                <input className={inputClass} type="time" value={f.start_time} onChange={(e) => draft.update({ start_time: e.target.value })} />
              </Field>
              <Field label={t("plan.end")} hint={t("common.optional")}>
                <input className={inputClass} type="time" value={f.end_time} onChange={(e) => draft.update({ end_time: e.target.value })} />
              </Field>
            </div>
            <div>
              <p className="mb-1 text-sm font-semibold">{t("plan.category")}</p>
              <div className="grid grid-cols-3 gap-2">
                {PLAN_CATEGORIES.map((c) => {
                  const Icon = icons[c];
                  return (
                    <button
                      type="button"
                      key={c}
                      aria-pressed={f.category === c}
                      onClick={() => draft.update({ category: f.category === c ? "" : c })}
                      className={cx("press flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-1 text-xs font-semibold", f.category === c ? "border-pri bg-pri/10" : "border-line")}
                    >
                      <Icon size={20} />
                      {t(`cat.${c}`)}
                    </button>
                  );
                })}
              </div>
            </div>
            <PlacePicker value={f} onChange={(p) => draft.update(p)} />
            <Field label={t("plan.notes")} hint={t("common.optional")}>
              <textarea className={`${inputClass} h-24 py-2`} value={f.notes} maxLength={1000} onChange={(e) => draft.update({ notes: e.target.value })} />
            </Field>
            <FilePicker tripId={trip.id} files={tripFiles} value={f.attachments} onChange={(attachments) => draft.update({ attachments })} onUploaded={reloadFiles} />
          </>
        )}
      </Sheet>
    </>
  );
}
