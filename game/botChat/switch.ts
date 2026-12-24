const _g = globalThis as { __ISTRONG_OLD_BOTCHAT?: unknown; process?: { env?: Record<string, string | undefined> } };
const _old = _g.__ISTRONG_OLD_BOTCHAT === 1 || _g.process?.env?.ISTRONG_OLD_BOTCHAT === '1';

export const BOT_CHAT: { ON: number } = { ON: _old ? 0 : 1 };
