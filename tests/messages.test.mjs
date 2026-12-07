// Both languages must have the same keys, and every {placeholder} must be filled by the code that uses the key.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const load = (l) => JSON.parse(readFileSync(new URL(`../messages/${l}.json`, import.meta.url), "utf8"));
const en = load("en");
const gu = load("gu");
const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const sources = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : /\.tsx?$/.test(f) ? [readFileSync(p, "utf8")] : [];
  });

test("same keys and placeholders in both languages", () => {
  assert.deepEqual(Object.keys(gu).sort(), Object.keys(en).sort());
  for (const k of Object.keys(en)) {
    // a language may leave a value out, never invent one
    for (const h of holes(gu[k])) assert.ok(holes(en[k]).includes(h), `${k}: gu has unknown {${h}}`);
  }
});

test("code passes every placeholder", () => {
  const code = ["app", "components"].flatMap(sources).join("\n");
  const calls = [...code.matchAll(/\bt\("([\w.]+)",\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\)/g)];
  assert.ok(calls.length > 15, "expected to find translated calls with values");
  for (const [, key, args] of calls) {
    for (const h of holes(en[key] ?? "")) {
      assert.match(args, new RegExp(`(^|[,{\\s])${h}\\b`), `${key}: {${h}} is not passed`);
    }
  }
});
