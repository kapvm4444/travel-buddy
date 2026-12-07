import { test } from "node:test";
import assert from "node:assert/strict";
import { toPaise, equalSplit, totals, whoGivesWhom, inr, pairStatement } from "../lib/money.ts";

test("parse amounts", () => {
  assert.equal(toPaise("1,250.5"), 125050);
  assert.equal(toPaise("0.1"), 10);
  for (const bad of ["", "0", "-5", "1.234", "abc"]) assert.equal(toPaise(bad), null);
});

test("indian grouping", () => assert.equal(inr(12500000), "₹1,25,000"));

test("equal split keeps every paisa", () => {
  assert.deepEqual(equalSplit(10000, ["a", "b", "c"]).map((x) => x.share_paise), [3334, 3333, 3333]);
});

test("balances and who gives whom clear to zero", () => {
  const ids = ["a", "b", "c", "d"];
  const expenses = [{ paid_by: "a", amount_paise: 4000 }, { paid_by: "b", amount_paise: 1001 }];
  const splits = [...equalSplit(4000, ids), ...equalSplit(1001, ["c", "d"])];
  const settlements = [{ from_member: "c", to_member: "a", amount_paise: 500 }];
  const t = totals(ids, expenses, splits, settlements);
  assert.equal([...t.values()].reduce((n, v) => n + v.balance, 0), 0);
  const pays = whoGivesWhom(t);
  assert.ok(pays.length <= ids.length - 1);
  const after = totals(ids, expenses, splits, [
    ...settlements,
    ...pays.map((p) => ({ from_member: p.from, to_member: p.to, amount_paise: p.amount })),
  ]);
  assert.ok([...after.values()].every((v) => v.balance === 0));
});

test("person-to-person bills add up to each person's balance", () => {
  const ids = ["a", "b", "c"];
  const expenses = [
    { id: "e1", title: "Hotel", paid_by: "a", spent_on: "2026-12-18", amount_paise: 30000 },
    { id: "e2", title: "Lunch", paid_by: "b", spent_on: null, amount_paise: 10001 },
  ];
  const splits = [...equalSplit(30000, ids).map((x) => ({ expense_id: "e1", ...x })), ...equalSplit(10001, ["a", "b"]).map((x) => ({ expense_id: "e2", ...x }))];
  const settlements = [{ id: "s1", from_member: "c", to_member: "a", amount_paise: 4000, paid_on: "2026-12-20" }];
  const sums = totals(ids, expenses, splits, settlements);
  for (const me of ids) {
    const net = ids.filter((o) => o !== me).reduce((n, o) => n + pairStatement(me, o, expenses, splits, settlements).net, 0);
    assert.equal(net, -sums.get(me).balance);
  }
  // opposite views of the same pair mirror each other, and the payment shows up as a line
  const ab = pairStatement("a", "b", expenses, splits, settlements);
  assert.equal(ab.net, -pairStatement("b", "a", expenses, splits, settlements).net);
  assert.equal(pairStatement("c", "a", expenses, splits, settlements).lines.filter((l) => l.kind === "payment").length, 1);
});
