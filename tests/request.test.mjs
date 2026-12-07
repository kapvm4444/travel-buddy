import { test } from "node:test";
import assert from "node:assert/strict";
import { isSessionCookie, isHttps, sameOrigin } from "../lib/request.ts";

test("only the session cookie is kept alive", () => {
  for (const yes of ["tb-auth", "tb-auth.0", "tb-auth.12"]) assert.ok(isSessionCookie(yes, "tb-auth"), yes);
  for (const no of ["tb-auth-code-verifier", "tb-auth-flow-abc-code-verifier", "tb-auth.x", "tb-authd", "other"]) {
    assert.ok(!isSessionCookie(no, "tb-auth"), no);
  }
});

test("https and same-origin checks", () => {
  assert.ok(isHttps(new Headers({ "x-forwarded-proto": "https" })));
  assert.ok(!isHttps(new Headers({ "x-forwarded-proto": "http" })));
  assert.ok(sameOrigin(new Headers({ origin: "https://travel.khush.pro", host: "travel.khush.pro" })));
  assert.ok(!sameOrigin(new Headers({ origin: "https://evil.example", host: "travel.khush.pro" })));
  assert.ok(!sameOrigin(new Headers({ host: "travel.khush.pro" })));
});
