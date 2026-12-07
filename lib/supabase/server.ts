import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { isHttps } from "@/lib/request";
import { sessionCookie, supabaseKey, supabaseUrl } from "./config";

export async function serverDb() {
  const store = await cookies();
  const secure = isHttps(await headers());
  return createServerClient(supabaseUrl(), supabaseKey(), {
    cookieOptions: sessionCookie(secure),
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, { ...options, httpOnly: true, secure }));
        } catch {
          // Server Components cannot set cookies; proxy.ts refreshes them.
        }
      },
    },
  });
}
