"use client";
import { useState } from "react";
import { toast } from "sonner";
import { LuFileText, LuImage, LuPaperclip, LuPencil, LuTrash2, LuUpload } from "react-icons/lu";
import { useConfirm } from "@/components/confirm";
import { previewFile } from "@/components/file-preview";
import { SwipeAway } from "@/components/gestures";
import { useTrip } from "@/components/trip";
import { Button, Card, Empty, Field, Header, Sheet, Skeleton, inputClass } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { FileProblem, fmtSize, removeTripFiles, uploadTripFile } from "@/lib/files";
import { fmtDate } from "@/lib/dates";
import type { TripFile } from "@/lib/types";

export default function Files() {
  const { trip, editable, isCreator, nameOfUser } = useTrip();
  const { t, lang } = useI18n();
  const ask = useConfirm();
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState<TripFile[] | null>(null); // files waiting for a label
  const { data: files, reload } = useLive(
    async () => must(await db().from("trip_files").select("*").eq("trip_id", trip.id).order("created_at", { ascending: false })) as TripFile[],
    trip.id,
  );
  const titleOf = (f: TripFile) => f.label || f.name;

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    const done: TripFile[] = [];
    for (const file of Array.from(list)) {
      try {
        done.push(await uploadTripFile(trip.id, file));
      } catch (e) {
        toast.error(`${file.name}: ${t(e instanceof FileProblem ? `files.${e.reason}` : "common.error")}`);
      }
    }
    setBusy(false);
    await reload();
    // the files are saved already; a name is a bonus that can be skipped
    if (done.length) setNaming(done);
  }

  async function saveLabels(labels: Record<string, string>) {
    const changed = (naming ?? []).filter((f) => (labels[f.id] ?? "").trim() !== (f.label ?? ""));
    setNaming(null);
    if (!changed.length) return;
    const results = await Promise.all(changed.map((f) => db().from("trip_files").update({ label: labels[f.id].trim() || null }).eq("id", f.id)));
    if (results.some((r) => r.error)) toast.error(t("common.error"));
    else toast.success(t("common.saved"));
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
  const removeOne = (f: TripFile) => remove([f], t("files.deleteAsk", { title: titleOf(f) }));
  const iconButton = "press grid h-11 w-10 shrink-0 place-items-center rounded-xl text-mut";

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
              <SwipeAway key={f.id} disabled={!editable} onSwipe={() => removeOne(f)}>
              <Card className="flex items-center gap-1 !p-2">
                <button
                  onClick={async () => !(await previewFile(f)) && toast.error(t("common.error"))}
                  className="press flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sub text-xl">
                    {f.mime === "application/pdf" ? <LuFileText /> : <LuImage />}
                  </span>
                  <span className="min-w-0">
                    <span className="block break-words font-semibold leading-snug">{titleOf(f)}</span>
                    {f.label && <span className="block truncate text-sm text-mut">{f.name}</span>}
                    <span className="block truncate text-sm text-mut">
                      {fmtSize(f.size_bytes)} · {nameOfUser(f.uploaded_by)} · {fmtDate(f.created_at.slice(0, 10), lang)}
                    </span>
                  </span>
                </button>
                {editable && (
                  <>
                    <button onClick={() => setNaming([f])} aria-label={`${t("common.edit")} ${titleOf(f)}`} className={iconButton}>
                      <LuPencil />
                    </button>
                    <button onClick={() => removeOne(f)} aria-label={`${t("common.delete")} ${titleOf(f)}`} className={iconButton}>
                      <LuTrash2 />
                    </button>
                  </>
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
      <Sheet open={Boolean(naming)} onClose={() => setNaming(null)} title={t("files.nameTitle")}>
        {naming && <NameForm files={naming} onSave={saveLabels} onSkip={() => setNaming(null)} />}
      </Sheet>
    </>
  );
}

/** One box per file. The file itself keeps its name. */
function NameForm({ files, onSave, onSkip }: { files: TripFile[]; onSave: (labels: Record<string, string>) => void; onSkip: () => void }) {
  const { t } = useI18n();
  const [labels, setLabels] = useState<Record<string, string>>(() => Object.fromEntries(files.map((f) => [f.id, f.label ?? ""])));
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(labels);
      }}
    >
      {files.map((f) => (
        <div key={f.id}>
          <Field label={f.name}>
            <input className={inputClass} value={labels[f.id]} maxLength={80} placeholder={t("files.nameHint")} onChange={(e) => setLabels({ ...labels, [f.id]: e.target.value })} />
          </Field>
          <button type="button" onClick={async () => !(await previewFile(f)) && toast.error(t("common.error"))} className="min-h-11 text-sm font-semibold underline">
            {t("files.look")}
          </button>
        </div>
      ))}
      <Button type="submit" className="w-full">
        {t("common.save")}
      </Button>
      <Button variant="outline" className="w-full" onClick={onSkip}>
        {t("files.skip")}
      </Button>
    </form>
  );
}
