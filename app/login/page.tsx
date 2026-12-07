"use client";
import { useEffect, useState, useTransition } from "react";
import { clearCache } from "@/lib/use-live";
import { LuMail, LuRoute } from "react-icons/lu";
import { Button, Card, Field, LangToggle, ThemeToggle, inputClass } from "@/components/ui";
import { OtpInput } from "@/components/otp-input";
import { OTP_LENGTH } from "@/lib/app-config";
import { useI18n, type MsgKey } from "@/lib/i18n";
import { isEmail } from "@/lib/email";
import { sendCode, verifyCode } from "./actions";

const errors = { send: "login.sendError", code: "login.codeError", rate: "login.rateError" } as const;

export default function Login() {
  const { t } = useI18n();
  const [value, setValue] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<MsgKey | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => clearCache(), []);

  const send = () =>
    start(async () => {
      setError(null);
      if (!isEmail(value)) return setError("login.badEmail");
      const target = value.trim().toLowerCase();
      const r = await sendCode(target);
      if (r.error) return setError(errors[r.error]);
      setCode("");
      setSentTo(target);
    });

  const verify = (token: string) =>
    start(async () => {
      setError(null);
      const r = await verifyCode(sentTo!, token);
      if (r.error) return setError(errors[r.error]);
      const next = new URLSearchParams(location.search).get("next");
      // only same-site paths
      location.replace(next && /^\/(?![/\\])/.test(next) ? next : "/");
    });

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-8 md:justify-center">
      <div className="flex justify-end gap-2 md:fixed md:top-4 md:right-4">
        <ThemeToggle />
        <LangToggle />
      </div>
      <div className="rise mt-10">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-pri text-3xl text-onpri">
          <LuRoute />
        </span>
        <h1 className="mt-4 text-4xl font-extrabold">{t("app.name")}</h1>
        <p className="mt-1 text-mut">{t("app.tagline")}</p>
      </div>

      <Card className="rise mt-8">
        {!sentTo ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <Field label={t("login.email")}>
              <input
                className={inputClass}
                type="email"
                autoComplete="email"
                enterKeyHint="send"
                placeholder="name@example.com"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
              />
            </Field>
            <Button type="submit" className="w-full" disabled={busy}>
              <LuMail />
              {t("login.sendCode")}
            </Button>
          </form>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              verify(code);
            }}
          >
            <p>{t("login.codeSentEmail", { value: sentTo })}</p>
            <Field label={t("login.code")}>
              <OtpInput
                label={t("login.code")}
                value={code}
                autoFocus
                onChange={(v) => {
                  setCode(v);
                  if (v.length === OTP_LENGTH) verify(v);
                }}
              />
            </Field>
            <Button type="submit" className="w-full" disabled={busy || code.length < OTP_LENGTH}>
              {t("login.verify")}
            </Button>
            <div className="flex flex-wrap justify-between gap-2">
              <Button variant="ghost" small onClick={() => setSentTo(null)}>
                {t("login.change")}
              </Button>
              <Button variant="ghost" small onClick={send} disabled={busy}>
                {t("login.resend")}
              </Button>
            </div>
          </form>
        )}
        {error && (
          <p role="alert" className="mt-3 font-semibold text-give">
            {t(error)}
          </p>
        )}
      </Card>
    </main>
  );
}
