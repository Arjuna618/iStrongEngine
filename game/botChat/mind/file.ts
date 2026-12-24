export function reach(u: URL): URL | null {
  if (u.protocol === 'file:') return null;
  const own = (globalThis as { __istrongOwnAddress?: string }).__istrongOwnAddress;
  return own === undefined || own === '' ? u : new URL(u.pathname, own);
}
