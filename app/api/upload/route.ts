// Files bigger than the host's request limit (Vercel: 4.5 MB) arrive in pieces and are joined here (D-054).
// Uses the signed-in user's own token, so storage rules still apply.
import type { NextRequest } from "next/server";
import { CHUNK_BYTES, MAX_FILE_BYTES } from "@/lib/app-config";
import { sameOrigin } from "@/lib/request";
import { serverDb } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_PARTS = Math.ceil(MAX_FILE_BYTES / CHUNK_BYTES);
const fail = (status: number, message: string) => Response.json({ message }, { status });

export async function POST(request: NextRequest) {
  if (!sameOrigin(request.headers)) return fail(403, "forbidden");
  const q = request.nextUrl.searchParams;
  const trip = q.get("trip") ?? "";
  const id = q.get("id") ?? "";
  if (!UUID.test(trip) || !UUID.test(id)) return fail(400, "bad request");

  const supabase = await serverDb();
  if (!(await supabase.auth.getSession()).data.session) return fail(401, "signed out");
  const bucket = supabase.storage.from("trip-files");
  const partPath = (n: number) => `${trip}/_parts/${id}-${n}`;

  // ---- one piece ----
  const part = q.get("part");
  if (part !== null) {
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n >= MAX_PARTS) return fail(400, "bad part");
    const body = await request.arrayBuffer();
    if (!body.byteLength || body.byteLength > CHUNK_BYTES) return fail(413, "bad size");
    const { error } = await bucket.upload(partPath(n), body, { contentType: "application/octet-stream" });
    return error ? fail(403, "not allowed") : Response.json({});
  }

  // ---- join the pieces ----
  const parts = Number(q.get("parts"));
  const ext = q.get("ext") ?? "";
  const mime = q.get("mime") ?? "";
  if (!Number.isInteger(parts) || parts < 1 || parts > MAX_PARTS || !/^[a-z0-9]{1,5}$/.test(ext)) return fail(400, "bad request");
  if (mime !== "application/pdf" && !/^image\/[\w.+-]+$/.test(mime)) return fail(415, "bad type");

  const names = Array.from({ length: parts }, (_, n) => partPath(n));
  try {
    const blobs: Blob[] = [];
    for (const name of names) {
      const { data, error } = await bucket.download(name);
      if (error) return fail(400, "missing part");
      blobs.push(data);
    }
    const whole = new Blob(blobs, { type: mime });
    if (whole.size > MAX_FILE_BYTES) return fail(413, "too big");
    const path = `${trip}/${id}.${ext}`;
    const { error } = await bucket.upload(path, whole, { contentType: mime });
    return error ? fail(403, "not allowed") : Response.json({ path });
  } finally {
    // ponytail: pieces of an upload abandoned half way stay behind; sweep trip/_parts if storage ever fills
    await bucket.remove(names);
  }
}
