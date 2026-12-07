"use server";
// OTP runs on the server so the session cookie is set by the server (lasts 90 days, even on iOS).
import { serverDb } from "@/lib/supabase/server";

type Result = { error?: "send" | "code" | "rate" };

export async function sendCode(email: string): Promise<Result> {
  const supabase = await serverDb();
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase() });
  if (!error) return {};
  console.error("sendCode:", error.message);
  return { error: error.status === 429 ? "rate" : "send" };
}

export async function verifyCode(email: string, token: string): Promise<Result> {
  const supabase = await serverDb();
  const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: "email" });
  if (error || !data.user) return { error: "code" };
  await supabase.from("profiles").update({ last_login_at: new Date().toISOString() }).eq("id", data.user.id);
  return {};
}
