"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { LuMapPin, LuX } from "react-icons/lu";
import { useI18n } from "@/lib/i18n";
import { inputClass } from "./ui";

const MapView = dynamic(() => import("./map"), { ssr: false });

export type Place = { place_name: string | null; lat: number | null; lng: number | null };
type Hit = { place_id: number; display_name: string; lat: string; lon: string };

export function PlacePicker({ value, onChange }: { value: Place; onChange: (p: Place) => void }) {
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    if (q.trim().length < 3) return;
    const stop = new AbortController();
    // Nominatim allows 1 request per second
    const timer = setTimeout(async () => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&accept-language=${lang}&q=${encodeURIComponent(q.trim())}`;
        const res = await fetch(url, { signal: stop.signal });
        if (res.ok) setHits(await res.json());
      } catch {}
    }, 1000);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [q, lang]);

  const has = value.lat != null && value.lng != null;

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">
        {t("plan.place")} <span className="font-normal text-mut">({t("common.optional")})</span>
      </p>
      {(has || value.place_name) && (
        <div className="flex items-center gap-2">
          <LuMapPin className="shrink-0 text-pri" />
          <input
            className={inputClass}
            aria-label={t("plan.place")}
            value={value.place_name ?? ""}
            onChange={(e) => onChange({ ...value, place_name: e.target.value })}
          />
          <button type="button" aria-label={t("plan.removePlace")} onClick={() => onChange({ place_name: null, lat: null, lng: null })} className="grid h-11 w-11 shrink-0 place-items-center">
            <LuX />
          </button>
        </div>
      )}
      <input className={inputClass} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("plan.searchPlace")} aria-label={t("plan.searchPlace")} />
      {(q.trim().length < 3 ? [] : hits).map((h) => (
        <button
          type="button"
          key={h.place_id}
          onClick={() => {
            onChange({ place_name: h.display_name.split(",").slice(0, 2).join(",").trim(), lat: Number(h.lat), lng: Number(h.lon) });
            setQ("");
            setShowMap(true);
          }}
          className="press block min-h-12 w-full rounded-xl border border-line px-3 py-2 text-left text-sm"
        >
          {h.display_name}
        </button>
      ))}
      <button type="button" onClick={() => setShowMap(!showMap)} className="min-h-11 text-sm font-semibold underline">
        {t("plan.dropPin")}
      </button>
      {showMap && (
        <MapView
          className="h-56"
          pins={has ? [{ lat: value.lat!, lng: value.lng!, label: value.place_name ?? "" }] : []}
          onPick={(lat, lng) => onChange({ place_name: value.place_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng })}
        />
      )}
    </div>
  );
}
