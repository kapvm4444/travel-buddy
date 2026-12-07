"use client";
import { useState } from "react";
import { OTP_LENGTH } from "@/lib/app-config";
import { cx } from "@/components/ui";

/**
 * Classic one-box-per-digit code field.
 * One real (invisible) input sits on top of the boxes, so paste, backspace and
 * the phone's one-time-code autofill all keep working natively.
 */
export function OtpInput({
  value,
  onChange,
  autoFocus,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  label: string;
}) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, OTP_LENGTH - 1);
  return (
    <div className="relative">
      <div className="grid grid-cols-6 gap-2" aria-hidden="true">
        {Array.from({ length: OTP_LENGTH }, (_, i) => (
          <span
            key={i}
            className={cx(
              "grid h-14 place-items-center rounded-xl border-2 bg-card font-display text-2xl font-bold text-ink",
              focused && i === active ? "border-pri" : "border-line",
            )}
          >
            {value[i] ?? ""}
          </span>
        ))}
      </div>
      <input
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
        aria-label={label}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        value={value}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
      />
    </div>
  );
}
