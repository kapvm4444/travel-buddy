"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/avatar";
import { useMe } from "@/components/me";
import { Button, Card, Field, Header, cx, inputClass } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";

export default function Onboarding() {
  const { t, lang, setLang } = useI18n();
  const { me, reload } = useMe();
  const [name, setName] = useState(me.name);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await db().from("profiles").update({ name: name.trim(), language: lang }).eq("id", me.id);
    if (error) return void toast.error(t("common.error"));
    await reload();
    const next = new URLSearchParams(location.search).get("next");
    location.replace(next && /^\/(?![/\\])/.test(next) ? next : "/");
  }

  return (
    <>
      <Header title={t("onboard.title")} />
      <main className="tb-narrow p-4">
        <Card>
          <form onSubmit={save} className="space-y-4">
            <div className="flex justify-center">
              <Avatar seed={me.avatar_seed} path={me.avatar_path} size={96} />
            </div>
            <Field label={t("onboard.name")}>
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" required />
            </Field>
            <div>
              <p className="mb-1 text-sm font-semibold">{t("onboard.language")}</p>
              <div className="grid grid-cols-2 gap-2">
                {(["en", "gu"] as const).map((l) => (
                  <button
                    type="button"
                    key={l}
                    aria-pressed={lang === l}
                    onClick={() => setLang(l)}
                    className={cx("press min-h-12 rounded-xl border font-semibold", lang === l ? "border-ink bg-ink text-bg" : "border-line")}
                  >
                    {l === "en" ? "English" : "ગુજરાતી"}
                  </button>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={!name.trim()}>
              {t("onboard.start")}
            </Button>
          </form>
        </Card>
      </main>
    </>
  );
}
