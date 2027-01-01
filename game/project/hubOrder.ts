export const HUB_ORDER_META = 'hubOrder';

export function inMyOrder<T extends { id: string; created: number }>(items: readonly T[], order: readonly string[] | null): T[] {
  const at = new Map<string, number>();
  if (order) for (let i = 0; i < order.length; i++) at.set(order[i], i);
  const known = items.filter(i => at.has(i.id)).sort((a, b) => at.get(a.id)! - at.get(b.id)!);
  const rest = items.filter(i => !at.has(i.id)).sort((a, b) => a.created - b.created);
  return known.concat(rest);
}
export function movedInOrder(order: readonly string[], id: string, before: string | null, after: string | null): string[] {
  const out = order.filter(x => x !== id);
  const b = before === null ? -1 : out.indexOf(before), a = after === null ? -1 : out.indexOf(after);
  out.splice(b >= 0 ? b : a >= 0 ? a + 1 : out.length, 0, id);
  return out;
}
export function orderFrom(v: unknown): string[] | null {
  return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : null;
}
