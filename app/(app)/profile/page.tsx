"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LuCamera, LuLogOut, LuShuffle, LuTrash2 } from "react-icons/lu";
import { Avatar } from "@/components/avatar";
import { useConfirm } from "@/components/confirm";
import { useMe } from "@/components/me";
import { OtpInput } from "@/components/otp-input";
import { confirmEmailChange, requestEmailChange, signOut as endSession } from "@/app/account-actions";
import { InstallButton } from "@/components/install";
import { Button, Card, Field, Header, Sheet, cx, inputClass } from "@/components/ui";
import { OTP_LENGTH } from "@/lib/app-config";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/image";
import { uuid } from "@/lib/uuid";
import { isEmail } from "@/lib/email";
import { applyTheme, getThemeChoice, type ThemeChoice } from "@/lib/theme";

function Choice<T extends string>({ value, options, onPick }: { value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-sub p-1">
      {options.map(([v, label]) => (
        <button key={v} aria-pressed={value === v} onClick={() => onPick(v)} className={cx("min-h-11 rounded-lg px-1 text-sm font-semibold", value === v ? "bg-ink text-bg" : "text-mut")}>
          {label}
        </button>
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const { t, lang, setLang } = useI18n();
  const { me, reload } = useMe();
  const ask = useConfirm();
  const [name, setName] = useState(me.name);
  const [theme, setTheme] = useState<ThemeChoice>("auto");
  const [change, setChange] = useState(false);
  const [value, setValue] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [oldCode, setOldCode] = useState("");
  // Supabase "secure email change" also sends a code to the current email
  const needsOld = Boolean(me.email);
  const len = OTP_LENGTH;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, unknown during server render
  useEffect(() => setTheme(getThemeChoice()), []);

  async function update(patch: Record<string, unknown>) {
    const { error } = await db().from("profiles").update(patch).eq("id", me.id);
    if (error) return void toast.error(t("common.error"));
    await reload();
    toast.success(t("profile.updated"));
  }

  async function upload(file?: File) {
    if (!file) return;
    try {
      const blob = await shrinkImage(file, 256, true);
      const path = `${me.id}/${Date.now()}.jpg`; // new name each time so caches refresh
      const bucket = db().storage.from("avatars");
      const { error } = await bucket.upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      if (me.avatar_path) await bucket.remove([me.avatar_path]);
      await update({ avatar_path: path });
    } catch {
      toast.error(t("common.error"));
    }
  }

  async function removePhoto() {
    await db().storage.from("avatars").remove([me.avatar_path!]);
    await update({ avatar_path: null });
  }

  function openChange() {
    setChange(true);
    setValue("");
    setSentTo(null);
    setCode("");
    setOldCode("");
  }

  async function closeChange() {
    if ((value.trim() || code || oldCode) && !(await ask({ title: t("common.discardAsk"), yes: t("common.discard"), danger: true }))) return;
    setChange(false);
  }

  async function sendChange() {
    if (!isEmail(value)) return void toast.error(t("login.badEmail"));
    const target = value.trim().toLowerCase();
    if (!(await requestEmailChange(target))) return void toast.error(t("login.sendError"));
    setSentTo(target);
  }

  async function confirmChange() {
    if (needsOld) {
      if (!(await confirmEmailChange(me.email!, oldCode))) return void toast.error(t("login.codeError"));
    }
    if (!(await confirmEmailChange(sentTo!, code))) return void toast.error(t("login.codeError"));
    setChange(false);
    await reload();
    toast.success(t("profile.updated"));
  }

  async function signOut() {
    if (!(await ask({ title: t("profile.signOutAsk"), yes: t("profile.signOut") }))) return;
    await endSession();
    location.replace("/login");
  }

  return (
    <>
      <Header title={t("profile.title")} back="/" />
      <main className="tb-columns space-y-3 px-4 pb-10 pt-2">
        <Card className="flex flex-col items-center gap-3">
          <Avatar seed={me.avatar_seed} path={me.avatar_path} size={112} name={me.name} />
          <div className="flex flex-wrap justify-center gap-2">
            {!me.avatar_path && (
              <Button variant="outline" small onClick={() => update({ avatar_seed: uuid().replaceAll("-", "") })}>
                <LuShuffle /> {t("profile.newPicture")}
              </Button>
            )}
            <label className="press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold">
              <LuCamera /> {t("profile.upload")}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            {me.avatar_path && (
              <Button variant="danger" small onClick={removePhoto}>
                <LuTrash2 /> {t("profile.removePhoto")}
              </Button>
            )}
          </div>
        </Card>
        <Card className="space-y-3">
          <Field label={t("profile.name")}>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" />
          </Field>
          {name.trim() && name.trim() !== me.name && (
            <Button className="w-full" onClick={() => update({ name: name.trim() })}>
              {t("common.save")}
            </Button>
          )}
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t("profile.email")}</p>
              <p className="truncate text-mut">{me.email ?? "-"}</p>
            </div>
            <Button variant="outline" small onClick={openChange}>
              {t("profile.change")}
            </Button>
          </div>
        </Card>
        <Card className="space-y-3">
          <div>
            <p className="mb-1 text-sm font-semibold">{t("profile.language")}</p>
            <Choice
              value={lang}
              options={[["en", "English"], ["gu", "ગુજરાતી"]]}
              onPick={(l) => {
                setLang(l);
                update({ language: l });
              }}
            />
          </div>
          <div>
            <p className="mb-1 text-sm font-semibold">{t("profile.theme")}</p>
            <Choice
              value={theme}
              options={[["auto", t("profile.themeAuto")], ["light", t("profile.themeLight")], ["dark", t("profile.themeDark")]]}
              onPick={(v) => {
                setTheme(v);
                applyTheme(v);
              }}
            />
          </div>
        </Card>
        <InstallButton className="w-full border border-line bg-card" />
        <Button variant="outline" className="w-full" onClick={signOut}>
          <LuLogOut /> {t("profile.signOut")}
        </Button>
      </main>
      <Sheet
        open={change}
        onClose={closeChange}
        title={t("profile.email")}
        footer={
          <Button className="w-full" onClick={sentTo ? confirmChange : sendChange} disabled={sentTo ? code.length < len || (needsOld && oldCode.length < len) : !value.trim()}>
            {t(sentTo ? "profile.confirm" : "profile.sendCode")}
          </Button>
        }
      >
        {!sentTo ? (
          <Field label={t("profile.email")}>
            <input className={inputClass} type="email" value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
        ) : (
          <>
            <p>{t("login.codeSentEmail", { value: sentTo })}</p>
            <Field label={t("login.code")}>
              <OtpInput label={t("login.code")} value={code} onChange={setCode} />
            </Field>
            {needsOld && (
              <Field label={t("profile.oldCode", { value: me.email! })}>
                <OtpInput label={t("profile.oldCode", { value: me.email! })} value={oldCode} onChange={setOldCode} />
              </Field>
            )}
          </>
        )}
      </Sheet>
    </>
  );
}
