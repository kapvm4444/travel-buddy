"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { IconType } from "react-icons";
import { LuBedDouble, LuCamera, LuCarTaxiFront, LuCheck, LuChevronRight, LuPlus, LuReceipt, LuShoppingBag, LuStar, LuTicket, LuTrash2, LuUtensils, LuWallet } from "react-icons/lu";
import { Avatar } from "@/components/avatar";
import { useConfirm } from "@/components/confirm";
import { DateField } from "@/components/date-field";
import { useTrip } from "@/components/trip";
import { Button, Card, Empty, Fab, Field, Header, Sheet, Skeleton, cx, inputClass } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { useDraft } from "@/lib/use-draft";
import { dayDiff, fmtDate, todayStr } from "@/lib/dates";
import { equalSplit, inr, toPaise } from "@/lib/money";
import { uploadTripFile, FileProblem } from "@/lib/files";
import { previewFile } from "@/components/file-preview";
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory, type TripFile } from "@/lib/types";

const PAGE = 20; // expenses loaded at a time

/** The light list used for the totals, the day chips and the "by" cards: no titles, no splits. */
type Light = { id: string; amount_paise: number; spent_on: string | null; category: ExpenseCategory | null };

const icons: Record<ExpenseCategory, IconType> = {
  food: LuUtensils, transport: LuCarTaxiFront, stay: LuBedDouble, tickets: LuTicket, shopping: LuShoppingBag, other: LuStar,
};

type Form = {
  id?: string; title: string; amount: string; spent_on: string; ids: string[]; split: "equal" | "exact";
  exact: Record<string, string>; category: ExpenseCategory | ""; bill_file_id: string | null; paid_by: string;
  who: "all" | "some"; // Everyone, or only the people picked below
};

function Chip({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);
  return (
    <button ref={ref} onClick={onClick} aria-pressed={active} className={cx("press min-h-12 shrink-0 rounded-xl border px-3 text-left transition-colors duration-300", active ? "border-ink bg-ink text-bg" : "border-line bg-card text-mut", className)}>
      {children}
    </button>
  );
}

