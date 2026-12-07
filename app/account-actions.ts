"use server";
// Auth changes run on the server because the browser holds no tokens.
import { serverDb } from "@/lib/supabase/server";

export async function signOut() {
  await (await serverDb()).auth.signOut({ scope: "local" });
}

export async function requestEmailChange(email: string): Promise<boolean> {
  const { error } = await (await serverDb()).auth.updateUser({ email });
  if (error) console.error("email change:", error.message);
  return !error;
}

export async function confirmEmailChange(email: string, token: string): Promise<boolean> {
  const { error } = await (await serverDb()).auth.verifyOtp({ email, token, type: "email_change" });
  return !error;
}
