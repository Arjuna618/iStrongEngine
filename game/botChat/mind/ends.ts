import { endsText } from './mind';

export interface End { riddle: boolean; end: string; words: string[] }
const _ends = new Map<string, End>();
let _from = '';
export function endOf(line: string): End | null {
  const t = endsText();
  if (t !== _from) {
    _from = t; _ends.clear();
    for (const l of t.split('\n')) { const p = l.split('|'); if (p.length === 4) _ends.set(p[1], { riddle: p[0] === 'r', end: p[2], words: p[3].split(' ') }); }
  }
  return _ends.get(line) ?? null;
}
export const hisRiddle = (text: string): string => endOf(text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\bu\b/g, 'you').replace(/\bur\b/g, 'your'))?.end ?? '';
const TELL = /^(?:(?:ok|oh|hm+|um+|uh|well|lol|haha|bro|so|and|but|no|nah|then|just|pls|please|honestly) )*(?:idk|i dunno|dunno|(?:i )?(?:really )?(?:dont|do not) (?:know|get it)|(?:i have |i got |got |ive )?no (?:idea|clue)|not sure|(?:i )?give up|i pass|pass|tell me|say it|tell us|what|whats that|what is it|what is that|whats it|why|why tho|how|how so|who|(?:whats |what is )?the (?:answer|solution)|(?:i )?cant guess(?: it)?|too hard|thats hard|hard one|surprise me|go on|go ahead|reveal it|finish it|the end|idk what)\b(?: (?:is|it|its|then|tell|me|pls|please|bro|lol|man|dude|now|so|the|answer|solution|that|u|you|say|just|idk|what|why|i|give|up|was|could|be|did|he|she|they|though|tho))*$/;
export function guessOf(e: End, p: string): 'yes' | 'tell' | 'no' | '' {
  const W = p.split(' ').filter((w) => w !== '');
  if (W.length === 0) return '';
  if (W.length <= 9 && W.some((w) => e.words.includes(w))) return 'yes';
  if (TELL.test(p)) return 'tell';
  return W.length <= 6 ? 'no' : '';
}
export const GUESS = /^(?:(?:hm+|um+|uh|ok|oh|so|well|lol|maybe|i think|i guess|is it|it is|its|is that|probably|could it be|my guess is) )*(?:an?|the|is it|its|it is|maybe|my|your|ur) \w+(?: \w+){0,2}$/;
