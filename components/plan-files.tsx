"use client";
// Files on a plan (D-075): the files themselves live in the Files section; a plan only tags them with a note.
import { useState } from "react";
import { toast } from "sonner";
import { LuFileText, LuImage, LuPlus, LuUpload, LuX } from "react-icons/lu";
import { useI18n } from "@/lib/i18n";
import { FileProblem, uploadTripFile } from "@/lib/files";
import { previewFile } from "@/components/file-preview";
import { cx, inputClass } from "@/components/ui";
import type { Attachment, TripFile } from "@/lib/types";

const FileIcon = ({ file }: { file: TripFile }) => (file.mime?.startsWith("image/") ? <LuImage className="shrink-0 text-pri" /> : <LuFileText className="shrink-0 text-pri" />);

/** Tap a chip to open the file. Files that were deleted from the Files section simply do not show. */
export function FileChips({ attachments, files }: { attachments?: Attachment[] | null; files: TripFile[] }) {
  const { t } = useI18n();
  const items = (attachments ?? []).flatMap((a) => {
    const file = files.find((f) => f.id === a.file_id);
    return file ? [{ a, file }] : [];
  });
  if (!items.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {items.map(({ a, file }) => (
        <li key={a.file_id} className="min-w-0 max-w-full">
          <button
            type="button"
            onClick={async () => (await previewFile(file)) || toast.error(t("common.error"))}
            className="press flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-line px-3 py-1 text-left"
          >
            <FileIcon file={file} />
            <span className="min-w-0">
              <span className="block break-words text-sm font-semibold leading-tight">{a.label || file.label || file.name}</span>
              {a.label && <span className="block truncate text-xs text-mut">{file.label || file.name}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Inside the plan form: pick files already uploaded, or upload a new one (it also lands in Files). */
export function FilePicker({ tripId, files, value, onChange, onUploaded }: { tripId: string; files: TripFile[]; value: Attachment[]; onChange: (v: Attachment[]) => void; onUploaded: () => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const free = files.filter((f) => !value.some((a) => a.file_id === f.id));

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    const added: Attachment[] = [];
    for (const file of Array.from(list)) {
      try {
        const row = await uploadTripFile(tripId, file);
        added.push({ file_id: row.id, label: "" });
      } catch (e) {
        toast.error(`${file.name}: ${t(e instanceof FileProblem ? `files.${e.reason}` : "common.error")}`);
      }
    }
    setBusy(false);
    if (added.length) onChange([...value, ...added]);
    onUploaded();
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">
        {t("plan.files")} <span className="font-normal text-mut">({t("common.optional")})</span>
      </p>
      {value.map((a, i) => {
        const file = files.find((f) => f.id === a.file_id);
        return (
          <div key={a.file_id} className="flex items-start gap-2 rounded-xl border border-line p-2">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="flex items-center gap-2 text-sm text-mut">
                {file && <FileIcon file={file} />}
                <span className="truncate">{file ? file.label || file.name : t("plan.fileGone")}</span>
              </p>
              <input
                className={cx(inputClass, "h-11")}
                value={a.label}
                maxLength={60}
                placeholder={t("plan.fileFor")}
                aria-label={t("plan.fileFor")}
                onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
              />
            </div>
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={t("plan.removeFile")} className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line text-mut">
              <LuX />
            </button>
          </div>
        );
      })}
      <div className="flex flex-col gap-2">
        {free.length > 0 && (
          <div className="relative">
            <LuPlus className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pri" />
            <select
              className={cx(inputClass, "appearance-none pl-9")}
              value=""
              onChange={(e) => e.target.value && onChange([...value, { file_id: e.target.value, label: "" }])}
              aria-label={t("plan.attachPick")}
            >
              <option value="">{t("plan.attachPick")}</option>
              {free.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label || f.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <label className="press flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line px-4 font-semibold">
          <LuUpload /> {t(busy ? "files.uploading" : "plan.attachUpload")}
          <input
            type="file"
            multiple
            accept="image/*,application/pdf"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>
    </div>
  );
}
