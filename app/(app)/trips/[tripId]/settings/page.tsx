"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LuCopy, LuFlag, LuMail, LuMessageCircle, LuRefreshCw, LuRotateCcw, LuTrash2, LuUserPlus, LuX } from "react-icons/lu";
import { Avatar } from "@/components/avatar";
import { useConfirm } from "@/components/confirm";
import { useTrip } from "@/components/trip";
import { DateField } from "@/components/date-field";
import { Button, Card, Field, Header, Sheet, inputClass } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { isEmail } from "@/lib/email";
import { whatsappUrl } from "@/lib/share";
import type { Person } from "@/lib/types";

type Found = { id: string; name: string; email: string | null; avatar_seed: string; avatar_path: string | null };
type Waiting = { id: string; email: string };

export default function Settings() {
  const { trip, members, editable, isCreator, reload, nameOfUser } = useTrip();
  const { t } = useI18n();
  const ask = useConfirm();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [waiting, setWaiting] = useState<Waiting[]>([]);
  const [found, setFound] = useState<Found[]>([]);
  const [details, setDetails] = useState({ name: trip.name, start: trip.start_date, end: trip.end_date ?? "" });

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const timer = setTimeout(async () => {
      const { data } = await db().rpc("search_people", { q: term });
      setFound((data as Found[]) ?? []);
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);

  const loadWaiting = useCallback(async () => {
    const { data } = await db().rpc("trip_pending", { p_trip: trip.id });
    setWaiting((data as Waiting[]) ?? []);
  }, [trip.id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server
  useEffect(() => void loadWaiting(), [loadWaiting]);

  const fail = (error: unknown) => error && void toast.error(t("common.error"));
  const asEmail = isEmail(q) ? q.trim().toLowerCase() : null;

  async function invite(email: string) {
    const { error } = await db().rpc("invite_member", { p_trip: trip.id, p_email: email });
    if (error) return void toast.error(t(error.message.includes("already") ? "members.already" : "common.error"));
    await loadWaiting();
    setQ("");
    setAdding(false);
    toast.success(t("members.invited", { email }));
  }

  async function cancelInvite(w: Waiting) {
    const { error } = await db().rpc("cancel_invite", { p_invite: w.id });
    if (error) return fail(error);
    await loadWaiting();
  }

  async function remove(p: Person) {
    if (!(await ask({ title: t("members.removeAsk", { name: p.name }), yes: t("members.remove"), danger: true }))) return;
    const { error } = await db().rpc("remove_member", { p_member: p.id });
    if (error) {
      const key = error.message.includes("balance") ? "members.removeBlocked" : error.message.includes("creator") ? "members.creator" : "common.error";
      return void ask({ title: t(key, { name: p.name }), info: true });
    }
    await reload();
  }

  const link = () => `${location.origin}/join/${trip.invite_code}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link());
      toast.success(t("common.copied"));
    } catch {
      await ask({ title: t("members.inviteLink"), body: link(), info: true });
    }
  }

  async function resetLink() {
    if (!(await ask({ title: t("members.resetAsk"), yes: t("members.resetLink") }))) return;
    const { error } = await db().rpc("reset_invite", { p_trip: trip.id });
    if (error) return fail(error);
    await reload();
    toast.success(t("common.saved"));
  }

  async function saveDetails() {
    if (details.end && details.end < details.start) return void toast.error(t("trips.endBefore"));
    const { error } = await db()
      .from("trips")
      .update({ name: details.name.trim(), start_date: details.start, end_date: details.end || null })
      .eq("id", trip.id);
    if (error) return fail(error);
    await reload();
    toast.success(t("common.saved"));
  }

  async function endOrReopen() {
    if (editable && !(await ask({ title: t("settings.end"), body: t("settings.endAsk"), yes: t("settings.end") }))) return;
    const { error } = await db().rpc(editable ? "end_trip" : "reopen_trip", { p_trip: trip.id });
    if (error) return fail(error);
    await reload();
  }

  async function removeTrip() {
    const yes = await ask({ title: t("settings.delete"), body: t("settings.deleteAsk", { trip: trip.name }), yes: t("settings.deleteYes"), danger: true });
    if (!yes) return;
    // stored files are not removed by the database cascade
    const { data } = await db().from("trip_files").select("storage_path").eq("trip_id", trip.id);
    if (data?.length) {
      const { error } = await db().storage.from("trip-files").remove(data.map((f) => f.storage_path));
      if (error) return fail(error);
    }
    const { error } = await db().from("trips").delete().eq("id", trip.id);
    if (error) return fail(error);
    toast.success(t("common.deleted"));
    router.replace("/");
  }

  const dirty = details.name !== trip.name || details.start !== trip.start_date || details.end !== (trip.end_date ?? "");

  return (
    <>
      <Header title={t("members.title")} back={`/trips/${trip.id}`} />
      <main className="tb-columns space-y-3 px-4 pt-2">
        <Card className="space-y-3">
          <h2 className="text-lg font-bold">{t("home.people")}</h2>
          {members.map((p) => (
            <div key={p.id} className="flex items-center gap-3">
              <Avatar seed={p.avatar_seed} path={p.avatar_path} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-sm text-mut">{p.email}</p>
              </div>
              {editable && p.user_id !== trip.created_by && (
                <button onClick={() => remove(p)} aria-label={`${t("members.remove")} ${p.name}`} className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl text-mut">
                  <LuX />
                </button>
              )}
            </div>
          ))}
          {waiting.map((w) => (
            <div key={w.id} className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sub text-mut">
                <LuMail />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{w.email}</p>
                <p className="text-sm text-mut">{t("members.waiting")}</p>
              </div>
              {editable && (
                <button onClick={() => cancelInvite(w)} aria-label={`${t("members.cancelInvite")} ${w.email}`} className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl text-mut">
                  <LuX />
                </button>
              )}
            </div>
          ))}
          {editable && (
            <Button className="w-full" onClick={() => setAdding(true)}>
              <LuUserPlus /> {t("members.add")}
            </Button>
          )}
        </Card>

        {editable && (
          <Card className="space-y-2">
            <h2 className="text-lg font-bold">{t("members.inviteLink")}</h2>
            <Button variant="wa" className="w-full" onClick={() => window.open(whatsappUrl(t("members.inviteText", { trip: trip.name, link: link() })), "_blank", "noopener")}>
              <LuMessageCircle /> {t("members.shareLink")}
            </Button>
            <Button variant="outline" className="w-full" onClick={copy}>
              <LuCopy /> {t("members.copyLink")}
            </Button>
            {isCreator && (
              <Button variant="ghost" className="w-full" onClick={resetLink}>
                <LuRefreshCw /> {t("members.resetLink")}
              </Button>
            )}
          </Card>
        )}

        {editable && (
          <Card className="space-y-3">
            <h2 className="text-lg font-bold">{t("settings.details")}</h2>
            {trip.updated_by && <p className="text-xs text-mut">{t("common.lastEdited", { name: nameOfUser(trip.updated_by) })}</p>}
            <Field label={t("trips.name")}>
              <input className={inputClass} value={details.name} maxLength={80} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
            </Field>
            <Field label={t("trips.start")}>
              <DateField value={details.start} onChange={(v) => setDetails({ ...details, start: v })} />
            </Field>
            <Field label={t("trips.end")} hint={t("common.optional")}>
              <DateField clearable value={details.end} min={details.start} onChange={(v) => setDetails({ ...details, end: v })} />
            </Field>
            {dirty && (
              <Button className="w-full" onClick={saveDetails} disabled={!details.name.trim() || !details.start}>
                {t("common.save")}
              </Button>
            )}
          </Card>
        )}

        {isCreator && (
          <Card className="space-y-2">
            <Button variant="outline" className="w-full" onClick={endOrReopen}>
              {editable ? <LuFlag /> : <LuRotateCcw />} {t(editable ? "settings.end" : "settings.reopen")}
            </Button>
            <Button variant="danger" className="w-full" onClick={removeTrip}>
              <LuTrash2 /> {t("settings.delete")}
            </Button>
          </Card>
        )}
      </main>

      <Sheet open={adding} onClose={() => setAdding(false)} title={t("members.add")}>
        <input className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("members.search")} aria-label={t("members.search")} autoCapitalize="none" />
        <div className="space-y-2">
          {(q.trim().length < 2 ? [] : found)
            .filter((f) => f.email && !members.some((m) => m.user_id === f.id))
            .map((f) => (
              <button key={f.id} onClick={() => invite(f.email!)} className="press flex w-full items-center gap-3 rounded-xl border border-line p-3 text-left">
                <Avatar seed={f.avatar_seed} path={f.avatar_path} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{f.name || f.email}</span>
                  <span className="block truncate text-sm text-mut">{f.email}</span>
                </span>
                <LuUserPlus className="shrink-0" />
              </button>
            ))}
          {found.length === 0 && asEmail && (
            <Button className="w-full" onClick={() => invite(asEmail)}>
              <LuMail /> {t("members.inviteEmail", { email: asEmail })}
            </Button>
          )}
          {q.trim().length >= 2 && found.length === 0 && !asEmail && <p className="text-mut">{t("members.noResult")}</p>}
        </div>
      </Sheet>
    </>
  );
}
