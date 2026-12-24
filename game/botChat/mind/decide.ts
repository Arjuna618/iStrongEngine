import type { Reading, Wish } from '../read/types';
import { wordsOf } from './features';
import { askName, codeFor, topicOf, worthOf, type Judged } from './mind';

export const DC = {
  DEED: 0.5, DEED_ASK: 0.3, DEED_VS: 0.8,
  SCENE_VS: 0.45, SCENE_GUESS: 0.45, SCENE_TALK: 0.35, SCENE: 0.35,
  NONE: 0.5,
  EITHER: 0.55, EITHER_BOTH: 0.35, EITHER_SECOND: 0.1,
  RULE: 0.6, RULE_TOO: 0.2,
  THREAT: 0.45,
};
const DEEDS = new Set<Wish>(['peace', 'team', 'provoke', 'leave', 'keepup', 'help', 'attack', 'come', 'wait', 'stop', 'move']);
export const AS_WISH: Readonly<Record<string, Wish>> = {
  'hi.all': 'hello', hello: 'hello', howareyou: 'howareyou', doing: 'doing', why: 'why', areyoubot: 'areyoubot', cya: 'bye', itsok: 'sorry', welcome: 'thanks', gg: 'praise', laugh: 'laugh',
  'hi.heyyou': 'name', 're.what': 'again',
};
const FOLLOW = /\b(?:follow|come|with me|join|walk|go with|stay with|behind me|along)\b/;
const SHORT = new Set<Wish>(['yes', 'no', 'you', 'all', 'nobody', 'name', 'again']);

export interface Said {
  r: Reading;
  ti: number;
  p: number;
  two?: readonly [number, number];
}
const isFav = (ti: number): boolean => ti >= 0 && topicOf(ti)!.id.startsWith('fav.');
function torn(r: Reading, j: Judged): readonly [number, number] | undefined {
  if (j.p >= DC.EITHER || j.p2 < DC.EITHER_SECOND || j.p + j.p2 < DC.EITHER_BOTH || SHORT.has(r.wish) || (r.sure !== 0 && DEEDS.has(r.wish))) return undefined;
  const a = codeFor(j.ti, j.wish), b = codeFor(j.ti2, j.wish2);
  return askName(a) === '' || askName(b) === '' || askName(a) === askName(b) || (isFav(j.ti) && isFav(j.ti2)) ? undefined : [a, b];
}
export function decide(R: Reading, j: Judged): Said { const r = weighed(R, j), s = settled(r, j), two = torn(r, j); return two === undefined ? s : { ...s, two }; }
const OF_THING = /^(?:(?:and|but|so|ok|hey|hi|bro|wait|well|oh|btw) )*(?:(?:do|did) you (?:even |also )?know|(?:have|did) you (?:ever |already )?(?:heard?|seen?|watch(?:ed)?|read|play(?:ed)?)(?: (?:of|about))?|ever (?:heard|seen|watched|read|played)(?: (?:of|about))?)(?: the| an?(?= \w+ called))?(?: (?:movie|film|song|band|singer|show|series|anime|book|game|cartoon|comic)(?: called)?)? ([a-z0-9]+(?: [a-z0-9]+){0,2})$/;
const NO_THING = /^(?:how|what\w*|where\w*|who\w*|why|when|which|if|that|this|these|those|it|them|him|her|me|us|you|your|any\w*|some\w*|every\w*|a|an|the|my|mine|his|our|their|there|here|we|i|im|he|hes|she|they|theyre|of|about|now|then|before|yet|already|too|bob)\b/;
export const asksOfThing = (text: string): boolean => { const m = OF_THING.exec(wordsOf(text).join(' ')); return m !== null && !NO_THING.test(m[1]); };
const ASKED = /^(?:(?:and|but|so|ok|hey|bro|wait|well|oh|lol|hm+|yo|then) )*(?:who|whos|what|whats|when|where|wheres|why|how|hows|which|whose|can|could|do|does|did|is|are|am|was|were|will|would|should|have|has|dont|didnt|arent|isnt|wont) /;
function weighed(r: Reading, j: Judged): Reading {
  if (r.sure === 0 || !DEEDS.has(r.wish)) return r;
  const threat = r.wish === 'provoke' && !r.rude && ASKED.test(r.plain);
  if (r.sure === 1 ? !threat : !threat && worthOf(r.rules) >= DC.RULE) return r;
  const bar = threat ? DC.THREAT : DC.RULE_TOO;
  return (j.wish === r.wish && j.p >= bar) || (j.wish2 === r.wish && j.p2 >= bar) ? r : { ...r, wish: 'none', sure: 0, follow: false };
}
function settled(r: Reading, j: Judged): Said {
  const deed = r.sure !== 0 && DEEDS.has(r.wish), none = r.sure === 0 || r.wish === 'none' || r.wish === 'question';
  if (j.p <= 0) return { r, ti: -1, p: 0 };
  if (j.wish === 'none') return { r: (deed && (r.sure === 2 || j.p < DC.NONE)) || (!none && j.p < DC.NONE) || SHORT.has(r.wish) ? r : { ...r, wish: 'none', sure: 0 }, ti: -1, p: j.p };
  if (j.wish !== '') {
    const W = j.wish as Wish;
    if (deed && r.wish === W) return { r: r.sure === 2 || j.p < DC.DEED ? r : { ...r, sure: 2 }, ti: -1, p: j.p };
    if (deed && r.sure === 2 && j.p < DC.DEED_VS) return { r, ti: -1, p: 0 };
    const k = j.p >= DC.DEED ? 2 : (W === 'peace' || W === 'team') && j.p >= DC.DEED_ASK && !deed ? 1 : 0;
    if (k === 0) return { r, ti: -1, p: 0 };
    return { r: { ...r, wish: W, sure: k, follow: r.follow || (W === 'team' && FOLLOW.test(r.plain)) }, ti: -1, p: j.p };
  }
  if (j.p < (deed ? (r.sure === 2 ? DC.SCENE_VS : DC.SCENE_GUESS) : none ? DC.SCENE : DC.SCENE_TALK)) return { r, ti: -1, p: 0 };
  const id = topicOf(j.ti)!.id, w = AS_WISH[id];
  if (w !== undefined) return { r: { ...r, wish: w, sure: 2, all: r.all || id === 'hi.all' }, ti: -1, p: j.p };
  return { r, ti: j.ti, p: j.p };
}
