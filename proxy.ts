import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_NAME, sessionCookie, supabaseKey, supabaseUrl } from "@/lib/supabase/config";
import { isHttps, isSessionCookie } from "@/lib/request";

const PUBLIC = ["/login", "/admin", "/api/ping", "/api/reset", "/code"]; // /admin has its own server-side check

export async function proxy(request: NextRequest) {
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url || !key) {
    return new NextResponse("Supabase is not configured yet. See docs/SETUP.md (.env.local).", { status: 503 });
  }

  const secure = isHttps(request.headers);
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookieOptions: sessionCookie(secure),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, { ...options, httpOnly: true, secure }));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const path = request.nextUrl.pathname;

  if (!signedIn && (path.startsWith("/api/sb/") || path === "/api/upload")) return NextResponse.json({ message: "signed out" }, { status: 401 });
  if (!signedIn && !PUBLIC.some((p) => path === p || path.startsWith(p + "/"))) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = path === "/" ? "" : `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(login);
  }

  // Rolling 90-day session, renewed only when a page is opened. Doing it on background requests or
  // server actions would write the OLD cookie over a newer one and sign the person out (D-063).
  const pageLoad = request.method === "GET" && !path.startsWith("/api/") && (request.headers.get("accept") ?? "").includes("text/html");
  if (pageLoad) {
    for (const c of request.cookies.getAll()) {
      if (!c.name.startsWith(SESSION_NAME) || response.cookies.has(c.name)) continue;
      // each code request leaves a temporary cookie behind: remove it, never keep it alive
      if (c.name.includes("code-verifier")) response.cookies.set(c.name, "", { path: "/", maxAge: 0 });
      else if (signedIn && isSessionCookie(c.name, SESSION_NAME)) response.cookies.set(c.name, c.value, sessionCookie(secure));
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/|icon|apple-icon|manifest.webmanifest|favicon.ico).*)"],
};
