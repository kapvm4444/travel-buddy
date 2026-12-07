"use client";
import { useState } from "react";
import { toast } from "sonner";
import { LuFileText, LuImage, LuPaperclip, LuTrash2, LuUpload } from "react-icons/lu";
import { useConfirm } from "@/components/confirm";
import { SwipeAway } from "@/components/gestures";
import { useTrip } from "@/components/trip";
import { Button, Card, Empty, Header, Skeleton } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { FileProblem, fmtSize, openTripFile, removeTripFiles, uploadTripFile } from "@/lib/files";
import { fmtDate } from "@/lib/dates";
import type { TripFile } from "@/lib/types";

export default function Files() {
  const { trip, editable, isCreator, nameOfUser } = useTrip();
  const { t, lang } = useI18n();
  const ask = useConfirm();
  const [busy, setBusy] = useState(false);
  const { data: files, reload } = useLive(
    async () => must(await db().from("trip_files").select("*").eq("trip_id", trip.id).order("created_at", { ascending: false })) as TripFile[],
    trip.id,
  );

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    for (const file of Array.from(list)) {
      try {
        await uploadTripFile(trip.id, file);
        toast.success(t("common.saved"));
      } catch (e) {
        toast.error(`${file.name}: ${t(e instanceof FileProblem ? `files.${e.reason}` : "common.error")}`);
      }
    }
    setBusy(false);
    await reload();
  }

  async function remove(list: TripFile[], title: string, body?: string, yes?: string) {
    if (!(await ask({ title, body, yes: yes ?? t("common.delete"), danger: true }))) return;
    try {
      await removeTripFiles(list);
      toast.success(t("common.deleted"));
    } catch {
      toast.error(t("common.error"));
    }
    await reload();
  }

  return (
    <>
      <Header title={t("files.title")} />
      <main className="tb-narrow space-y-3 px-4 pt-2">
        {editable && (
          <label className="press flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-pri px-4 font-semibold text-onpri">
            <LuUpload /> {t(busy ? "files.uploading" : "files.upload")}
            <input type="file" multiple accept="image/*,application/pdf" className="sr-only" disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
          </label>
        )}
        {!files ? (
          <Skeleton />
        ) : files.length === 0 ? (
          <Empty icon={<LuPaperclip />} text={t("files.empty")} />
        ) : (
          <>
            <p className="text-sm text-mut">{t("files.used", { size: fmtSize(files.reduce((n, f) => n + f.size_bytes, 0)) })}</p>
            {files.map((f) => (
              <SwipeAway key={f.id} disabled={!editable} onSwipe={() => remove([f], t("files.deleteAsk", { title: f.name }))}>
              <Card className="flex items-center gap-2 !p-2">
                <button
                  onClick={async () => !(await openTripFile(f.storage_path)) && toast.error(t("common.error"))}
                  className="press flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sub text-xl">
                    {f.mime === "application/pdf" ? <LuFileText /> : <LuImage />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{f.name}</span>
                    <span className="block truncate text-sm text-mut">
                      {fmtSize(f.size_bytes)} · {nameOfUser(f.uploaded_by)} · {fmtDate(f.created_at.slice(0, 10), lang)}
                    </span>
                  </span>
                </button>
                {editable && (
                  <button onClick={() => remove([f], t("files.deleteAsk", { title: f.name }))} aria-label={`${t("common.delete")} ${f.name}`} className="grid h-11 w-11 shrink-0 place-items-center text-mut">
                    <LuTrash2 />
                  </button>
                )}
              </Card>
              </SwipeAway>
            ))}
            {/* creator only; works after the trip has ended too */}
            {isCreator && (
              <Button
                variant="danger"
                className="w-full"
                onClick={() => remove(files, t("files.deleteAll"), t("files.deleteAllAsk", { count: files.length }), t("files.deleteAllYes"))}
              >
                <LuTrash2 /> {t("files.deleteAll")}
              </Button>
            )}
          </>
        )}
      </main>
    </>
  );
}
