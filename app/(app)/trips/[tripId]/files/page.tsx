"use client";
import { useState } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { LuFileText, LuImage, LuPaperclip, LuPencil, LuTrash2, LuUpload } from "react-icons/lu";
import { useConfirm } from "@/components/confirm";
import { previewFile } from "@/components/file-preview";
import { SwipeAway } from "@/components/gestures";
import { Sortable, useDragSensors } from "@/components/sortable";
import { useTrip } from "@/components/trip";
import { Button, Card, Empty, Field, Header, Sheet, Skeleton, inputClass } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { drop } from "@/lib/packing";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import { FileProblem, fmtSize, removeTripFiles, uploadTripFile } from "@/lib/files";
import { fmtDate } from "@/lib/dates";
import type { TripFile } from "@/lib/types";

export default function Files() {
  const { trip, people, editable, isCreator, nameOfUser } = useTrip();
  const { t, lang } = useI18n();
  const ask = useConfirm();
  const sensors = useDragSensors();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState<TripFile[] | null>(null); // files waiting for a label
  const { data: files, setData, reload } = useLive(
    async () => must(await db().from("trip_files").select("*").eq("trip_id", trip.id).order("position")) as TripFile[],
    trip.id,
  );
  const titleOf = (f: TripFile) => f.label || f.name;

  // search by label, file name or who uploaded ("You" and the real name both work for own files)
  const words = query.trim().toLocaleLowerCase();
  const shown = (files ?? []).filter((f) =>
    [f.label, f.name, nameOfUser(f.uploaded_by), people.find((p) => p.user_id === f.uploaded_by)?.name].some((v) => v?.toLocaleLowerCase().includes(words)),
  );
  // moving rows around makes no sense while only some of them are visible
  const canDrag = editable && !words && shown.length > 1;

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!files || !over || active.id === over.id) return;
    const id = String(active.id);
    const [change] = drop(files.map((f) => ({ id: f.id, position: f.position, section_id: null })), new Set([id]), id, null, String(over.id));
    if (!change) return;
    setData(files.map((f) => (f.id === id ? { ...f, position: change.position } : f)).sort((a, b) => a.position - b.position));
    const { error } = await db().from("trip_files").update({ position: change.position }).eq("id", id);
    if (error) toast.error(t("common.error"));
    await reload();
  }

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
            <input
              type="search"
              className={inputClass}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("files.search")}
              aria-label={t("files.search")}
              enterKeyHint="search"
            />
            <p className="text-sm text-mut">{t("files.used", { size: fmtSize(files.reduce((n, f) => n + f.size_bytes, 0)) })}</p>
            {shown.length === 0 && <p className="text-center text-mut">{t("files.noMatch")}</p>}
            <DndContext id="files" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={shown.map((f) => f.id)} strategy={verticalListSortingStrategy}>
                <ul className="space-y-3">
                  {shown.map((f) => (
                    <Sortable key={f.id} id={f.id} disabled={!canDrag} label={t("plan.drag")}>
                      {(handle) => (
                        <SwipeAway disabled={!editable} onSwipe={() => removeOne(f)}>
                          <Card className="flex items-center gap-1 !p-2">
                            {handle}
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
                      )}
                    </Sortable>
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
            {/* creator only; works after the trip has ended too */}
            {isCreator && !words && (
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
            <input className={inputClass} value={labels[f.id]} maxLength={256} placeholder={t("files.nameHint")} onChange={(e) => setLabels({ ...labels, [f.id]: e.target.value })} />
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
