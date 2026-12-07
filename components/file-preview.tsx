"use client";
// Full-screen look at a trip file, without leaving the app (D-087). Call previewFile(file) from anywhere.
// Phones cannot show a PDF inside a page, so PDF.js draws the pages (loaded only when a PDF is opened).
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Dialog } from "radix-ui";
import { LuMinus, LuPlus, LuX } from "react-icons/lu";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Button, Skeleton } from "@/components/ui";
import { useBackClose } from "@/lib/back-close";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import type { TripFile } from "@/lib/types";

type Shown = { url: string; mime: string | null; title: string };

let shown: Shown | null = null;
const watchers = new Set<() => void>();
const set = (next: Shown | null) => {
  shown = next;
  watchers.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  watchers.add(f);
  return () => void watchers.delete(f);
};

/** Opens a private file with a short-lived link. False when the link could not be made. */
export async function previewFile(file: TripFile): Promise<boolean> {
  const { data, error } = await db().storage.from("trip-files").createSignedUrl(file.storage_path, 300);
  if (error) return false;
  set({ url: data.signedUrl, mime: file.mime, title: file.label || file.name });
  return true;
}

const MIN = 1;
const MAX = 4;
const clamp = (z: number) => Math.min(MAX, Math.max(MIN, z));

/** Mounted once for the whole app. */
export function FilePreview() {
  const file = useSyncExternalStore(subscribe, () => shown, () => null);
  const close = () => set(null);
  useBackClose(Boolean(file), close);
  return (
    <Dialog.Root open={Boolean(file)} onOpenChange={(o) => !o && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1200] bg-black/85" />
        <Dialog.Content
          aria-describedby={undefined}
          className="pointer-events-auto fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] top-[max(0.5rem,env(safe-area-inset-top))] z-[1201] flex flex-col overflow-hidden rounded-2xl border border-line bg-card text-ink outline-none md:inset-6"
        >
          {file && <Viewer key={file.url} file={file} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Viewer({ file }: { file: Shown }) {
  const { t } = useI18n();
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const [area, setArea] = useState<HTMLDivElement | null>(null);

  // zoom around the middle of the screen, so the part being read does not slide away
  const before = useRef(1);
  useLayoutEffect(() => {
    const by = zoom / before.current;
    before.current = zoom;
    if (!area || by === 1) return;
    const { scrollLeft, scrollTop, clientWidth: w, clientHeight: h } = area;
    area.scrollTo((scrollLeft + w / 2) * by - w / 2, (scrollTop + h / 2) * by - h / 2);
  }, [zoom, area]);

  // two fingers on a phone, Ctrl + wheel on a PC; one finger and the plain wheel scroll as usual
  useEffect(() => {
    if (!area) return;
    let last = 0;
    const gap = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const start = (e: TouchEvent) => {
      last = e.touches.length === 2 ? gap(e) : 0;
    };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !last) return;
      e.preventDefault();
      const now = gap(e);
      const by = now / last;
      last = now;
      setZoom((z) => clamp(z * by));
    };
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoom((z) => clamp(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
    };
    area.addEventListener("touchstart", start, { passive: true });
    area.addEventListener("touchmove", move, { passive: false });
    area.addEventListener("wheel", wheel, { passive: false });
    return () => {
      area.removeEventListener("touchstart", start);
      area.removeEventListener("touchmove", move);
      area.removeEventListener("wheel", wheel);
    };
  }, [area]);

  const button = "press grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line disabled:opacity-40";
  return (
    <>
      <div className="flex items-center gap-2 border-b border-line p-2">
        <Dialog.Title className="min-w-0 flex-1 truncate pl-2 font-display text-lg font-bold">{file.title}</Dialog.Title>
        <button type="button" onClick={() => setZoom((z) => clamp(z - 0.5))} disabled={zoom <= MIN} aria-label={t("files.zoomOut")} className={button}>
          <LuMinus />
        </button>
        <button type="button" onClick={() => setZoom((z) => clamp(z + 0.5))} disabled={zoom >= MAX} aria-label={t("files.zoomIn")} className={button}>
          <LuPlus />
        </button>
        <Dialog.Close aria-label={t("common.close")} className={button}>
          <LuX size={22} />
        </Dialog.Close>
      </div>
      {/* touch-none keeps pull-to-refresh away; the style lets one finger scroll */}
      <div ref={setArea} className="touch-none min-h-0 flex-1 overflow-auto overscroll-contain bg-sub" style={{ touchAction: "pan-x pan-y" }}>
        {failed ? (
          <div className="space-y-3 p-6 text-center">
            <p>{t("files.noPreview")}</p>
            <Button onClick={() => window.open(file.url, "_blank")}>{t("files.openOutside")}</Button>
          </div>
        ) : file.mime === "application/pdf" ? (
          <Pdf url={file.url} zoom={zoom} root={area} onFail={() => setFailed(true)} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- private, short-lived link
          <img
            src={file.url}
            alt={file.title}
            onError={() => setFailed(true)}
            className="mx-auto block"
            style={zoom === 1 ? { width: "100%", height: "100%", objectFit: "contain" } : { width: `${zoom * 100}%`, maxWidth: "none" }}
          />
        )}
      </div>
    </>
  );
}

function Pdf({ url, zoom, root, onFail }: { url: string; zoom: number; root: HTMLElement | null; onFail: () => void }) {
  const [pdf, setPdf] = useState<{ doc: PDFDocumentProxy; shape: number } | null>(null);
  const fail = useRef(onFail);
  useEffect(() => {
    fail.current = onFail;
  });
  useEffect(() => {
    let gone = false;
    let end: (() => void) | undefined;
    (async () => {
      // the "legacy" build also runs on older phones
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      const task = pdfjs.getDocument({ url });
      end = () => void task.destroy();
      if (gone) return end();
      const doc = await task.promise;
      const first = (await doc.getPage(1)).getViewport({ scale: 1 });
      if (!gone) setPdf({ doc, shape: first.width / first.height });
    })().catch(() => !gone && fail.current());
    return () => {
      gone = true;
      end?.();
    };
  }, [url]);

  if (!pdf) return <div className="p-3"><Skeleton /></div>;
  return (
    <div className="mx-auto space-y-3 p-2" style={{ width: `${zoom * 100}%`, maxWidth: `${zoom * 52}rem` }}>
      {Array.from({ length: pdf.doc.numPages }, (_, i) => (
        <PdfPage key={i} doc={pdf.doc} n={i + 1} shape={pdf.shape} root={root} />
      ))}
    </div>
  );
}

/** Drawn only while near the screen and freed afterwards: phones run out of memory on long files. */
function PdfPage({ doc, n, shape, root }: { doc: PDFDocumentProxy; n: number; shape: number; root: HTMLElement | null }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ratio, setRatio] = useState(shape);

  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root, rootMargin: "800px 0px" });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, [root]);

  useEffect(() => {
    const el = box.current!;
    if (!near) return;
    let gone = false;
    let task: { cancel: () => void } | undefined;
    const canvas = document.createElement("canvas");
    canvas.className = "block h-auto w-full";
    doc
      .getPage(n)
      .then((page) => {
        if (gone) return;
        const size = page.getViewport({ scale: 1 });
        setRatio(size.width / size.height);
        // sharp enough for about 2x zoom, without huge canvases
        const viewport = page.getViewport({ scale: Math.min(2000, el.clientWidth * Math.min(3, devicePixelRatio * 1.5)) / size.width });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const render = page.render({ canvas, viewport });
        task = render;
        el.replaceChildren(canvas);
        return render.promise;
      })
      .catch(() => {}); // cancelled while scrolling away
    return () => {
      gone = true;
      task?.cancel();
      el.replaceChildren();
      canvas.width = 0;
    };
  }, [near, doc, n]);

  return <div ref={box} className="overflow-hidden bg-white shadow" style={{ aspectRatio: ratio }} />;
}
