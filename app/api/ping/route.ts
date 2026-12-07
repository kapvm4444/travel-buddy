// Called once a day by Vercel Cron so the free Supabase project is not paused. Returns no data.
import { createClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = createClient(supabaseUrl(), supabaseKey(), { auth: { persistSession: false } });
  const { error } = await db.rpc("mask_phone", { p: null }); // reaches the database, reads nothing
  return Response.json({ ok: !error }, { status: error ? 503 : 200 });
}
