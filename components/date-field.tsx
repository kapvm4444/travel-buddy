"use client";
// Date field that shows "17 Dec, 2026" (Indian order, month as a word) and opens the phone's / browser's calendar on tap.
// A transparent native <input type="date"> sits on top, so the real picker and its keyboard support are kept.
import { LuCalendarDays, LuX } from "react-icons/lu";
import { fmtDateLong } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import { cx, inputClass } from "@/components/ui";

export function DateField({ value, onChange, min, clearable, placeholder }: { value: string; onChange: (v: string) => void; min?: string; clearable?: boolean; placeholder?: string }) {
  const { t, lang } = useI18n();
  return (
    <div className="relative">
      <div className={cx(inputClass, "flex items-center gap-2")}>
        <LuCalendarDays className="shrink-0 text-pri" />
        <span className={cx("min-w-0 flex-1 truncate", !value && "text-mut")}>{value ? fmtDateLong(value, lang) : (placeholder ?? "")}</span>
      </div>
      <input
        type="date"
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.(); // desktop browsers only open the calendar from the small icon otherwise
          } catch {}
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      {clearable && value && (
        <button type="button" onClick={() => onChange("")} aria-label={t("common.clearDate")} className="press absolute right-1 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-mut">
          <LuX />
        </button>
      )}
    </div>
  );
}
