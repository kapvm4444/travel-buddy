// All amounts are integer paise.

/** "1,250.5" -> 125050. Returns null for anything that is not a positive amount with <= 2 decimals. */
export function toPaise(input: string): number | null {
  const s = input.replace(/[,\s₹]/g, "");
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(s)) return null;
  const p = Math.round(Number(s) * 100);
  return p > 0 ? p : null;
}

export function inr(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

/** Equal split; leftover paise go one each to the first members, so the total is always exact. */
export function equalSplit(amount: number, ids: string[]): { member_id: string; share_paise: number }[] {
  if (!ids.length) return [];
  const base = Math.floor(amount / ids.length);
  const extra = amount - base * ids.length;
  return ids.map((member_id, i) => ({ member_id, share_paise: base + (i < extra ? 1 : 0) }));
}

type Paid = { paid_by: string; amount_paise: number };
type Share = { member_id: string; share_paise: number };
type Settled = { from_member: string; to_member: string; amount_paise: number };

export type Totals = { paid: number; share: number; balance: number };

/** balance > 0: will get money. balance < 0: has to give. */
export function totals(ids: string[], expenses: Paid[], splits: Share[], settlements: Settled[]) {
  const t = new Map<string, Totals>(ids.map((id) => [id, { paid: 0, share: 0, balance: 0 }]));
  const row = (id: string) => {
    let r = t.get(id);
    if (!r) t.set(id, (r = { paid: 0, share: 0, balance: 0 }));
    return r;
  };
  for (const e of expenses) {
    row(e.paid_by).paid += e.amount_paise;
    row(e.paid_by).balance += e.amount_paise;
  }
  for (const s of splits) {
    row(s.member_id).share += s.share_paise;
    row(s.member_id).balance -= s.share_paise;
  }
  for (const s of settlements) {
    row(s.from_member).balance += s.amount_paise;
    row(s.to_member).balance -= s.amount_paise;
  }
  return t;
}

/** Greedy "who gives whom": biggest giver pays biggest receiver. At most n-1 payments. */
export function whoGivesWhom(balances: Iterable<[string, { balance: number }]>) {
  const all = [...balances].map(([id, v]) => ({ id, left: v.balance }));
  const give = all.filter((x) => x.left < 0).sort((a, b) => a.left - b.left);
  const get = all.filter((x) => x.left > 0).sort((a, b) => b.left - a.left);
  const out: { from: string; to: string; amount: number }[] = [];
  let i = 0;
  let j = 0;
  while (i < give.length && j < get.length) {
    const amount = Math.min(-give[i].left, get[j].left);
    out.push({ from: give[i].id, to: get[j].id, amount });
    give[i].left += amount;
    get[j].left -= amount;
    if (give[i].left === 0) i++;
    if (get[j].left === 0) j++;
  }
  return out;
}

export type StatementLine =
  | { kind: "bill"; key: string; title: string; date: string | null; amount: number; paidBy: "a" | "b" }
  | { kind: "payment"; key: string; id: string; date: string; amount: number; from: "a" | "b" };

/**
 * The bill between two people, line by line. Positive amounts are money a owes b, negative ones are money b owes a.
 * `net` is the sum: > 0 a has to give b, < 0 b has to give a. Over all other people the nets of one person add up
 * to minus their balance from totals().
 */
export function pairStatement(
  a: string,
  b: string,
  expenses: { id: string; title: string; paid_by: string; spent_on: string | null }[],
  splits: { expense_id: string; member_id: string; share_paise: number }[],
  settlements: { id: string; from_member: string; to_member: string; amount_paise: number; paid_on: string }[],
) {
  const share = new Map(splits.map((x) => [x.expense_id + ":" + x.member_id, x.share_paise]));
  const lines: StatementLine[] = [];
  for (const e of expenses) {
    if (e.paid_by === b) {
      const s = share.get(e.id + ":" + a) ?? 0;
      if (s > 0) lines.push({ kind: "bill", key: e.id, title: e.title, date: e.spent_on, amount: s, paidBy: "b" });
    } else if (e.paid_by === a) {
      const s = share.get(e.id + ":" + b) ?? 0;
      if (s > 0) lines.push({ kind: "bill", key: e.id, title: e.title, date: e.spent_on, amount: -s, paidBy: "a" });
    }
  }
  for (const p of settlements) {
    if (p.from_member === a && p.to_member === b) lines.push({ kind: "payment", key: p.id, id: p.id, date: p.paid_on, amount: -p.amount_paise, from: "a" });
    if (p.from_member === b && p.to_member === a) lines.push({ kind: "payment", key: p.id, id: p.id, date: p.paid_on, amount: p.amount_paise, from: "b" });
  }
  lines.sort((x, y) => (x.date ?? "").localeCompare(y.date ?? ""));
  return { lines, net: lines.reduce((n, l) => n + l.amount, 0) };
}
