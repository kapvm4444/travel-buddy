"use client";
// Every question to the user is a modal dialog (D-046). Usage: if (await ask({...})) { ... }
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AlertDialog } from "radix-ui";
import { useI18n } from "@/lib/i18n";
import { useBackClose } from "@/lib/back-close";

type Ask = { title: string; body?: string; big?: string; yes?: string; danger?: boolean; info?: boolean; also?: { text: string; run: () => void } };
const Ctx = createContext<(a: Ask) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(Ctx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [q, setQ] = useState<Ask | null>(null);
  const [open, setOpen] = useState(false);
  const done = useRef<(v: boolean) => void>(null);

  const answer = useCallback((v: boolean) => {
    done.current?.(v);
    done.current = null;
    setOpen(false);
  }, []);
  const ask = useCallback((a: Ask) => {
    setQ(a);
    setOpen(true);
    return new Promise<boolean>((resolve) => (done.current = resolve));
  }, []);
  useBackClose(open, () => answer(false));

  return (
    <Ctx.Provider value={ask}>
      {children}
      <AlertDialog.Root open={open} onOpenChange={(o) => !o && answer(false)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-[1100] bg-black/60" />
          <AlertDialog.Content
            {...(q?.body ? {} : { "aria-describedby": undefined })}
            className="pop pointer-events-auto fixed left-1/2 top-1/2 z-[1101] w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-card p-5"
          >
            <AlertDialog.Title className="text-2xl font-bold leading-tight">{q?.title}</AlertDialog.Title>
            {q?.body && <AlertDialog.Description className="mt-2 text-mut">{q.body}</AlertDialog.Description>}
            {q?.big && <p className="mt-2 font-display text-4xl font-extrabold">{q.big}</p>}
            {q?.also && (
              <button
                onClick={() => {
                  answer(false);
                  q.also!.run();
                }}
                className="press mt-5 min-h-12 w-full rounded-xl border border-give/40 px-3 font-semibold text-give"
              >
                {q.also.text}
              </button>
            )}
            <div className={`${q?.also ? "mt-2" : "mt-5"} grid auto-cols-fr grid-flow-col gap-2`}>
              {!q?.info && (
                <AlertDialog.Cancel className="press min-h-12 rounded-xl border border-line px-3 font-semibold">
                  {t("common.cancel")}
                </AlertDialog.Cancel>
              )}
              <button
                onClick={() => answer(true)}
                className={`press min-h-12 rounded-xl px-3 font-semibold ${q?.danger ? "bg-give text-onpri" : "bg-pri text-onpri"}`}
              >
                {q?.yes ?? t("common.close")}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </Ctx.Provider>
  );
}
