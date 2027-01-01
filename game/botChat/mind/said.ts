import { kindOf } from './lexicon';

const set = (s: string): ReadonlySet<string> => new Set(s.trim().split(/\s+/));
const PLAIN = set(`boat boats ship ships plane planes car cars bus buses truck trucks train trains tram taxi scooter skateboard bike bikes helicopter rocket rockets submarine
  knight knights wizard wizards ninja ninjas pirate pirates king queen prince princess dragon dragons vampire vampires zombie zombies robot robots alien aliens dinosaur dinosaurs ghost ghosts unicorn mermaid astronaut cowboy hero heroes villain giant giants
  sofa couch bed chair table lamp window aisle stairs elevator door house houses castle tent tree trees garden pool cave
  rich famous smart strong fast slow tall short new old funny clever brave lucky invisible loud quiet warm cold hot cool dark light crunchy sweet salty sour spicy fresh frozen fastest slowest strongest smartest biggest smallest
  brain muscles money gold silver diamonds time luck superpower superpowers wings gills horns ears eyes arms legs hair beard
  pen pencil paper book books phone laptop tablet computer console keyboard mouse controller wifi internet tv radio
  shoes sandals boots socks hoodie hoodies shirt shirts hat hats jacket gloves
  salt pepper ketchup mayo mustard honey jam butter cheese noodles noodle rice bread toast cereal pancakes waffles soup salad food candy snacks snow sand fire water ice lava rain wind storm sun
  sword shield bow axe hammer morning night day evening summer winter autumn weekend monday friday breakfast lunch dinner dessert
  shower bath walk run fly swim sleep teleport jump climb drive ride dance sing cook read draw play win lose travel rest stay farm home school work party parties beach mountains sea ocean lake forest desert city village moon mars future past
  friends friend family together solo team teams crowd tank tanks gun guns bullet bullets drone drones trap traps boss bosses crasher crashers leader xp points score level levels maze middle edge arena wheels speed damage health hp armor turret turrets rocketeer skimmer
  worm worms spider spiders bug bugs frog animals animal plants flowers million billion hundred thousand early late forever again ever chess maths math homework
  be have eat drink fight know live talk meet get see go use being able super noob unlimited lost stuck leg arm weak alone here far style soft love mint minutes minute hours hour seconds t`);
const SMALL = set('a an the no to in on with without and more less fewer only just one two three four five six seven eight nine ten many some few much my your own big small huge tiny never always every all of as ones now then next'), VERB = set('be have play drive eat drink fight lose win know live talk meet get see');
const OPEN = set('rather prefer pick choose better wyr you ok like want between is are best worse good whats what which hard question take select first do must him her it them faster stronger bigger cooler easier'), END = set('if what which who do does would could should choose pick decide bro lol pls please tho though man dude honestly why you u quick ok first btw');
const known = (w: string): boolean => PLAIN.has(w) || SMALL.has(w) || /^\d{1,4}$/.test(w) || kindOf(w) !== '';
const DEAR = (w: string): boolean => w === 'friend' || w === 'friends' || w === 'family' || (kindOf(w) === 'animal' && !PLAIN.has(w));
const good = (L: readonly string[]): boolean => L.length > 0 && L.length <= 5 && L.every(known) && L.some((w) => !SMALL.has(w) && !/^\d+$/.test(w)) && !(/\b(?:eat|fight|lose|farm|trap|drink|cook)\b/.test(L.join(' ')) && L.some(DEAR));
const ONE = (L: readonly string[]): boolean => L.length > 1 && L.length <= 5 && L.every(known) && /^ones?$/.test(L[L.length - 1]);
const CHOICE_MAX = 24;
export function choiceOf(t: string): [string, string] | null {
  const W = t.split(' ');
  for (let i = W.length - 2; i > 0; i--) {
    if (W[i] !== 'or') continue;
    let from = i, to = i + 1;
    while (from > 0 && !OPEN.has(W[from - 1]) && i - from < 6) from--;
    while (to < W.length && !END.has(W[to])) to++;
    let A = W.slice(from, i), B = W.slice(i + 1, to);
    while (B.length > 1 && /^(?:more|better|then|most|instead)$/.test(B[B.length - 1])) B.pop();
    for (const w of ['now', 'next', 'then', 'to', 'be', 'being', 'able', 'to']) { if (A.length > 1 && A[0] === w) A.shift(); if (B.length > 1 && B[0] === w) B.shift(); }
    if (A.length > 1 && VERB.has(A[0]) && !VERB.has(B[0])) { A.shift(); if (A.length > 1 && A[0] === 'to') A.shift(); }
    if (A.length > 1 && A[0] === 'one' && !SMALL.has(B[0])) A.shift();
    if (!good(A) || !(good(B) || ONE(B))) return null;
    const a = A.join(' '), b = B.join(' ');
    return a === b || a.length > CHOICE_MAX || b.length > CHOICE_MAX ? null : [a, b];
  }
  return null;
}

