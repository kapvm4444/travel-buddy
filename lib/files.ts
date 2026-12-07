"use client";
import { db } from "./supabase/client";
import { CHUNK_BYTES, MAX_FILE_BYTES } from "./app-config";
import { uuid } from "./uuid";
import { shrinkImage } from "./image";
import type { TripFile } from "./types";

export class FileProblem extends Error {
  constructor(public reason: "tooBig" | "badType") {
    super(reason);
  }
}

async function uploadInPieces(tripId: string, id: string, ext: string, mime: string, blob: Blob) {
  const post = async (query: Record<string, string>, body?: Blob) => {
    const res = await fetch(`/api/upload?${new URLSearchParams({ trip: tripId, id, ...query })}`, { method: "POST", body });
    if (!res.ok) throw new Error("upload failed");
  };
  const parts = Math.ceil(blob.size / CHUNK_BYTES);
  for (let n = 0; n < parts; n++) {
    await post({ part: String(n) }, blob.slice(n * CHUNK_BYTES, (n + 1) * CHUNK_BYTES));
  }
  await post({ parts: String(parts), ext, mime });
}

/** Compresses photos, uploads to the private bucket and records the file. */
export async function uploadTripFile(tripId: string, file: File): Promise<TripFile> {
  const isPdf = file.type === "application/pdf";
  const isImage = file.type.startsWith("image/");
  if (!isPdf && !isImage) throw new FileProblem("badType");

  let blob: Blob = file;
  let name = file.name;
  if (isImage && file.size > 400_000) {
    try {
      blob = await shrinkImage(file, 2000);
      name = name.replace(/\.\w+$/, "") + ".jpg";
    } catch {
      // formats the phone cannot decode are uploaded as they are
    }
  }
  if (blob.size > MAX_FILE_BYTES) throw new FileProblem("tooBig");

  // storage keys must be plain ASCII; the real (maybe Gujarati) name is kept in the table
  const ext = name.match(/\.(\w{1,5})$/)?.[1].toLowerCase() ?? (isPdf ? "pdf" : "jpg");
  const id = uuid();
  const path = `${tripId}/${id}.${ext}`;
  const mime = blob.type || file.type;
  const bucket = db().storage.from("trip-files");
  if (blob.size <= CHUNK_BYTES) {
    const up = await bucket.upload(path, blob, { contentType: mime });
    if (up.error) throw up.error;
  } else {
    await uploadInPieces(tripId, id, ext, mime, blob);
  }
  const row = await db()
    .from("trip_files")
    .insert({ trip_id: tripId, storage_path: path, name, size_bytes: blob.size, mime })
    .select()
    .single();
  if (row.error) {
    await bucket.remove([path]);
    throw row.error;
  }
  return row.data as TripFile;
}

/** Opens a private file with a short-lived link. The tab is opened first so phones do not block it. */
export async function openTripFile(path: string): Promise<boolean> {
  const tab = window.open("", "_blank");
  const { data, error } = await db().storage.from("trip-files").createSignedUrl(path, 300);
  if (error) {
    tab?.close();
    return false;
  }
  if (tab) tab.location.href = data.signedUrl;
  else location.href = data.signedUrl;
  return true;
}

export async function removeTripFiles(files: { id: string; storage_path: string }[]) {
  const storage = await db().storage.from("trip-files").remove(files.map((f) => f.storage_path));
  if (storage.error) throw storage.error;
  const rows = await db().from("trip_files").delete().in("id", files.map((f) => f.id));
  if (rows.error) throw rows.error;
}

export const fmtSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
