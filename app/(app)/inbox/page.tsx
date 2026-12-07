"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LuCalendarDays, LuInbox } from "react-icons/lu";
import { Button, Card, Empty, Header, Skeleton } from "@/components/ui";
import { fmtDate } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";
import { must, useLive } from "@/lib/use-live";
import type { Invite } from "@/lib/types";

export default function Inbox() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { data: invites, reload } = useLive(async () => must(await db().rpc("my_invites")) as Invite[], "invites");

  async function answer(i: Invite, accept: boolean) {
    const { data, error } = await db().rpc("respond_invite", { p_invite: i.id, p_accept: accept });
    if (error) return void toast.error(t("common.error"));
    toast.success(t(accept ? "inbox.joined" : "inbox.declined"));
    if (accept) router.push(`/trips/${data}`);
    else await reload();
  }

  return (
    <>
      <Header title={t("inbox.title")} back="/" />
      <main className="tb-narrow space-y-3 px-4 pb-10 pt-2">
        {!invites ? (
          <Skeleton rows={2} />
        ) : invites.length === 0 ? (
          <Empty icon={<LuInbox />} text={t("inbox.empty")} />
        ) : (
          invites.map((i) => (
            <Card key={i.id} className="space-y-3">
              <div>
                <p className="text-sm text-mut">{t("inbox.from", { name: i.invited_by_name ?? "-" })}</p>
                <h2 className="text-xl font-bold">{i.trip_name}</h2>
                <p className="flex items-center gap-2 text-sm text-mut">
                  <LuCalendarDays /> {fmtDate(i.start_date, lang)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => answer(i, false)}>
                  {t("inbox.decline")}
                </Button>
                <Button onClick={() => answer(i, true)}>{t("inbox.accept")}</Button>
              </div>
            </Card>
          ))
        )}
      </main>
    </>
  );
}
