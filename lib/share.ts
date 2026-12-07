import { fmtDayLine, fmtTimeShort } from "./dates";
import type { Plan } from "./types";

export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/**
 * WhatsApp text (owner's format, no map links):
 *   *Trip name*
 *
 *   *18 Dec, Fri (Day 1)*
 *   - 6 AM = Train from Ahmedabad (Place)
 */
export function planText(heading: string, plans: Plan[], dayNo: (date: string) => number, dayWord: (n: number) => string, lang: string) {
  const dates = [...new Set(plans.map((p) => p.date))].sort();
  const days = dates.map((date) => {
    const lines = plans
      .filter((p) => p.date === date)
      .map((p) => `- ${fmtTimeShort(p.start_time)} = ${p.title}${p.place_name ? ` (${p.place_name})` : ""}`);
    return `*${fmtDayLine(date, lang)} (${dayWord(dayNo(date))})*\n${lines.join("\n")}`;
  });
  return `*${heading}*\n\n${days.join("\n\n")}`;
}
