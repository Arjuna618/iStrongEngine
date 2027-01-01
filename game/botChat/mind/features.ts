import { named } from './lexicon';

const SAME: Record<string, string> = {};
for (const row of (`you:u yu yuo ya|are:r|ur:your youre yours|why:y whyy|and:n nd|what:wat wut wht wot waht wha|where:wher whr were_r|when:wen wehn|who:hoo|how:hw hwo|the:da teh th|this:dis tis thsi|that:dat taht tht
im:iam|dont:dnt donot dont't|cant:cannot cnt|pls:plz please plss plsss plis plese pleas|thanks:ty thx tysm tyvm thnx thank thanx tnx thnks|sorry:sry srry sory soz|ok:okay okey k kk oki okie okk
yes:yep yeah yea yup yess yh yeh yus yeap|no:nope nop noo nah na|idk:dunno idek|because:cuz bc cause coz cus becuase becouse|though:tho|about:abt bout|before:b4 befor|people:ppl peeps ppls|something:smth sth somthing smthn
tomorrow:tmr tmrw tomorow|message:msg|messages:msgs|favorite:fav favourite fave favorit favrite favs|color:colour colur|love:luv lov|girlfriend:gf|boyfriend:bf|friend:frend frnd freind frien|friends:frends frnds freinds
bestie:bff|really:rly rlly realy|for_real:fr frfr|with:wit wth|gtg:g2g|later:l8r|great:gr8|wait:w8 wate|mate:m8|see:c|be:b|okay:ight aight|the_best:goat
level:lvl lv lvls|damage:dmg|points:pts|health:hp hlth|score:scor|pentagon:pent penta pentagn|pentagons:pents|doing:doin|going:goin|playing:playin plaing|coming:comin|talking:talkin|looking:lookin|nothing:nothin nthn nun
everyone:every1 evry1 everybody|someone:some1 somebody|anyone:any1 anybody|hello:helo hallo ello hellow|hi:hii hiii hy hai hey heyy heya heyo|bye:bai byee cya|goodnight:gn gnight|goodmorning:gm|bro:bruh brah bruv broo brother
dude:dud|lol:lmao lmfao lolol xd rofl haha hahaha hehe hahah lel|omg:omfg omgg|school:skool scool|homework:hw_|english:englsh inglish|computer:pc comp|phone:fone|birthday:bday|christmas:xmas|dreadnought:dread dreadnaught dreadnot|dreadnoughts:dreads
leader:leeder leadr|strong:stronk strng|weird:wierd|believe:beleive|their:thier|money:mony|beautiful:butiful|dinner:diner|tired:tird|bored:bord|boring:borin|hungry:hungy|crazy:crzy|little:lil|big:bigg|good:gud goood|cool:kool coool`).split(/[|\n]/)) {
  const [to, from] = row.trim().split(':');
  for (const w of (from ?? '').split(/\s+/)) if (w !== '') SAME[w] = to.replace(/_$/, '');
}
const LONGER: Record<string, string> = {
  wyd: 'what are you doing', hru: 'how are you', hyd: 'how are you doing', wbu: 'what about you', hbu: 'what about you', wdym: 'what do you mean', wym: 'what do you mean', wya: 'where are you', wsp: 'whats up', wassup: 'whats up', whatsup: 'whats up', wazzup: 'whats up',
  sup: 'whats up', wsg: 'whats up', idc: 'i dont care', ikr: 'i know right', ily: 'i love you', tbh: 'to be honest', imo: 'i think', ngl: '', smh: '', jk: 'just kidding', nvm: 'nevermind', wtf: 'what the hell', wth: 'what the hell', rly: 'really', wru: 'where are you',
  asl: 'how old are you', irl: 'in real life', gonna: 'gonna', afaik: '', ofc: 'of course', ttyl: 'talk to you later', gg: 'gg', btw: '', lets: 'lets', r: 'are', aru: 'are you', howru: 'how are you', whatru: 'what are you', whoru: 'who are you', ruok: 'are you ok', whos: 'whos',
};
const PAIRS: readonly (readonly [RegExp, string])[] = [
  [/\bi am\b/g, 'im'], [/\b(?:you are|u are|you r)\b/g, 'ur'], [/\bwhat is\b/g, 'whats'], [/\bwho is\b/g, 'whos'], [/\bwhere is\b/g, 'wheres'], [/\bhow is\b/g, 'hows'], [/\bit is\b/g, 'its'], [/\bthat is\b/g, 'thats'], [/\bhe is\b/g, 'hes'],
  [/\bthey are\b/g, 'theyre'], [/\bthere is\b/g, 'theres'], [/\bdo not\b/g, 'dont'], [/\bdoes not\b/g, 'doesnt'], [/\bdid not\b/g, 'didnt'], [/\bis not\b/g, 'isnt'], [/\bare not\b/g, 'arent'], [/\bwill not\b/g, 'wont'], [/\bcan not\b/g, 'cant'],
  [/\bhave not\b/g, 'havent'], [/\bi will\b/g, 'ill'], [/\bi have\b/g, 'ive'], [/\blet us\b/g, 'lets'], [/\bwant to\b/g, 'wanna'], [/\bgoing to\b/g, 'gonna'], [/\bgot to\b/g, 'gotta'], [/\bdont know\b/g, 'idk'], [/\bi idk\b/g, 'idk'],
  [/\bright now\b/g, 'rn'], [/\bbest friend\b/g, 'bestie'], [/\bbest friends\b/g, 'besties'], [/\bnever mind\b/g, 'nevermind'], [/\bgood night\b/g, 'goodnight'], [/\bgood morning\b/g, 'goodmorning'], [/\bthanks you\b/g, 'thanks'], [/\bi guess so\b/g, 'maybe'],
  [/\bwhat r\b/g, 'what are'], [/\bice cream\b/g, 'icecream'], [/\bpentagon shot\b/g, 'penta shot'],
  [/\b(im|feel|feeling|felt|got|get|getting|fell|hes|shes|is|was|be|been|so|very|really|seriously|kinda|bit) ill\b/g, '$1 sick'],
];
const DOUBLE = new Set('cool good soon see need feel food look too free keep sleep week room school moon book all kill still well hell tell call ball full will pull miss boss pass loss less class off egg bee tree three wood hello happy pizza yellow really bigger killer'.split(' '));

