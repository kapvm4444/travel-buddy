"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Card, Header } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { db } from "@/lib/supabase/client";

export default function Join() {
  const { code } = useParams<{ code: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [bad, setBad] = useState(false);

  useEffect(() => {
    db()
      .rpc("join_trip", { p_code: code })
      .then(({ data, error }) => (error ? setBad(true) : router.replace(`/trips/${data}`)));
  }, [code, router]);

  return (
    <>
      <Header title={t("app.name")} />
      <main className="tb-narrow p-4">
        <Card className="space-y-3 text-center">
          <p>{t(bad ? "join.bad" : "join.joining")}</p>
          {bad && (
            <Link href="/" className="inline-block font-semibold underline">
              {t("trips.title")}
            </Link>
          )}
        </Card>
      </main>
    </>
  );
}
