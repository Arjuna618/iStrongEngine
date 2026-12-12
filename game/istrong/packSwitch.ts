const _g = globalThis as { __ISTRONG_OLD_PACK?: unknown; process?: { env?: Record<string, string | undefined> } };
const _old = _g.__ISTRONG_OLD_PACK === 1 || _g.process?.env?.ISTRONG_OLD_PACK === '1';

export const ISTRONG_PACK: { readonly ON: number } = { ON: _old ? 0 : 1 };

const _gr = globalThis as { __ISTRONG_OLD_REALM?: unknown; process?: { env?: Record<string, string | undefined> } };
const _oldRealm = _gr.__ISTRONG_OLD_REALM === 1 || _gr.process?.env?.ISTRONG_OLD_REALM === '1';

export const ISTRONG_REALM: { readonly ON: number } = { ON: _oldRealm ? 0 : 1 };
export const ISTRONG_PACK_ROWS: { readonly ON: number } = { ON: ISTRONG_PACK.ON !== 0 && _oldRealm ? 1 : 0 };
