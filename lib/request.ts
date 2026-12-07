// Works on https domains and on plain http inside the home network.

/** A Secure cookie is rejected over http, so decide per request. */
export const isHttps = (h: Headers) => (h.get("x-forwarded-proto") ?? "").split(",")[0].trim() === "https";

/** The session cookie or one of its numbered pieces ("tb-auth", "tb-auth.0"), not the temporary sign-in cookies. */
export function isSessionCookie(name: string, base: string) {
  if (name === base) return true;
  return name.startsWith(base + ".") && /^[0-9]+$/.test(name.slice(base.length + 1));
}

/** Blocks other websites from writing with the user's cookie. */
export function sameOrigin(h: Headers) {
  const origin = h.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).host === (h.get("x-forwarded-host") ?? h.get("host"));
}
