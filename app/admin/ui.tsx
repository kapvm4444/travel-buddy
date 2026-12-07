"use client";
// Plain shadcn-style black & white (D-039). No animation.
import { useActionState, useRef } from "react";
import { AlertDialog } from "radix-ui";
import { login } from "./actions";
import { btn } from "./kit";

export function ConfirmSubmit({ action, fields, label, question }: { action: (f: FormData) => Promise<void>; fields: Record<string, string>; label: string; question: string }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <>
      <form ref={form} action={action} className="hidden">
        {Object.entries(fields).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
      </form>
      <AlertDialog.Root>
        <AlertDialog.Trigger className={btn}>{label}</AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
          <AlertDialog.Content aria-describedby={undefined} className="fixed top-1/2 left-1/2 z-50 w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-zinc-200 bg-white p-5 text-zinc-950">
            <AlertDialog.Title className="font-sans text-lg font-semibold">{question}</AlertDialog.Title>
            <div className="mt-4 flex justify-end gap-2">
              <AlertDialog.Cancel className="min-h-10 rounded-md border border-zinc-300 px-4 text-sm font-medium">Cancel</AlertDialog.Cancel>
              <AlertDialog.Action onClick={() => form.current?.requestSubmit()} className="min-h-10 rounded-md bg-zinc-900 px-4 text-sm font-medium text-white">
                {label}
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}

export function LoginForm() {
  const [error, action, busy] = useActionState(login, null);
  const input = "h-11 w-full rounded-md border border-zinc-300 bg-white px-3";
  return (
    <form action={action} className="space-y-3">
      <input className={input} name="username" placeholder="Username" aria-label="Username" autoComplete="username" required />
      <input className={input} name="password" type="password" placeholder="Password" aria-label="Password" autoComplete="current-password" required />
      <button disabled={busy} className="h-11 w-full rounded-md bg-zinc-900 font-medium text-white disabled:opacity-50">
        Sign in
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}
