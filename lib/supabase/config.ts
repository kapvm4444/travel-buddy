// Server only. No env value is ever shipped to the browser (D-048).
// Not marked "server-only" because proxy.ts imports it too; nothing here may get a NEXT_PUBLIC_ name.
import { SESSION_SECONDS } from "@/lib/app-config";

export const supabaseUrl = () => process.env.SUPABASE_URL ?? "";
export const supabaseKey = () => process.env.SUPABASE_PUBLISHABLE_KEY ?? "";

/** Session cookie: httpOnly so page scripts can never read the tokens. */
export const SESSION_NAME = "tb-auth";
export const sessionCookie = (secure: boolean) => ({
  name: SESSION_NAME,
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  secure,
  maxAge: SESSION_SECONDS,
});
