// Dates are "YYYY-MM-DD" strings and are treated as calendar days (never shifted by time zone).
const utc = (d: string) => new Date(d + "T00:00:00Z");
const locale = (lang: string) => (lang === "gu" ? "gu-IN-u-nu-latn" : "en-IN");

export const fmtDate = (d: string, lang = "en") =>
  new Intl.DateTimeFormat(locale(lang), { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(utc(d));

export const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export const dayDiff = (from: string, to: string) => Math.round((utc(to).getTime() - utc(from).getTime()) / 86400000);

export const addDays = (d: string, n: number) => new Date(utc(d).getTime() + n * 86400000).toISOString().slice(0, 10);

/** Today / now in India, where the trips happen. */
export const todayStr = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
export const nowTime = () =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());

/** "6 AM", "6:30 PM": short form for the WhatsApp text. */
export const fmtTimeShort = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}`;
};

/** "18 Dec, Fri" */
export const fmtDayLine = (d: string, lang = "en") => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat(locale(lang), { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).formatToParts(utc(d)).map((x) => [x.type, x.value]),
  );
  return `${p.day} ${p.month}, ${p.weekday}`;
};

/** "17 Dec, 2026" (day, month as a word, year) for date fields. */
export const fmtDateLong = (d: string, lang = "en") => {
  const p = Object.fromEntries(new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).formatToParts(utc(d)).map((x) => [x.type, x.value]));
  return `${p.day} ${p.month}, ${p.year}`;
};
