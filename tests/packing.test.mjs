import { test } from "node:test";
import assert from "node:assert/strict";
import { arrange, drop, parseQty } from "../lib/packing.ts";

const item = (id, position, section_id = null, packed = false) => ({ id, text: id, position, section_id, packed });
const items = [item("c", 1, null, true), item("a", 2), item("b", 3), item("z", 10, "s")];
const apply = (changes) =>
  items
    .map((x) => ({ ...x, ...changes.find((c) => c.id === x.id) }))
    .sort((a, b) => a.position - b.position);
const order = (list, section) => list.filter((x) => x.section_id === section).map((x) => x.id).join("");

test("sort and show", () => {
  assert.equal(order(arrange(items, "mine", "all"), null), "cab");
  assert.equal(order(arrange(items, "name", "all"), null), "abc");
  assert.equal(order(arrange(items, "packed", "all"), null), "abc");
  assert.equal(order(arrange(items, "mine", "left"), null), "ab");
  assert.equal(order(arrange(items, "mine", "packed"), null), "c");
});

test("drag inside a section, down and up", () => {
  assert.equal(order(apply(drop(items, new Set(["c"]), "c", null, "a")), null), "acb");
  assert.equal(order(apply(drop(items, new Set(["b"]), "b", null, "c")), null), "bca");
});

test("drag into another section, one and several", () => {
  assert.equal(order(apply(drop(items, new Set(["a"]), "a", "s", null)), "s"), "za");
  assert.equal(order(apply(drop(items, new Set(["b", "c"]), "b", "s", "z")), "s"), "cbz");
  assert.equal(order(apply(drop(items, new Set(["a"]), "a", "empty", null)), "empty"), "a");
});

test("dropping on nothing new changes nothing", () => {
  assert.deepEqual(drop(items, new Set(["a"]), "a", null, null), []);
  assert.deepEqual(drop(items, new Set(["a"]), "a", null, "a"), []);
});

test("quantity", () => {
  assert.equal(parseQty(""), null);
  assert.equal(parseQty("0"), null);
  assert.equal(parseQty("12"), 12);
  assert.equal(parseQty("5000"), 500);
});
