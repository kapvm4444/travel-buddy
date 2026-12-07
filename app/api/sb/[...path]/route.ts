// Bridge between the browser and Supabase. Adds the key and the signed-in user's token on the server.
// Database and storage only; auth endpoints are NOT exposed (they would hand tokens to the browser).
// RLS still decides what each user may do.
import type { NextRequest } from "next/server";
import { sameOrigin } from "@/lib/request";
import { serverDb } from "@/lib/supabase/server";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/config";

const ALLOWED = ["/rest/v1/", "/storage/v1/"];
const SEND = ["content-type", "accept", "prefer", "range", "range-unit", "x-upsert", "cache-control", "accept-profile", "content-profile"];
// an allow-list, so no header naming the backend project gets through
const RETURN = ["content-type", "content-range", "content-disposition", "cache-control", "etag", "last-modified", "preference-applied"];

const fail = (status: number, message: string) => Response.json({ message }, { status });

async function forward(request: NextRequest) {
  const read = request.method === "GET" || request.method === "HEAD";
  // block other sites from writing with the user's cookie
  if (!read && !sameOrigin(request.headers)) return fail(403, "forbidden");

  const target = new URL(request.nextUrl.pathname.replace(/^\/api\/sb/, "") + request.nextUrl.search, supabaseUrl());
  if (!ALLOWED.some((p) => target.pathname.startsWith(p))) return fail(404, "not found");

  const supabase = await serverDb();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return fail(401, "signed out");

  const headers = new Headers();
  for (const name of SEND) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("apikey", supabaseKey());
  headers.set("authorization", `Bearer ${data.session.access_token}`);

  const res = await fetch(target, {
    method: request.method,
    headers,
    body: read ? undefined : await request.arrayBuffer(),
    cache: "no-store",
    redirect: "error",
  });
  const out = new Headers();
  for (const name of RETURN) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  out.set("x-content-type-options", "nosniff");
  return new Response(res.status === 204 || res.status === 304 ? null : res.body, { status: res.status, headers: out });
}

export { forward as GET, forward as HEAD, forward as POST, forward as PATCH, forward as PUT, forward as DELETE };