const ENDS_IN = /^(?:again|begin|cabin|captain|certain|dolphin|penguin|main|train|brain|rain|cousin|martin|assassin|basin|muffin|pumpkin|twin|login|coin|join|plain|spain|robin|goblin|vitamin|violin|admin|remain|explain|obtain|mountain|contain|curtain|protein|within|berlin|goldin|ruin|chin|skin|thin|spin|pain|gain|chain|drain|grain)$/;
export function wordsOf(text: string): string[] {
  let s = text.toLowerCase().replace(/['\u2019\u2018`\u00b4]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/\d+\s*[-+*x\/\u00d7]\s*\d+/g, ' sumsum ').replace(/[^a-z0-9@]+/g, ' ').trim();
  const out: string[] = [];
  for (let w of s.split(' ')) {
    if (w === '') continue;
    if (/(.)\1\1/.test(w)) { const two = w.replace(/(.)\1{2,}/g, '$1$1'), one = w.replace(/(.)\1{2,}/g, '$1'); w = DOUBLE.has(two) ? two : one; }
    const l = LONGER[w];
    if (l !== undefined) { for (const x of l.split(' ')) if (x !== '') out.push(x); continue; }
    out.push(SAME[w] ?? (w.length > 4 && w.endsWith('in') && !ENDS_IN.test(w) ? w + 'g' : w));
  }
  if (out.length === 1 && s === 'ya') out[0] = 'yes';
  let t = out.join(' ').replace(/_/g, ' ');
  for (const [re, to] of PAIRS) t = t.replace(re, to);
  return t.split(' ').filter((w) => w !== '').map((w, i, a) => (/^\d+$/.test(w) && !/^(?:auto|mega)$/.test(a[i - 1] ?? '') ? '#' : w));
}

const CLASSED = new Set(['country', 'place', 'food', 'sweet', 'fruit', 'drink', 'animal', 'sport', 'color', 'tank', 'mode']);
for (const T of [SAME, LONGER]) Object.setPrototypeOf(T, null);
const AS: Record<string, string> = { sweet: 'food', fruit: 'food', place: 'country' };

export const BUCKETS = 1 << 18;
function hash(s: string): number {
  let h = 0x811c9dc5 | 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h ^= h >>> 15;
  return (h >>> 0) % BUCKETS;
}

export interface Seen { at: number[]; w: number[]; words: string[] }

export function featuresOf(text: string, names: (w: string) => boolean = () => false, rules = ''): Seen {
  const W = wordsOf(text), at: number[] = [], w: number[] = [], put = (s: string, k: number): void => { at.push(hash(s)); w.push(k); };
  const R: string[] = [], K = named(W);
  for (let i = 0, k = 0; i < W.length; i++) {
    while (k < K.length && K[k].at < i) k++;
    if (k < K.length && K[k].at === i) {
      const n = K[k].word.split(' ').length, kind = AS[K[k].kind] ?? K[k].kind;
      put('w:' + K[k].word, 1); put('k:' + kind, 1);
      R.push(CLASSED.has(K[k].kind) ? '@' + kind : K[k].word.replace(/ /g, '_')); i += n - 1; continue;
    }
    const isName = W[i].length > 2 && names(W[i]);
    R.push(isName ? '@name' : W[i]);
    if (isName) { put('k:name', 1); continue; }
    put('w:' + W[i], 1);
    if (W[i].length > 3) { const x = '<' + W[i] + '>', n = x.length; for (let j = 0; j + 3 <= n; j++) put('3:' + x.slice(j, j + 3), 0.32); for (let j = 0; j + 4 <= n; j++) put('4:' + x.slice(j, j + 4), 0.32); }
  }
  const B = ['^', ...R, '$'];
  for (let i = 0; i + 1 < B.length; i++) put('2:' + B[i] + ' ' + B[i + 1], 1);
  for (let i = 0; i + 2 < B.length; i++) put('t:' + B[i] + ' ' + B[i + 1] + ' ' + B[i + 2], 0.8);
  for (let i = 0; i + 2 < R.length; i++) put('s:' + R[i] + ' ' + R[i + 2], 0.6);
  if (R.length <= 4) put('l:' + R.join(' '), 1.5);
  put('n:' + (R.length < 2 ? 1 : R.length < 4 ? 2 : R.length < 7 ? 3 : 4), 0.5);
  if (rules !== '') { put('r:' + rules, 1.5); if (R.length > 0) { put('rf:' + rules + R[0], 0.8); put('rl:' + rules + R[R.length - 1], 0.5); } }
  return { at, w, words: W };
}
