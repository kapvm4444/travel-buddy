// "Start fresh": removes every login cookie, then opens the sign-in page. Works even when the
// session is broken (deleted account, damaged cookie), where a normal sign-out cannot.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_NAME } from "@/lib/supabase/config";

export function GET(request: NextRequest) {
  // a relative address: it stays on whatever host the person used (domain, localhost, home network)
  const response = new NextResponse(null, { status: 307, headers: { location: "/login", "cache-control": "no-store" } });
  for (const c of request.cookies.getAll()) {
    if (c.name.startsWith(SESSION_NAME)) response.cookies.set(c.name, "", { path: "/", maxAge: 0 });
  }
  return response;
}
