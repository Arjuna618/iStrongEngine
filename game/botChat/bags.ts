export interface Rnd { next(): number }

export interface Bank {
  lines: string[];
  need: Uint32Array;
  uses: Uint32Array;
  first?: Uint8Array;
}

export interface Bag {
  order: Uint16Array;
  used: Uint8Array;
  last: Uint16Array;
  lastAt: number;
  rounds: number;
}

export const BAG_HOLD = 20;

export function readBank(text: string, cases: readonly string[] | undefined, facts: readonly string[] | undefined, id: string): Bank {
  const lines: string[] = [], need: number[] = [], uses: number[] = [];
  let now = 0;
  const rows = text.split('\n');
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i].trim();
    if (r === '') continue;
    if (r.charCodeAt(0) === 35) {
      now = 0;
      const w = r.slice(1).trim();
      if (w !== '') for (const c of w.split(/\s+/)) {
        const k = cases === undefined ? -1 : cases.indexOf(c);
        if (k < 0) throw new Error(`bot chat bank ${id}: unknown case #${c}`);
        now |= 1 << k;
      }
      continue;
    }
    let u = 0;
    for (let a = r.indexOf('{'); a >= 0; a = r.indexOf('{', a + 1)) {
      const w = r.slice(a + 1, r.indexOf('}', a)), k = facts === undefined ? -1 : facts.indexOf(w);
      if (k < 0) throw new Error(`bot chat bank ${id}: unknown fact {${w}}`);
      u |= 1 << k;
    }
    lines.push(r); need.push(now >>> 0); uses.push(u >>> 0);
  }
  return { lines, need: Uint32Array.from(need), uses: Uint32Array.from(uses) };
}

export function lineFits(bank: Bank, L: number, have: number): boolean {
  const nd = bank.need[L];
  return ((nd & have) >>> 0) === nd;
}

function shuffle(a: Uint16Array | number[], from: number, rnd: Rnd): void {
  for (let i = a.length - 1; i > from; i--) {
    const j = from + Math.floor(rnd.next() * (i - from + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
}

export function newBag(n: number, rnd: Rnd): Bag {
  const order = new Uint16Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  shuffle(order, 0, rnd);
  return { order, used: new Uint8Array(n), last: new Uint16Array(BAG_HOLD), lastAt: 0, rounds: 1 };
}

function newRound(bag: Bag, bank: Bank, have: number, rnd: Rnd, ok: (line: number) => boolean): boolean {
  const n = bag.order.length;
  const fresh: number[] = [], held: number[] = [], rest: number[] = [];
  for (let i = 0; i < n; i++) { const L = bag.order[i]; if (lineFits(bank, L, have) && ok(L)) fresh.push(L); else rest.push(L); }
  if (fresh.length === 0) return false;
  const most = Math.min(bag.last.length, Math.floor(fresh.length / 3));
  for (let k = 1; k <= bag.last.length && held.length < most; k++) {
    const v = bag.last[(bag.lastAt - k + bag.last.length * 2) % bag.last.length];
    const at = v === 0 ? -1 : fresh.indexOf(v - 1);
    if (at >= 0) { held.push(v - 1); fresh.splice(at, 1); }
  }
  shuffle(fresh, 0, rnd);
  const all = fresh.concat(held);
  shuffle(all, Math.min(held.length, fresh.length), rnd);
  for (let i = 0; i < all.length; i++) { bag.order[i] = all[i]; bag.used[all[i]] = 0; }
  for (let i = 0; i < rest.length; i++) bag.order[all.length + i] = rest[i];
  bag.rounds++;
  return true;
}

function mark(bag: Bag, L: number): void {
  bag.used[L] = 1;
  bag.last[bag.lastAt] = L + 1;
  bag.lastAt = (bag.lastAt + 1) % bag.last.length;
}

export function takeLine(bag: Bag, bank: Bank, have: number, rnd: Rnd, ok: (line: number) => boolean): number {
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < bag.order.length; i++) {
      const L = bag.order[i];
      if (bag.used[L] !== 0 || !lineFits(bank, L, have) || !ok(L)) continue;
      mark(bag, L);
      return L;
    }
    if (round === 1 || !newRound(bag, bank, have, rnd, ok)) return -1;
  }
  return -1;
}

export function takeCaseLine(bag: Bag, bank: Bank, have: number, ok: (line: number) => boolean): number {
  for (let i = 0; i < bag.order.length; i++) {
    const L = bag.order[i];
    if (bag.used[L] !== 0 || bank.need[L] === 0 || !lineFits(bank, L, have) || !ok(L)) continue;
    mark(bag, L);
    return L;
  }
  return -1;
}

export function giveBack(bag: Bag, line: number): void {
  if (line < 0 || line >= bag.used.length) return;
  bag.used[line] = 0;
  const p = (bag.lastAt - 1 + bag.last.length) % bag.last.length;
  if (bag.last[p] === line + 1) { bag.last[p] = 0; bag.lastAt = p; }
}
