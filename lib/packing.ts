// Packing list order: what is shown, and where a dragged item lands. Pure, tested in tests/packing.test.mjs.
import type { PackingItem } from "./types";

export type Sort = "mine" | "name" | "packed";
export type Show = "all" | "left" | "packed";

/** `items` arrive in "my order" (by position). */
export function arrange(items: PackingItem[], sort: Sort, show: Show) {
  const list = items.filter((x) => show === "all" || x.packed === (show === "packed"));
  if (sort === "name") list.sort((a, b) => a.text.localeCompare(b.text));
  if (sort === "packed") list.sort((a, b) => Number(a.packed) - Number(b.packed));
  return list;
}

/** Quantity box: digits only, empty or 0 means no quantity. */
export const parseQty = (text: string) => Number(text.replace(/\D/g, "").slice(0, 3)) || null;

/**
 * New section and position for the dragged items. `overId` is the item they were dropped on,
 * or null when dropped on a section itself (they go to its end). Only moved rows change.
 */
export function drop<T extends Pick<PackingItem, "id" | "section_id" | "position">>(items: T[], moving: Set<string>, activeId: string, section: string | null, overId: string | null) {
  const group = items.filter((x) => x.section_id === section);
  const moved = items.filter((x) => moving.has(x.id));
  const rest = group.filter((x) => !moving.has(x.id));
  let at = rest.length;
  if (overId) {
    const over = rest.findIndex((x) => x.id === overId);
    if (over < 0) return [];
    const from = group.findIndex((x) => x.id === activeId);
    // dragged downwards inside its own section: land below the item, otherwise above it
    at = from >= 0 && from < group.findIndex((x) => x.id === overId) ? over + 1 : over;
  } else if (moved.every((x) => x.section_id === section)) return [];

  const before = rest[at - 1]?.position;
  const after = rest[at]?.position;
  const n = moved.length;
  return moved.map((x, i) => ({
    id: x.id,
    section_id: section,
    position:
      before !== undefined && after !== undefined
        ? before + ((after - before) * (i + 1)) / (n + 1)
        : before !== undefined
          ? before + i + 1
          : after !== undefined
            ? after - n + i
            : x.position,
  }));
}
