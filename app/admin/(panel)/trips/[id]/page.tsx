import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { adminDb } from "@/lib/supabase/admin";
import { inr } from "@/lib/money";
import type { Expense, Plan, Profile, Settlement, Trip } from "@/lib/types";
import { addUserToTrip, deleteRow, removeFromTrip, renameTrip, setTripEnded, updateExpense, updatePlan } from "../../../actions";
import { ConfirmSubmit } from "../../../ui";
import { btn, input } from "../../../kit";

const box = "divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white shadow-xs";

export default async function AdminTrip({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const db = adminDb();
  const [trip, members, users, plans, expenses, payments] = await Promise.all([
    db.from("trips").select("*").eq("id", id).maybeSingle(),
    db.from("trip_members").select("id,user_id,display_name,email").eq("trip_id", id).is("removed_at", null),
    db.from("profiles").select("*").order("name"),
    db.from("schedule_items").select("*").eq("trip_id", id).order("date").order("start_time"),
    db.from("expenses").select("*").eq("trip_id", id).order("spent_on"),
    db.from("settlements").select("*").eq("trip_id", id),
  ]);
  if (!trip.data) notFound();
  const t = trip.data as Trip;
  const profiles = users.data as Profile[];
  const nameOf = (memberId: string) => {
    const m = members.data?.find((x) => x.id === memberId);
    return profiles.find((p) => p.id === m?.user_id)?.name || m?.display_name || m?.email || "removed member";
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link href="/admin/trips" className="text-sm text-zinc-500 hover:underline">
          ← All trips
        </Link>
        <form action={renameTrip} className="flex flex-wrap gap-2">
          <input type="hidden" name="id" value={t.id} />
          <input name="name" defaultValue={t.name} aria-label="Trip name" className={`${input} flex-1`} required />
          <input name="start" type="date" defaultValue={t.start_date} aria-label="Start date" className={input} required />
          <button className={btn}>Save</button>
        </form>
        <ConfirmSubmit action={setTripEnded} fields={{ id: t.id, ended: String(!t.ended_at) }} label={t.ended_at ? "Reopen trip" : "End trip"} question={`${t.ended_at ? "Reopen" : "End"} ${t.name}?`} />
      </header>

      <section>
        <h2 className="mb-2 font-semibold">Members</h2>
        <ul className={box}>
          {members.data?.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2 p-3">
              <span className="min-w-0 break-all">{nameOf(m.id)}</span>
              <ConfirmSubmit action={removeFromTrip} fields={{ id: m.id }} label="Remove" question={`Remove ${nameOf(m.id)}?`} />
            </li>
          ))}
        </ul>
        <form action={addUserToTrip} className="mt-2 flex gap-2">
          <input type="hidden" name="trip" value={t.id} />
          <select name="user" aria-label="User" className={`${input} flex-1`}>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name || p.email}
              </option>
            ))}
          </select>
          <button className={btn}>Add</button>
        </form>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Schedule</h2>
        <ul className={box}>
          {(plans.data as Plan[]).map((p) => (
            <li key={p.id} className="space-y-2 p-3">
              <form action={updatePlan} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={p.id} />
                <input name="title" defaultValue={p.title} aria-label="Title" className={`${input} flex-1`} required />
                <input name="date" type="date" defaultValue={p.date} aria-label="Date" className={input} required />
                <input name="start" type="time" defaultValue={p.start_time.slice(0, 5)} aria-label="Start time" className={input} required />
                <button className={btn}>Save</button>
              </form>
              <ConfirmSubmit action={deleteRow} fields={{ table: "schedule_items", id: p.id }} label="Delete" question={`Delete ${p.title}?`} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Expenses</h2>
        <p className="mb-2 text-sm text-zinc-500">Changing an amount divides it equally among the same people.</p>
        <ul className={box}>
          {(expenses.data as Expense[]).map((e) => (
            <li key={e.id} className="space-y-2 p-3">
              <p className="text-sm text-zinc-500">
                {inr(e.amount_paise)} · {nameOf(e.paid_by)} paid · {e.spent_on}
              </p>
              <form action={updateExpense} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={e.id} />
                <input name="title" defaultValue={e.title} aria-label="Title" className={`${input} flex-1`} required />
                <input name="amount" defaultValue={String(e.amount_paise / 100)} inputMode="decimal" aria-label="Amount in rupees" className={`${input} w-28`} required />
                <button className={btn}>Save</button>
              </form>
              <ConfirmSubmit action={deleteRow} fields={{ table: "expenses", id: e.id }} label="Delete" question={`Delete ${e.title}?`} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Payments</h2>
        <ul className={box}>
          {(payments.data as Settlement[]).map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 p-3">
              <span className="min-w-0">
                {nameOf(s.from_member)} → {nameOf(s.to_member)}: {inr(s.amount_paise)}
              </span>
              <ConfirmSubmit action={deleteRow} fields={{ table: "settlements", id: s.id }} label="Delete" question="Delete this payment?" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
