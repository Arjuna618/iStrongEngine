const _drops: (() => void)[] = [];
let _no = 0;
const _heard = new Set<() => void>();

export function onPicturesLost(drop: () => void): void { _drops.push(drop); }

export function dropPictures(): void {
  _no++;
  for (let i = 0; i < _drops.length; i++) { try { _drops[i](); } catch (e) { console.error('a kept picture could not be dropped:', e); } }
  for (const f of _heard) f();
}

export function picturesNo(): number { return _no; }
export function subscribePictures(f: () => void): () => void { _heard.add(f); return () => { _heard.delete(f); }; }

export function pictureLost(c: unknown): boolean {
  const f = c as { isContextLost?: () => boolean } | null;
  return f !== null && typeof f.isContextLost === 'function' && f.isContextLost() === true;
}
