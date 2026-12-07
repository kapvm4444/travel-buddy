"use client";
// Sub page of Expenses (D-080): one section per person, inside it the bill with each other person,
// partial payments, "I paid everyone", and the history of payments with a way to delete a wrong one.
import { useState } from "react";
import { toast } from "sonner";
import { LuArrowRight, LuCheck, LuChevronDown, LuPartyPopper, LuTrash2 } from "react-icons/lu";
import { Avatar } from "@/components/avatar";
import { useConfirm } from "@/components/confirm";
import { useTrip } from "@/components/trip";
import { Button, Card, Header, Skeleton, cx, inputClass } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { fmtDate, todayStr } from "@/lib/dates";
import { inr, pairStatement, toPaise, totals } from "@/lib/money";
import type { Settlement } from "@/lib/types";

/** Drop-down section: the body slides open. */
function Fold({ head, children, defaultOpen = false, className }: { head: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean; className?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={className}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="press flex min-h-14 w-full items-center gap-3 text-left">
        <span className="min-w-0 flex-1">{head}</span>
        <LuChevronDown className={cx("shrink-0 text-mut transition-transform duration-300", open && "rotate-180")} />
      </button>
      <div className={cx("grid transition-[grid-template-rows] duration-300", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden" inert={!open}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function Balances() {
  const { trip, members, mine, editable, person, nameOfUser } = useTrip();
  const { t, lang } = useI18n();
  const ask = useConfirm();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const { data, reload } = useLive(async () => {
    const [e, s, p] = await Promise.all([
      db().from("expenses").select("id,title,paid_by,amount_paise,spent_on").eq("trip_id", trip.id),
      db().from("expense_splits").select("expense_id,member_id,share_paise").eq("trip_id", trip.id),
      db().from("settlements").select("*").eq("trip_id", trip.id).order("created_at", { ascending: false }),
    ]);
    return { expenses: must(e), splits: must(s), payments: must(p) as Settlement[] };
  }, trip.id);

  const name = (id: string) => (id === mine?.id ? t("common.you") : (person(id)?.name ?? "—"));
  const avatar = (id: string, size = 32) => {
    const p = person(id);
    return <Avatar seed={p?.avatar_seed ?? id} path={p?.avatar_path} size={size} />;
  };
  // "You have to give Papa" / "Papa has to give you" / "Priya has to give Papa"
  const sentence = (from: string, to: string) =>
    from === mine?.id ? t("money.youToGive", { to: name(to) }) : to === mine?.id ? t("money.toGiveYou", { from: name(from) }) : t("money.toGive", { from: name(from), to: name(to) });
  const bill = (a: string, b: string) => pairStatement(a, b, data!.expenses, data!.splits, data!.payments);

  const ids = members.map((m) => m.id);
  const sums = data ? totals(ids, data.expenses, data.splits, data.payments) : null;
  // you first, then everyone else
  const people = [...members].sort((x, y) => Number(y.id === mine?.id) - Number(x.id === mine?.id));
  const myDebts = data && mine ? ids.filter((o) => o !== mine.id).map((o) => ({ to: o, amount: bill(mine.id, o).net })).filter((d) => d.amount > 0) : [];
  // what one person has to give in total, and will get in total, counted bill by bill with every other person
  const owing = (id: string) => {
    let give = 0;
    let get = 0;
    if (data) for (const o of ids) if (o !== id) {
      const net = bill(id, o).net;
      if (net > 0) give += net;
      else get -= net;
    }
    return { give, get };
  };
  const mineTotals = mine ? owing(mine.id) : { give: 0, get: 0 };

  async function record(rows: { from: string; to: string; amount: number }[]) {
    const { error } = await db()
      .from("settlements")
      .insert(rows.map((r) => ({ trip_id: trip.id, from_member: r.from, to_member: r.to, amount_paise: r.amount, paid_on: todayStr() })));
    if (error) return void toast.error(t("common.error"));
    await reload();
    toast.success(t("money.marked"));
    // everything square after this? then confetti
    const after = new Map(sums!);
    for (const r of rows) {
      after.set(r.from, { ...after.get(r.from)!, balance: after.get(r.from)!.balance + r.amount });
      after.set(r.to, { ...after.get(r.to)!, balance: after.get(r.to)!.balance - r.amount });
    }
    if ([...after.values()].every((v) => v.balance === 0) && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const confetti = (await import("canvas-confetti")).default;
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.7 } });
    }
  }

  async function markPaid(from: string, to: string, amount: number) {
    const yes = await ask({ title: t("money.markPaid"), body: t("money.paidAsk", { from: name(from), to: name(to) }), big: inr(amount), yes: t("money.paidYes") });
    if (yes) await record([{ from, to, amount }]);
  }

  async function paidEveryone() {
    const sum = myDebts.reduce((n, d) => n + d.amount, 0);
    const yes = await ask({ title: t("money.paidAll"), body: t("money.paidAllAsk", { count: myDebts.length }), big: inr(sum), yes: t("money.paidAllYes") });
    if (yes) await record(myDebts.map((d) => ({ from: mine!.id, to: d.to, amount: d.amount })));
  }

  async function removePayment(s: Settlement) {
    const yes = await ask({ title: t("money.deletePaymentAsk"), body: t("money.gave", { from: name(s.from_member), to: name(s.to_member) }), big: inr(s.amount_paise), yes: t("common.delete"), danger: true });
    if (!yes) return;
    const { error } = await db().from("settlements").delete().eq("id", s.id);
    if (error) return void toast.error(t("common.error"));
    await reload();
    toast.success(t("common.deleted"));
  }

  const status = (id: string) => {
    const { give, get } = owing(id);
    if (!give && !get) return <span className="text-mut">{t("money.clear")}</span>;
    return (
      <>
        {give > 0 && <span className="font-semibold text-give">{t("money.give", { amount: inr(give) })}</span>}
        {give > 0 && get > 0 && <span className="text-mut"> · </span>}
        {get > 0 && <span className="font-semibold text-get">{t("money.get", { amount: inr(get) })}</span>}
      </>
    );
  };

  return (
    <>
      <Header title={t("money.settlements")} back={`/trips/${trip.id}/expenses`} />
      <main className="tb-narrow space-y-3 px-4 pt-2">
        {!data || !sums ? (
          <Skeleton />
        ) : (
          <>
            {mine && (
              <Card className="rise space-y-3">
                {mineTotals.give === 0 && mineTotals.get === 0 ? (
                  <p className="flex items-center gap-2 font-semibold text-get">
                    <LuPartyPopper className="shrink-0" /> {t("money.allClear")}
                  </p>
                ) : (
                  <div className="space-y-1 font-display text-2xl font-extrabold">
                    {mineTotals.give > 0 && <p className="text-give">{t("money.youOweTotal", { amount: inr(mineTotals.give) })}</p>}
                    {mineTotals.get > 0 && <p className="text-get">{t("money.youGetTotal", { amount: inr(mineTotals.get) })}</p>}
                  </div>
                )}
                {editable && myDebts.length > 0 && (
                  <Button className="w-full" onClick={paidEveryone}>
                    <LuCheck /> {t("money.paidAll")}
                  </Button>
                )}
              </Card>
            )}

            {people.map((x) => (
              <Card key={x.id} className="!py-1">
                <Fold
                  defaultOpen={x.id === mine?.id}
                  head={
                    <span className="flex items-center gap-3">
                      {avatar(x.id, 40)}
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{name(x.id)}</span>
                        <span className="block text-sm">{status(x.id)}</span>
                      </span>
                    </span>
                  }
                >
                  <div className="space-y-3 pb-3">
                    {members
                      .filter((y) => y.id !== x.id)
                      .map((y) => ({ y, st: bill(x.id, y.id) }))
                      .filter(({ st }) => st.lines.length > 0)
                      .map(({ y, st }) => {
                        const from = st.net >= 0 ? x.id : y.id; // who has to give
                        const to = st.net >= 0 ? y.id : x.id;
                        const max = Math.abs(st.net);
                        const sign = st.net >= 0 ? 1 : -1; // show lines in the direction of the debt
                        const key = `${x.id}:${y.id}`;
                        const typed = amounts[key] ?? String(max / 100);
                        const paise = toPaise(typed);
                        const tooMuch = paise !== null && paise > max;
                        return (
                          <Fold
                            key={y.id}
                            className="rounded-xl border border-line px-3"
                            head={
                              <span className="flex items-center gap-2">
                                {avatar(from)}
                                <LuArrowRight className="shrink-0 text-mut" />
                                {avatar(to)}
                                <span className="min-w-0 flex-1 text-sm font-semibold">
                                  {max === 0 ? `${name(x.id)} · ${name(y.id)}` : sentence(from, to)}
                                </span>
                                <span className={cx("shrink-0 font-display text-lg font-extrabold tabular-nums", max === 0 ? "text-mut" : to === mine?.id ? "text-get" : from === mine?.id ? "text-give" : "text-ink")}>{max === 0 ? t("money.clear") : inr(max)}</span>
                              </span>
                            }
                          >
                            <div className="pb-3">
                              <ul className="divide-y divide-line">
                                {st.lines.map((l) => (
                                  <li key={l.kind + l.key} className="flex items-start gap-2 py-2">
                                    <div className="min-w-0 flex-1">
                                      {l.kind === "bill" ? (
                                        <>
                                          <p className="break-words font-semibold leading-snug">{l.title}</p>
                                          <p className="text-sm text-mut">
                                            {t("money.paidBy", { name: name(l.paidBy === "a" ? x.id : y.id) })} · {l.date ? fmtDate(l.date, lang) : t("money.general")}
                                          </p>
                                        </>
                                      ) : (
                                        <>
                                          <p className="font-semibold leading-snug">{t("money.gave", { from: name(l.from === "a" ? x.id : y.id), to: name(l.from === "a" ? y.id : x.id) })}</p>
                                          <p className="text-sm text-mut">{fmtDate(l.date, lang)}</p>
                                        </>
                                      )}
                                    </div>
                                    <p className={cx("shrink-0 font-display font-bold tabular-nums", l.amount * sign > 0 ? "text-give" : "text-get")}>
                                      {l.amount * sign > 0 ? "+" : "−"}
                                      {inr(Math.abs(l.amount))}
                                    </p>
                                    {l.kind === "payment" && editable && (
                                      <button
                                        type="button"
                                        onClick={() => removePayment(data.payments.find((p) => p.id === l.id)!)}
                                        aria-label={t("common.delete")}
                                        className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl text-mut"
                                      >
                                        <LuTrash2 />
                                      </button>
                                    )}
                                  </li>
                                ))}
                              </ul>
                              <p className="flex justify-between gap-2 border-t border-line pt-2 font-bold">
                                <span>{max === 0 ? t("money.clear") : sentence(from, to)}</span>
                                <span className="font-display tabular-nums">{inr(max)}</span>
                              </p>
                              {editable && max > 0 && (
                                <div className="mt-3 space-y-2">
                                  <label className="block">
                                    <span className="mb-1 block text-sm font-semibold">{t("money.payAmount")}</span>
                                    <input className={cx(inputClass, "font-display text-xl font-bold")} inputMode="decimal" value={typed} onChange={(e) => setAmounts({ ...amounts, [key]: e.target.value })} />
                                  </label>
                                  {tooMuch && <p className="text-sm font-semibold text-give">{t("money.tooMuch", { amount: inr(max) })}</p>}
                                  <Button variant="outline" small className="w-full" disabled={!paise || tooMuch} onClick={() => markPaid(from, to, paise!)}>
                                    <LuCheck /> {t("money.markPaid")}
                                  </Button>
                                </div>
                              )}
                            </div>
                          </Fold>
                        );
                      })}
                  </div>
                </Fold>
              </Card>
            ))}

            <Card className="!py-1">
              <Fold head={<h2 className="text-lg font-bold">{t("money.history")}</h2>}>
                {data.payments.length === 0 ? (
                  <p className="pb-3 text-mut">{t("money.historyEmpty")}</p>
                ) : (
                  <ul className="divide-y divide-line pb-2">
                    {data.payments.map((s) => (
                      <li key={s.id} className="flex items-start gap-2 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold leading-snug">{t("money.gave", { from: name(s.from_member), to: name(s.to_member) })}</p>
                          <p className="text-sm text-mut">{fmtDate(s.paid_on, lang)}</p>
                          {s.updated_by && <span className="mt-1 inline-block rounded-full bg-sub px-2.5 py-0.5 text-xs text-mut">{t("money.recordedBy", { name: nameOfUser(s.updated_by) })}</span>}
                        </div>
                        <p className="shrink-0 font-display text-lg font-bold text-get tabular-nums">{inr(s.amount_paise)}</p>
                        {editable && (
                          <button type="button" onClick={() => removePayment(s)} aria-label={t("common.delete")} className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl text-mut">
                            <LuTrash2 />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Fold>
            </Card>
          </>
        )}
      </main>
    </>
  );
}
