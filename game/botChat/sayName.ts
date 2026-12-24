import { plainName } from '../../utils/plainName';

export const SAY_NAME_MAX = 14;

const CUT = /[\s_\-.|~/\\:;,+=*·•]+/u;
const TAGGED = /[[({<【「『《〔〈][^\])}>】」』》〕〉]{1,6}[\])}>】」』》〕〉]/gu;

export function sayName(display: string): string {
  if (!display) return '';
  const read = (s: string): string[] => {
    const out: string[] = [];
    for (const part of s.split(CUT)) { const p = plainName(part); if (p !== '') out.push(p); }
    return out;
  };
  let words = read(display.replace(TAGGED, ' '));
  if (words.length === 0) words = read(display);
  if (words.length === 0) return '';
  const whole = words.join(' ');
  if (whole.length <= SAY_NAME_MAX) return whole.length >= 2 ? whole : '';
  let s = '';
  for (const w of words) { const t = s === '' ? w : s + ' ' + w; if (t.length > SAY_NAME_MAX) break; s = t; }
  if (s.length >= 3) return s;
  for (const w of words) if (w.length >= 3 && w.length <= SAY_NAME_MAX) return w;
  return words[0].slice(0, SAY_NAME_MAX);
}
