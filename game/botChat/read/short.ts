import type { ReadWorld, Reading } from './types';

const FIRST = '(?:(?:ok|yes|um|hmm|well|just|i|want|wanna|said|say|mean|meant|mean|choose|pick|take|to|for|like|a|an|the|be|then|lets|do) )*';
const LAST = '(?: (?:pls|please|ofc|obviously|of course|thing|one|option|bro|bruh|man|dude|friend|lol|then|up|now|sure))*';
const TEAM = new RegExp(`^${FIRST}(?:team|friends?|duo|squad|buddy|buddies|partners?|pals?)${LAST}$`), PEACE = new RegExp(`^${FIRST}(?:peace|truce)${LAST}$`);
const SECOND = /^(?:um |ok |the |i |want |take )*(?:second|2nd|last|latter)(?: (?:one|option|thing|pls|please|bro))*$/, ONE = /^(?:um |ok |the |i |want |take )*(?:first|1st)(?: (?:one|option|thing|pls|please|bro))*$/;
const YES = /^(?:m+h+m+|mm+ h+m+|m hm+|uh ?huh|aha|y|ye|both|both pls|both please|both of them|both lol)$/;

const EACH = /\b(?:each other|one another|eachother)\b/, WE = /\b(?:we|us|you|me|lets|i)\b/;
const GAME = /\bthere (?:is|are) (?:no|never|not any) (?:peace|mercy|love|friends?|teams?)\b.*\b(?:here|(?:in|on) (?:this|the) (?:game|mode|map|place|arena))\b|^no (?:peace|mercy)\b.* in this (?:game|mode)\b/;

const bare = (text: string): string => text.toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/ +/g, ' ').trim();

export const tells = (plain: string): boolean => (EACH.test(plain) && !WE.test(plain)) || GAME.test(plain);

export function shortWords(r: Reading, text: string, waits: ReadWorld['waits']): void {
  if (waits === 'yn') {
    if (r.to.length > 0 || r.about.length > 0) return;
    const t = bare(text), wish = YES.test(t) ? 'yes' : ONE.test(t) ? 'peace' : SECOND.test(t) || (r.wish !== 'team' && TEAM.test(r.plain)) ? 'team' : r.wish !== 'peace' && PEACE.test(r.plain) ? 'peace' : null;
    if (wish !== null) { r.wish = wish; r.sure = 2; r.follow = false; }
    return;
  }
  if ((r.wish === 'peace' || (r.wish === 'provoke' && !r.rude)) && tells(r.plain)) { r.wish = 'none'; r.sure = 0; r.follow = false; }
}
