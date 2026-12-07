"use client";
// Leaflet + OpenStreetMap (D-004). Leaflet is loaded only when a map is shown.
import { useEffect, useRef } from "react";
import type { LayerGroup, Map as LMap } from "leaflet";
import "leaflet/dist/leaflet.css";

export type Pin = { lat: number; lng: number; label: string };

/** `zoom` is used when there is a single pin: 15 = street level, 11 = the whole city around it. */
export default function MapView({ pins, onPick, className = "h-80", zoom = 15 }: { pins: Pin[]; onPick?: (lat: number, lng: number) => void; className?: string; zoom?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<{ m: LMap; layer: LayerGroup } | null>(null);
  const pick = useRef(onPick);
  const draw = useRef<() => void>(() => {});
  const key = JSON.stringify(pins);

  useEffect(() => {
    pick.current = onPick;
  });

  useEffect(() => {
    let gone = false;
    import("leaflet").then(({ default: L }) => {
      if (gone || !el.current) return;
      if (!map.current) {
        // Read-only maps on a phone: one finger scrolls the page, two fingers (pinch) move and zoom the map (D-077).
        // Pinch handling is Leaflet's own touchZoom, which also pans with the fingers' midpoint.
        const m = L.map(el.current, { dragging: !(L.Browser.mobile && !pick.current) }).setView([30.3, 78.0], 6); // north India
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap contributors",
        }).addTo(m);
        m.on("click", (e) => pick.current?.(e.latlng.lat, e.latlng.lng));
        map.current = { m, layer: L.layerGroup().addTo(m) };
      }
      draw.current = () => {
        const { m, layer } = map.current!;
        const list: Pin[] = JSON.parse(key);
        m.invalidateSize();
        layer.clearLayers();
        list.forEach((p) => {
          const icon = L.divIcon({ className: "", html: `<span class="pin"></span>`, iconSize: [28, 28], iconAnchor: [14, 14] });
          const marker = L.marker([p.lat, p.lng], { icon, title: p.label }).addTo(layer);
          const span = marker.getElement()?.querySelector("span");
          if (span) span.textContent = String(list.indexOf(p) + 1);
          const tip = document.createElement("span");
          tip.textContent = p.label; // text, never HTML: labels are user input
          marker.bindPopup(tip);
        });
        if (list.length === 1) m.setView([list[0].lat, list[0].lng], zoom);
        if (list.length > 1) m.fitBounds(list.map((p) => [p.lat, p.lng]), { padding: [30, 30] });
      };
      draw.current();
      setTimeout(() => !gone && map.current?.m.invalidateSize(), 400); // after the sheet finishes sliding
    });
    return () => {
      gone = true;
    };
  }, [key, zoom]);

  useEffect(
    () => () => {
      map.current?.m.remove();
      map.current = null;
    },
    [],
  );

  return <div ref={el} data-vaul-no-drag className={`w-full overflow-hidden rounded-xl border border-line ${className}`} />;
}
