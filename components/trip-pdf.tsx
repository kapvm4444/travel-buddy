"use client";
// "Download PDF": a print-only page of the whole plan. The browser's print dialog saves it as a PDF,
// so Gujarati text renders with the same fonts as the app (no PDF library, D-066).
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { dayDiff, fmtDate, fmtTime } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import type { Person, Plan, Trip } from "@/lib/types";

export function TripPdf({ trip, plans, people, onDone }: { trip: Trip; plans: Plan[]; people: Person[]; onDone: () => void }) {
  const { t, lang } = useI18n();
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const close = () => done.current();
    window.addEventListener("afterprint", close);
    const id = setTimeout(() => window.print(), 300); // let the page paint first
    return () => {
      clearTimeout(id);
      window.removeEventListener("afterprint", close);
    };
  }, []);

  const dates = [...new Set(plans.map((p) => p.date))].sort();
  return createPortal(
    <div className="print-root">
      <h1>{trip.name}</h1>
      <p>
        {fmtDate(trip.start_date, lang)}
        {trip.end_date && ` – ${fmtDate(trip.end_date, lang)}`}
      </p>
      <p>
        <strong>{t("home.people")}:</strong> {people.filter((p) => !p.removed).map((p) => p.name).join(", ")}
      </p>
      {dates.length === 0 && <p>{t("plan.empty")}</p>}
      {dates.map((date) => (
        <section key={date}>
          <h2>
            {t("plan.day", { n: dayDiff(trip.start_date, date) + 1 })} · {fmtDate(date, lang)}
          </h2>
          <table>
            <tbody>
              {plans
                .filter((p) => p.date === date)
                .map((p) => (
                  <tr key={p.id}>
                    <td className="time">
                      {fmtTime(p.start_time)}
                      {p.end_time && ` – ${fmtTime(p.end_time)}`}
                    </td>
                    <td>
                      <strong>{p.title}</strong>
                      {p.place_name && <div>{p.place_name}</div>}
                      {p.notes && <div className="note">{p.notes}</div>}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>,
    document.body,
  );
}