const ONES: Readonly<Record<string, number>> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS: Readonly<Record<string, number>> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const N = '(\\d+(?:\\.\\d+)?)';
const F = (s: string): RegExp => new RegExp(s.replace(/#/g, N));
const SUMS: readonly (readonly [RegExp, (a: number, b: number) => string])[] = [
  [F('\\b(?:square root|sq root|root) of #'), (a) => String(Math.round(Math.sqrt(a) * 100) / 100) + '+0'], [F('# (?:percent|%) of #'), (a, b) => `${a}*${b}/100`], [F('# (?:to the power of|\\^) #'), (a, b) => (b <= 12 && a <= 100 ? String(a ** b) + '+0' : '')],
  [F('# squared'), (a) => `${a}*${a}`], [F('\\bhalf (?:of )?#'), (a) => `${a}/2`], [F('\\b(?:a |one )?third of #'), (a) => `${a}/3`], [F('\\b(?:a |one )?quarter of #'), (a) => `${a}/4`], [F('\\b(?:double(?: of)?|twice) #'), (a) => `2*${a}`], [F('\\b(?:triple(?: of)?) #'), (a) => `3*${a}`],
  [F('# take away #'), (a, b) => `${a}-${b}`], [F('\\bsubtract # from #'), (a, b) => `${b}-${a}`], [F('\\b(?:add|adding) # (?:and|to|with) #'), (a, b) => `${a}+${b}`], [F('\\bsum of # and #'), (a, b) => `${a}+${b}`], [F('\\bmultiply # (?:and|by|with) #'), (a, b) => `${a}*${b}`],
  [F('\\bdivide # (?:by|with) #'), (a, b) => `${a}/${b}`], [F('# (?:go|goes|fit|fits) into #'), (a, b) => `${b}/${a}`], [F('# ?: ?#'), (a, b) => `${a}/${b}`],
  [F('#\\D+#\\D*\\beach\\b'), (a, b) => `${a}*${b}`], [F('\\b(?:have|had|got|with)\\b\\D*#\\D*\\b(?:lost|lose|take|took|shoot|shot|gave|give|eat|ate|spend|spent|kill)\\b\\D*#\\D*\\b(?:left|now|remain|remaining)\\b'), (a, b) => `${a}-${b}`],
  [F('#\\D+#\\D*\\b(?:together|in total|altogether)\\b'), (a, b) => `${a}+${b}`], [F('(?:\\b(?:how much is|how much are|whats|what is|what are|and)|^) ?# (?:and|with) #(?: (?:together|makes?|is|equals?|gives?)(?: what)?)?$'), (a, b) => `${a}+${b}`], [F('^# (?:and|with) # (?:makes?|is|equals?|gives?)'), (a, b) => `${a}+${b}`],
];
export function inDigits(text: string): string {
  let t = text.toLowerCase().replace(/['\u2019]/g, '').replace(/(\d),(?=\d{3}\b)/g, '$1');
  t = t.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](one|two|three|four|five|six|seven|eight|nine))?\b/g, (_m, a: string, b?: string) => String(TENS[a] + (b === undefined ? 0 : ONES[b])));
  t = t.replace(/\b(?:(one|two|three|four|five|six|seven|eight|nine|a|\d+) )?(hundred|thousand|million|dozen)\b/g, (_m, a: string | undefined, b: string) => String((a === undefined || a === 'a' ? 1 : ONES[a] ?? Number(a)) * (b === 'hundred' ? 100 : b === 'thousand' ? 1000 : b === 'dozen' ? 12 : 1e6)));
  t = t.replace(/\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)\b/g, (w) => String(ONES[w]));
  if (/\d\s*(?:[-+*/x\u00d7\u00f7]|plus|minus|times|divided by|multiplied by|over)\s*\d/.test(t)) return t;
  t = t.replace(/[?!.,]+(?=\s|$)/g, '').replace(/\s+/g, ' ').trim();
  for (const [re, f] of SUMS) { const m = re.exec(t); if (m === null) continue; const a = Number(m[1]), b = Number(m[2] ?? 0), s = f(a, b); return s === '' || /\de[-+]?\d/.test(s) ? t : s; }
  return t;
}

