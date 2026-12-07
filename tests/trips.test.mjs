import { test } from "node:test";
import assert from "node:assert/strict";
import { pickTrip } from "../lib/trips.ts";

const trip = (id, start_date, end_date = null, ended_at = null) => ({ id, name: id, start_date, end_date, ended_at });
const today = "2026-12-07";

test("opens the remembered trip while it is still open", () => {
  const trips = [trip("goa", "2026-12-18", "2026-12-24"), trip("lonavala", "2026-12-10", "2026-12-12")];
  assert.equal(pickTrip(trips, today, "goa")?.id, "goa");
});

test("a remembered trip that is over is skipped for the nearest open one", () => {
  const trips = [trip("old", "2026-11-01", "2026-11-05"), trip("goa", "2026-12-18", "2026-12-24"), trip("lonavala", "2026-12-10", "2026-12-12")];
  assert.equal(pickTrip(trips, today, "old")?.id, "lonavala");
  assert.equal(pickTrip(trips, today, null)?.id, "lonavala");
});

test("a trip that is on now beats one that starts later", () => {
  const trips = [trip("later", "2026-12-09", "2026-12-12"), trip("now", "2026-12-05", "2026-12-09")];
  assert.equal(pickTrip(trips, today, null)?.id, "now");
});

test("a trip the creator ended counts as over, and no open trip means no pick", () => {
  const trips = [trip("ended", "2026-12-06", "2026-12-20", "2026-12-07T10:00:00Z"), trip("old", "2026-11-01", "2026-11-05")];
  assert.equal(pickTrip(trips, today, "ended"), undefined);
});