export default function Expenses() {
  const { trip, members, mine, person, editable, nameOfUser } = useTrip();
  const { t, lang } = useI18n();
  const ask = useConfirm();
  const draft = useDraft<Form>(`draft:expense:${trip.id}`);
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState("");

  const [picked, setPicked] = useState<string>("all"); // "all", "general" (no date) or a date
  const [dir, setDir] = useState(1); // which way the list slides in after picking another day
  const [limit, setLimit] = useState(PAGE);

  // small numbers for the top card, the day chips and the "by" cards (a few columns, whatever the trip size)
  const { data: info, reload: reloadInfo } = useLive(async () => {
    const [e, mySplits, f] = await Promise.all([
      db().from("expenses").select("id,amount_paise,spent_on,category").eq("trip_id", trip.id),
      mine ? db().from("expense_splits").select("share_paise").eq("trip_id", trip.id).eq("member_id", mine.id) : Promise.resolve({ data: [], error: null }),
      db().from("trip_files").select("*").eq("trip_id", trip.id),
    ]);
    return {
      all: must(e) as Light[],
      myShare: (must(mySplits) as { share_paise: number }[]).reduce((n, x) => n + x.share_paise, 0),
      files: must(f) as TripFile[],
    };
  }, trip.id);

  const all = info?.all ?? [];
  const total = all.reduce((n, e) => n + e.amount_paise, 0);
  const files = info?.files ?? [];
  // chips: only days that have expenses, plus "General" (no date) when there are such expenses
  const days = [...new Set(all.flatMap((e) => (e.spent_on ? [e.spent_on] : [])))].sort();
  const order = ["all", ...days, ...(all.some((e) => !e.spent_on) ? ["general"] : [])];
  const sel = !info || order.includes(picked) ? picked : "all"; // the chosen day may have just lost its last expense

  // the list itself: one page at a time, newest first, optionally one day or the general ones
  const { data: list, reload: reloadList } = useLive(async () => {
    let q = db().from("expenses").select("*").eq("trip_id", trip.id);
    if (sel === "general") q = q.is("spent_on", null);
    else if (sel !== "all") q = q.eq("spent_on", sel);
    const got = must(await q.order("spent_on", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).range(0, limit)) as Expense[];
    return { day: sel, rows: got.slice(0, limit), more: got.length > limit };
  }, `${trip.id}:${sel}:${limit}`);
  const reload = () => Promise.all([reloadInfo(), reloadList()]);

  const pick = (d: string) => {
    if (d === sel) return;
    setDir(order.indexOf(d) >= order.indexOf(sel) ? 1 : -1);
    setPicked(d);
    setLimit(PAGE);
  };

  const nameOf = (id: string) => (id === mine?.id ? t("common.you") : (person(id)?.name ?? "—"));
  const avatar = (id: string, size = 32) => {
    const p = person(id);
    return <Avatar seed={p?.avatar_seed ?? id} path={p?.avatar_path} size={size} />;
  };
  const dayLabel = (d: string | null) => (d ? fmtDate(d, lang) : t("money.general"));

  const group = (key: (e: Light) => string) => {
    const m = new Map<string, number>();
    all.forEach((e) => m.set(key(e), (m.get(key(e)) ?? 0) + e.amount_paise));
    return [...m].sort((a, b) => b[1] - a[1]);
  };

  // ---------- form ----------
  const openNew = () =>
    draft.open({ title: "", amount: "", spent_on: todayStr(), ids: members.map((m) => m.id), split: "equal", exact: {}, category: "", bill_file_id: null, paid_by: mine?.id ?? "", who: "all" });
  const openEdit = async (e: Expense) => {
    const { data: got, error } = await db().from("expense_splits").select("member_id,share_paise").eq("expense_id", e.id);
    if (error) return void toast.error(t("common.error"));
    const mineSplits = got as { member_id: string; share_paise: number }[];
    draft.open({
      id: e.id, title: e.title, amount: String(e.amount_paise / 100), spent_on: e.spent_on ?? "",
      ids: mineSplits.map((s) => s.member_id), split: e.split_type,
      exact: Object.fromEntries(mineSplits.map((s) => [s.member_id, String(s.share_paise / 100)])),
      category: e.category ?? "", bill_file_id: e.bill_file_id, paid_by: e.paid_by,
      who: mineSplits.length === members.length && members.every((m) => mineSplits.some((x) => x.member_id === m.id)) ? "all" : "some",
    });
  };

  const f = draft.form;
  const amount = f ? toPaise(f.amount) : null;
  // people removed from the trip stay selectable on old expenses that include them
  const choices = f ? [...members, ...f.ids.map((id) => person(id)).filter((p) => p?.removed).map((p) => p!)] : [];
  const ids = f ? choices.filter((c) => f.ids.includes(c.id)).map((c) => c.id) : [];
  const splits =
    f && amount
      ? f.split === "equal"
        ? equalSplit(amount, ids)
        : ids.map((member_id) => ({ member_id, share_paise: toPaise(f.exact[member_id] ?? "") ?? 0 }))
      : [];
  const left = amount ? amount - splits.reduce((n, s) => n + s.share_paise, 0) : 0;
  const valid = Boolean(f?.title.trim() && amount && ids.length && left === 0);
  const bill = files.find((x) => x.id === f?.bill_file_id);

  // Changing the amount, the people or the split type fills every person's box with the equal share again.
  function patch(p: Partial<Form>) {
    if (!f) return;
    const next = { ...f, ...p };
    if (next.split === "exact" && ("amount" in p || "ids" in p || "split" in p || "who" in p)) {
      const total = toPaise(next.amount);
      const chosen = choices.filter((c) => next.ids.includes(c.id)).map((c) => c.id);
      p = { ...p, exact: total && chosen.length ? Object.fromEntries(equalSplit(total, chosen).map((x) => [x.member_id, String(x.share_paise / 100)])) : {} };
    }
    draft.update(p);
  }

  async function closeForm() {
    if (draft.changed() && !(await ask({ title: t("common.discardAsk"), yes: t("common.discard"), danger: true }))) return;
    draft.close();
  }

  async function save() {
    setBusy(true);
    const { error } = await db().rpc("save_expense", {
      p_trip: trip.id, p_id: f!.id ?? null, p_title: f!.title, p_amount: amount, p_date: f!.spent_on || null,
      p_split_type: f!.split, p_category: f!.category || null, p_bill: f!.bill_file_id, p_splits: splits, p_paid_by: f!.paid_by || null,
    });
    setBusy(false);
    if (error) return void toast.error(t("common.error"));
    if (!f!.id) draft.clear();
    draft.close();
    await reload();
    toast.success(t("common.saved"));
  }

  async function addBill(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const saved = await uploadTripFile(trip.id, file);
      draft.update({ bill_file_id: saved.id });
      await reload();
    } catch (e) {
      toast.error(t(e instanceof FileProblem ? `files.${e.reason}` : "common.error"));
    }
    setBusy(false);
  }

  async function remove() {
    if (!(await ask({ title: t("money.deleteAsk", { title: f!.title }), yes: t("common.delete"), danger: true }))) return;
    const { error } = await db().from("expenses").delete().eq("id", f!.id!);
    if (error) return void toast.error(t("common.error"));
    draft.close();
    await reload();
    toast.success(t("common.deleted"));
  }

  const heading = (text: string) => <h2 className="text-lg font-bold">{text}</h2>;

  const rows = list && list.day === sel ? list : null;

  return (
    <>
      <Header title={t("money.title")} />
      <main className="tb-narrow space-y-3 px-4 pt-2">
        {!info ? (
          <Skeleton />
        ) : all.length === 0 ? (
          <Empty icon={<LuWallet />} text={t("money.empty")} />
        ) : (
          <>
            <Card className="rise">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm text-mut">{t("money.total")}</p>
                  <p className="font-display text-5xl font-extrabold tabular-nums leading-tight">{inr(total)}</p>
                </div>
                <div className="flex min-w-28 flex-col gap-2 text-center">
                  <Link href={`/trips/${trip.id}/expenses/balances`} className="press flex min-h-10 items-center justify-center gap-1 rounded-xl border border-line px-3 text-sm font-semibold">
                    {t("money.settlements")}
                    <LuChevronRight className="text-mut" />
                  </Link>
                  <div>
                    <p className="text-sm text-mut">{t("money.yourShare")}</p>
                    <p className="font-display text-xl font-bold tabular-nums">{inr(info.myShare)}</p>
                  </div>
                </div>
              </div>
            </Card>

            <div className="no-scrollbar sticky top-[calc(4rem+max(0px,env(safe-area-inset-top)-0.75rem))] z-20 -mx-4 flex gap-2 overflow-x-auto bg-bg px-4 py-2">
              <Chip active={sel === "all"} onClick={() => pick("all")} className="text-sm font-semibold">
                {t("plan.all")}
              </Chip>
              {days.map((d) => {
                const n = dayDiff(trip.start_date, d) + 1;
                return (
                  <Chip key={d} active={sel === d} onClick={() => pick(d)} className="py-1 text-xs">
                    {n >= 1 ? t("plan.day", { n }) : t("money.before")}
                    <span className="block font-display text-base font-bold">{fmtDate(d, lang)}</span>
                  </Chip>
                );
              })}
              {order.includes("general") && (
                <Chip active={sel === "general"} onClick={() => pick("general")} className="text-sm font-semibold">
                  {t("money.general")}
                </Chip>
              )}
            </div>

            {!rows ? (
              <Skeleton />
            ) : rows.rows.length === 0 ? (
              <Empty icon={<LuWallet />} text={t("money.noneDay")} />
            ) : (
              <ul key={sel} className="space-y-3">
                {rows.rows.map((e, i) => {
                  const Icon = e.category ? icons[e.category] : LuReceipt;
                  const billFile = files.find((x) => x.id === e.bill_file_id);
                  // "Added by" only when someone other than the payer typed it in
                  const addedByOther = e.created_by && person(e.paid_by)?.user_id !== e.created_by;
                  return (
                    <li key={e.id} className="plan-in" style={{ "--d": `${Math.min(i, 8) * 60}ms`, "--dx": `${dir * 28}px` } as React.CSSProperties}>
                      <Card className="flex items-start gap-3 !p-3">
                        <button onClick={() => openEdit(e)} disabled={!editable} className="press flex min-w-0 flex-1 items-start gap-3 text-left">
                          <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sub">
                            <Icon />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block break-words text-lg font-semibold leading-snug">{e.title}</span>
                            <span className="mt-0.5 block text-sm text-mut">
                              {t("money.paidBy", { name: nameOf(e.paid_by) })} · {dayLabel(e.spent_on)}
                            </span>
                            {(addedByOther || e.updated_by) && (
                              <span className="mt-2 flex flex-wrap gap-1.5">
                                {addedByOther && <span className="rounded-full bg-sub px-2.5 py-0.5 text-xs font-semibold">{t("money.addedBy", { name: nameOfUser(e.created_by) })}</span>}
                                {e.updated_by && <span className="rounded-full bg-sub px-2.5 py-0.5 text-xs text-mut">{t("common.lastEdited", { name: nameOfUser(e.updated_by) })}</span>}
                              </span>
                            )}
                          </span>
                        </button>
                        <span className="flex shrink-0 flex-col items-end gap-2">
                          <span className="font-display text-2xl font-bold tabular-nums">{inr(e.amount_paise)}</span>
                          {billFile && (
                            <button onClick={() => previewFile(billFile)} aria-label={t("money.viewBill")} className="press grid h-11 w-11 place-items-center rounded-xl border border-line">
                              <LuReceipt />
                            </button>
                          )}
                        </span>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
            {rows?.more && (
              <Button variant="outline" className="w-full" onClick={() => setLimit(limit + PAGE)}>
                {t("money.more")}
              </Button>
            )}

            {(
              [
                [t("money.byCategory"), group((e) => (e.category ? t(`cat.${e.category}`) : t("money.uncategorised")))],
                [t("money.byDay"), group((e) => dayLabel(e.spent_on))],
              ] as const
            ).map(([title, items]) => (
              <Card key={title} className="space-y-2">
                {heading(title)}
                {items.map(([label, sum]) => (
                  <div key={label}>
                    <div className="flex justify-between gap-2 text-sm">
                      <span>{label}</span>
                      <span className="font-semibold tabular-nums">{inr(sum)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sub">
                      <div className="h-full bg-pri" style={{ width: `${(sum / total) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </Card>
            ))}
          </>
        )}
      </main>

      {editable && mine && (
        <Fab onClick={openNew}>
          <LuPlus /> {t("money.add")}
        </Fab>
      )}

      <Sheet
        open={f !== null}
        onClose={closeForm}
        title={t(f?.id ? "money.edit" : "money.add")}
        footer={
          <div className="flex gap-2">
            {f?.id && (
              <Button variant="danger" onClick={remove} aria-label={t("common.delete")}>
                <LuTrash2 />
              </Button>
            )}
            <Button className="flex-1" onClick={save} disabled={busy || !valid}>
              {t("common.save")}
            </Button>
          </div>
        }
      >
        {f && (
          <>
            <div className="grid grid-cols-3 gap-2">
              {EXPENSE_CATEGORIES.map((c) => {
                const Icon = icons[c];
                return (
                  <button type="button" key={c} aria-pressed={f.category === c} onClick={() => draft.update({ category: f.category === c ? "" : c })} className={cx("press flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-1 text-xs font-semibold", f.category === c ? "border-pri bg-pri/10" : "border-line")}>
                    <Icon size={20} />
                    {t(`cat.${c}`)}
                  </button>
                );
              })}
            </div>
            <Field label={t("money.whatFor")}>
              <input className={inputClass} value={f.title} maxLength={120} onChange={(e) => draft.update({ title: e.target.value })} enterKeyHint="next" />
            </Field>
            <Field label={t("money.amount")}>
              <input className={`${inputClass} font-display text-2xl font-bold`} inputMode="decimal" value={f.amount} onChange={(e) => patch({ amount: e.target.value })} />
            </Field>
            {f.amount && !amount && <p className="text-sm font-semibold text-give">{t("money.badAmount")}</p>}
            <Field label={t("money.whoPaid")}>
              <select className={inputClass} value={f.paid_by} onChange={(e) => draft.update({ paid_by: e.target.value })}>
                {[...members, ...(person(f.paid_by)?.removed ? [person(f.paid_by)!] : [])].map((m) => (
                  <option key={m.id} value={m.id}>
                    {nameOf(m.id)}
                  </option>
                ))}
              </select>
            </Field>
            {f.paid_by !== mine?.id && <p className="text-sm text-mut">{t("money.onBehalf", { name: nameOf(f.paid_by) })}</p>}
            <div>
              <p className="mb-1 text-sm font-semibold">{t("money.divide")}</p>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-sub p-1">
                {(["all", "some"] as const).map((w) => (
                  <button
                    type="button"
                    key={w}
                    aria-pressed={f.who === w}
                    onClick={() => (w === "all" ? patch({ who: "all", ids: choices.map((c) => c.id) }) : patch({ who: "some" }))}
                    className={cx("min-h-11 rounded-lg text-sm font-semibold", f.who === w ? "bg-ink text-bg" : "text-mut")}
                  >
                    {t(w === "all" ? "money.all" : "money.select")}
                  </button>
                ))}
              </div>
              {f.who === "some" && (
                <div className="mt-2">
                  {choices.length > 6 && (
                    <input className={`${inputClass} mb-2`} type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={t("money.findPerson")} aria-label={t("money.findPerson")} />
                  )}
                  <div className="flex flex-wrap gap-2">
                    {choices.filter((m) => `${m.name} ${m.email ?? ""}`.toLowerCase().includes(find.trim().toLowerCase())).map((m) => {
                      const on = f.ids.includes(m.id);
                      return (
                        <button
                          type="button"
                          key={m.id}
                          aria-pressed={on}
                          onClick={() => patch({ ids: on ? f.ids.filter((x) => x !== m.id) : [...f.ids, m.id] })}
                          className={cx("press flex min-h-12 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm", on ? "border-ink font-semibold" : "border-line text-mut opacity-70")}
                        >
                          {avatar(m.id, 36)}
                          {m.name}
                          {on && <LuCheck />}
                        </button>
                      );
                    })}
                  </div>
                  {ids.length === 0 && <p className="mt-1 text-sm font-semibold text-give">{t("money.pickPeople")}</p>}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-sub p-1">
              {(["equal", "exact"] as const).map((x) => (
                <button type="button" key={x} aria-pressed={f.split === x} onClick={() => patch({ split: x })} className={cx("min-h-11 rounded-lg text-sm font-semibold", f.split === x ? "bg-ink text-bg" : "text-mut")}>
                  {t(`money.${x}`)}
                </button>
              ))}
            </div>
            {f.split === "equal" && splits.length > 0 && (
              <p className="flex justify-between font-semibold">
                {t("money.each")}
                <span className="font-display text-xl tabular-nums">{inr(splits[0].share_paise)}</span>
              </p>
            )}
            {f.split === "exact" && (
              <div className="space-y-2">
                {ids.map((id) => (
                  <label key={id} className="flex items-center gap-2">
                    {avatar(id, 36)}
                    <span className="min-w-0 flex-1 truncate">{nameOf(id)}</span>
                    <input className={`${inputClass} !w-32 shrink-0 text-right`} inputMode="decimal" value={f.exact[id] ?? ""} onChange={(e) => draft.update({ exact: { ...f.exact, [id]: e.target.value } })} />
                  </label>
                ))}
                {amount && left !== 0 && (
                  <p role="status" className="font-semibold text-give">
                    {t(left > 0 ? "money.left" : "money.over", { amount: inr(Math.abs(left)) })}
                  </p>
                )}
              </div>
            )}
            <Field label={t("money.date")} hint={t("common.optional")}>
              <DateField clearable placeholder={t("money.noDate")} value={f.spent_on} onChange={(v) => draft.update({ spent_on: v })} />
            </Field>
            {f.spent_on === "" && <p className="-mt-2 text-sm text-mut">{t("money.noDateHint")}</p>}
            <div className="flex items-center gap-2">
              <label className="press inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-line px-4 font-semibold">
                <LuCamera /> {t(busy ? "files.uploading" : "money.bill")}
                <input type="file" accept="image/*,application/pdf" className="sr-only" disabled={busy} onChange={(e) => addBill(e.target.files?.[0])} />
              </label>
              {f.bill_file_id && (
                <Button variant="outline" small onClick={() => bill && previewFile(bill)}>
                  {bill ? t("money.viewBill") : t("money.billRemoved")}
                </Button>
              )}
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}
