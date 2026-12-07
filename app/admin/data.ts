import "server-only";
import { requireAdmin } from "@/lib/admin-auth";
import { adminDb } from "@/lib/supabase/admin";
import type { Profile, Trip } from "@/lib/types";

/** Everything the list pages show. Small group, so one load is enough. */
export async function adminData() {
  await requireAdmin();
  const db = adminDb();
  const [users, trips, members, files] = await Promise.all([
    db.from("profiles").select("*").order("created_at"),
    db.from("trips").select("*").order("start_date", { ascending: false }),
    db.from("trip_members").select("trip_id,user_id").is("removed_at", null),
    db.from("trip_files").select("trip_id,size_bytes"),
  ]);
  const error = users.error ?? trips.error ?? members.error ?? files.error;
  if (error) throw new Error(error.message);
  const used = (tripId?: string) => files.data!.filter((f) => !tripId || f.trip_id === tripId).reduce((n, f) => n + Number(f.size_bytes), 0);
  return {
    users: users.data as Profile[],
    trips: trips.data as Trip[],
    members: members.data!,
    files: files.data!,
    used,
  };
}