const LOOSE = set('i mean meant ment the one ones pls please bro bruh dude man lol haha ok okay just about thing option number oh um uh well so then tho though want ask asking asked was is'), FIRST = set('first 1st 1 former'), SECOND = set('second 2nd 2 two last latter other'), PICKS = set('yes yea yeah yep no nope not question guess think of them those these that it choice answer definitely rather more like both');
const HIS = /\byour?s?\b/, ITS = /\b(?:my|im|i|me)\b/, MINE = /^(?:my|mine|me|myself)\b/, YOURS = /^(?:your|yours|ur|urs|you|u|yourself)\b/;
const same = (a: string, b: string): boolean => a === b || (a.length > 3 && b.length > 3 && a.slice(0, 4) === b.slice(0, 4));
const WEAK = set('can could have has had do does did be is are was were get got will would should may must much many long a the to of in on for it that this i you me my your u ur');
export function whichOf(p: string, a: string, b: string, clear: boolean): number {
  const W = p.split(' ').filter((w) => w !== '' && !LOOSE.has(w)), t = W.join(' ');
  if (/\b(?:number|option) one\b/.test(p) || t === 'a') return 0;
  if (t === 'b') return 1;
  if (W.length === 0 ? /\bone\b/.test(p) : /^(?:yes|ya|ye|yea|yeah|yep|yup|y|sure|exactly|correct|right|true|both|that|of course)$/.test(t)) return 0;
  if (/^(?:no|n|nope|nah|no no|neither|none|nothing|not that|not those|(?:neither|none) of (?:them|those|that|these|both)|(?:no )?something else)$/.test(t)) return 2;
  const x = W.some((w) => FIRST.has(w)), y = W.some((w) => SECOND.has(w));
  if (x !== y) { const rest = W.filter((w) => !FIRST.has(w) && !SECOND.has(w) && !PICKS.has(w)); if (rest.length === 0 || (rest.length === 1 && W.length <= 3 && !clear)) return x ? 0 : 1; }
  if (W.length <= 2 && HIS.test(a) !== HIS.test(b) && ITS.test(a) !== ITS.test(b) && (MINE.test(t) || YOURS.test(t))) return MINE.test(t) === HIS.test(a) ? 0 : 1;
  if (clear || W.length > 6 || (/^(?:what|whats|how|why|when|who|whos|where|which|can|could|do|does|did|is|are|am|will|would|should)\b/.test(p) && W.some((w) => !WEAK.has(w) && !a.split(' ').some((v) => same(w, v)) && !b.split(' ').some((v) => same(w, v))))) return -1;
  const A = a.split(' '), B = b.split(' '), n = (P: readonly string[], Q: readonly string[]): number => W.filter((w) => P.some((v) => same(w, v)) && !Q.some((v) => same(w, v))).length, i = n(A, B), k = n(B, A);
  return i === k ? -1 : i > k ? 0 : 1;
}

const FOLK: ReadonlyMap<string, string> = new Map(`american usa|english england|british uk|scottish scotland|welsh wales|irish ireland|canadian canada|mexican mexico|brazilian brazil|argentinian argentina|chilean chile|peruvian peru|colombian colombia|venezuelan venezuela|cuban cuba|jamaican jamaica
  |spanish spain|portuguese portugal|french france|german germany|italian italy|austrian austria|swiss switzerland|belgian belgium|dutch netherlands|danish denmark|swedish sweden|norwegian norway|finnish finland|icelandic iceland|polish poland|czech czechia|slovak slovakia|slovenian slovenia
  |croatian croatia|serbian serbia|bosnian bosnia|albanian albania|macedonian macedonia|greek greece|bulgarian bulgaria|romanian romania|hungarian hungary|moldovan moldova|ukrainian ukraine|belarusian belarus|russian russia|estonian estonia|latvian latvia|lithuanian lithuania|turkish turkey|georgian georgia
  |armenian armenia|kazakh kazakhstan|mongolian mongolia|chinese china|japanese japan|korean korea|taiwanese taiwan|vietnamese vietnam|thai thailand|malaysian malaysia|indonesian indonesia|filipino philippines|indian india|pakistani pakistan|bangladeshi bangladesh|nepali nepal|egyptian egypt|moroccan morocco
  |algerian algeria|tunisian tunisia|ethiopian ethiopia|kenyan kenya|nigerian nigeria|ghanaian ghana|australian australia|european europe|asian asia|african africa`.split('|').map((r) => { const [a, b] = r.trim().split(' '); return [a, b] as const; }));
export function folkOf(W: readonly string[]): string { for (let i = W.length - 1; i >= 0; i--) { const c = FOLK.get(W[i]); if (c !== undefined) return c; } return ''; }
