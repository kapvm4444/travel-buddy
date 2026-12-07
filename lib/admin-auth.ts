import "server-only";
// Admin login is separate from users: username + password from env (D-014).
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { isHttps } from "./request";
import { redirect } from "next/navigation";

const COOKIE = "admin_session";
const HOURS = 12;

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

function sign(expires: number) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("ADMIN_SESSION_SECRET missing or too short");
  return createHmac("sha256", secret).update(String(expires)).digest("hex");
}

// ponytail: in-memory lockout, per server instance. Move to a DB counter if the panel is ever attacked.
let failures = 0;
let lockedUntil = 0;

export async function adminLogin(username: string, password: string): Promise<boolean> {
  if (Date.now() < lockedUntil) return false;
  await new Promise((r) => setTimeout(r, 700));
  const [salt, hash] = (process.env.ADMIN_PASSWORD_HASH ?? "").split(":");
  const ok =
    Boolean(process.env.ADMIN_USERNAME && salt && hash) &&
    same(username, process.env.ADMIN_USERNAME!) &&
    same(scryptSync(password, salt, 64).toString("hex"), hash);
  if (!ok) {
    if (++failures >= 5) {
      lockedUntil = Date.now() + 15 * 60_000;
      failures = 0;
    }
    return false;
  }
  failures = 0;
  const expires = Date.now() + HOURS * 3600_000;
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: isHttps(await headers()),
    sameSite: "strict",
    path: "/admin",
    maxAge: HOURS * 3600,
  });
  return true;
}

export async function isAdmin() {
  const [expires, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(sig) && Number(expires) > Date.now() && same(sig, sign(Number(expires)));
}

/** Call at the top of every admin page and server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function adminLogout() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}
