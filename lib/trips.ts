import type { Trip } from "./types";

/** A trip is "open" until the creator ends it or its end date has passed. */
export const isOpenTrip = (t: Pick<Trip, "ended_at" | "end_date">, today: string) => !t.ended_at && !(t.end_date && t.end_date < today);

/**
 * Which trip to open when the app is opened (D-082):
 * the trip the person last looked at if it is still open, else the trip that is on now or starts soonest, else none.
 */
export function pickTrip(trips: Trip[], today: string, lastId: string | null): Trip | undefined {
  const open = trips.filter((t) => isOpenTrip(t, today));
  const last = open.find((t) => t.id === lastId);
  if (last) return last;
  const sorted = [...open].sort((a, b) => a.start_date.localeCompare(b.start_date));
  return sorted.filter((t) => t.start_date <= today).at(-1) ?? sorted[0]; // the one running now (latest start), else the next one
}

export const LAST_TRIP_KEY = (userId: string) => `tb-last-trip:${userId}`;
/** Set once the app has chosen where to open in this browser session, so the back arrow can still reach "My trips". */
export const OPENED_KEY = "tb-opened";
