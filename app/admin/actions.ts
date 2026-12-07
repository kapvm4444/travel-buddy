"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminLogin, adminLogout, requireAdmin } from "@/lib/admin-auth";
import { adminDb } from "@/lib/supabase/admin";
import { equalSplit, toPaise } from "@/lib/money";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
function check(r: { error: { message: string } | null }) {
  if (r.error) throw new Error(r.error.message);
}
async function guard() {
  await requireAdmin();
  return adminDb();
}
const done = () => revalidatePath("/admin", "layout");

export async function login(_: string | null, f: FormData) {
  if (!(await adminLogin(str(f, "username"), String(f.get("password") ?? "")))) {
    return "Wrong username or password (5 wrong tries lock the panel for 15 minutes).";
  }
  redirect("/admin");
}

export async function logout() {
  await adminLogout();
  redirect("/admin/login");
}

export async function renameUser(f: FormData) {
  const db = await guard();
  check(await db.from("profiles").update({ name: str(f, "name") }).eq("id", str(f, "id")));
  done();
}

export async function setBlocked(f: FormData) {
  const db = await guard();
  check(await db.from("profiles").update({ blocked: str(f, "blocked") === "true" }).eq("id", str(f, "id")));
  done();
}

export async function deleteUser(f: FormData) {
  const db = await guard();
  const { error } = await db.auth.admin.deleteUser(str(f, "id"));
  if (error) throw new Error(error.message);
  done();
}

async function removeStoredFiles(db: ReturnType<typeof adminDb>, tripId: string) {
  const { data, error } = await db.from("trip_files").select("storage_path").eq("trip_id", tripId);
  if (error) throw new Error(error.message);
  if (data.length) check(await db.storage.from("trip-files").remove(data.map((x) => x.storage_path)));
}

export async function clearTripFiles(f: FormData) {
  const db = await guard();
  const id = str(f, "id");
  await removeStoredFiles(db, id);
  check(await db.from("trip_files").delete().eq("trip_id", id));
  done();
}

export async function deleteTrip(f: FormData) {
  const db = await guard();
  const id = str(f, "id");
  await removeStoredFiles(db, id);
  check(await db.from("trips").delete().eq("id", id));
  done();
  redirect("/admin/trips");
}

export async function setTripEnded(f: FormData) {
  const db = await guard();
  check(await db.from("trips").update({ ended_at: str(f, "ended") === "true" ? new Date().toISOString() : null }).eq("id", str(f, "id")));
  done();
}

export async function renameTrip(f: FormData) {
  const db = await guard();
  check(await db.from("trips").update({ name: str(f, "name"), start_date: str(f, "start") }).eq("id", str(f, "id")));
  done();
}

export async function addUserToTrip(f: FormData) {
  const db = await guard();
  const { data: p, error } = await db.from("profiles").select("*").eq("id", str(f, "user")).single();
  if (error) throw new Error(error.message);
  const trip = str(f, "trip");
  const existing = await db.from("trip_members").select("id").eq("trip_id", trip).eq("user_id", p.id).maybeSingle();
  check(
    existing.data
      ? await db.from("trip_members").update({ removed_at: null }).eq("id", existing.data.id)
      : await db.from("trip_members").insert({ trip_id: trip, user_id: p.id, email: p.email, display_name: p.name }),
  );
  done();
}

export async function removeFromTrip(f: FormData) {
  const db = await guard();
  // soft remove keeps money history correct
  check(await db.from("trip_members").update({ removed_at: new Date().toISOString() }).eq("id", str(f, "id")));
  done();
}

export async function updatePlan(f: FormData) {
  const db = await guard();
  check(await db.from("schedule_items").update({ title: str(f, "title"), date: str(f, "date"), start_time: str(f, "start") }).eq("id", str(f, "id")));
  done();
}

export async function updateExpense(f: FormData) {
  const db = await guard();
  const id = str(f, "id");
  const amount = toPaise(str(f, "amount"));
  if (!amount) throw new Error("bad amount");
  const { data: old, error } = await db.from("expenses").select("trip_id,amount_paise").eq("id", id).single();
  if (error) throw new Error(error.message);
  // a new amount is divided equally among the same people, so the parts still add up
  if (amount !== old.amount_paise) {
    const splits = await db.from("expense_splits").select("member_id").eq("expense_id", id);
    check(splits);
    const rows = equalSplit(amount, splits.data!.map((s) => s.member_id));
    check(await db.from("expense_splits").upsert(rows.map((r) => ({ ...r, trip_id: old.trip_id, expense_id: id }))));
    check(await db.from("expenses").update({ amount_paise: amount, split_type: "equal" }).eq("id", id));
  }
  check(await db.from("expenses").update({ title: str(f, "title") }).eq("id", id));
  done();
}

export async function deleteRow(f: FormData) {
  const db = await guard();
  const table = str(f, "table");
  if (!["schedule_items", "expenses", "settlements"].includes(table)) throw new Error("not allowed");
  check(await db.from(table).delete().eq("id", str(f, "id")));
  done();
}
