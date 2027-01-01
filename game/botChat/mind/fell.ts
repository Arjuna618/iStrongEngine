export const FELL = {
  TELL: 1, WHO: 2, BACK: 3, WHERE: 4,
  MISS: 5, MINE: 6, AVENGE: 7, YOU: 8, DYING: 9,
  MAD: 10, WHEN: 11, HERE: 12,
  SAD: 13, LIKED: 14, WAS: 15, NOHELP: 16,
} as const;

export interface BsFallen {
  name: string; ago: number; id: string;
  how: number; killer: string; by: string;
  now: 'back' | 'soon' | 'gone'; body: string;
  paid: boolean; mad: boolean; bound: boolean; over: boolean; own: boolean;
}

export interface Fell {
  what: number;
  by: 'friend' | 'name' | 'him' | '';
  told: boolean; soft: boolean;
  all: boolean; best: boolean; mate: boolean;
  real: number;
  today: boolean;
  did: boolean; done: boolean; order: boolean;
  points: boolean; how: boolean; still: boolean;
  rest: string;
}

const FAMILY = 'moms?|mum|mommy|mother|dads?|daddy|father|mama|papa|grandma|grandpa|grandmother|grandfather|nana|brothers?|sisters?|sis|uncle|aunt|auntie|cousins?|parents?|wife|husband|girlfriend|boyfriend|gf|bf|son|daughter|baby|kid|dogs?|doggo|cats?|puppy|kitten|hamsters?|birds?|parrot|fish|goldfish|horse|rabbits?|bunny|pets?|turtle|teacher|classmates?|neighbou?rs?';
const NO_KIND = `(?:my|our|your|his|her|him|you|u|we|i|it|and|or|but|so|was|is|are|am|has|have|had|got|gets?|just|will|would|can|could|who|what|that|this|because|with|for|to|from|by|of|on|in|at|the|a|an|all|no|not|kill\\w*|shot|shoot\\w*|destroy\\w*|die[sd]?|dead|dying|lost|lose|saved?|left|hates?|likes?|loves?|miss\\w*|hit|hits|helps?|friends?|${FAMILY})`;
const KIND = `(?:(?!${NO_KIND}\\b)\\w+ ){0,3}?`;
const FRIEND = '(?:friends?|buddy|buddies|bud|bros?|pals?|mates?|team ?mates?|homies?|homeboy|bodyguards?|guards?|partners?|companions?|ally|allies|besties?|duo|squad(?: ?mates?)?|team|crew|gang|followers?|helpers?|dude|bots?|wingman|sidekick)';
const WHOM = new RegExp(`\\b(?:(?:both|all|every|each|two|three|four|some|one|most|none|another|other)(?: one)?(?: of)? )?(?:(?:my|our) ${KIND}${FRIEND}|(?:a|an|another|the|that|one|two|both|all|other) ${KIND}friends?|friends?(?= of mine))\\b(?! ${FRIEND}\\b)(?: of mine| i (?:had|have|made)\\b(?! to\\b))?`, 'g');
const OF_IT = '(?= (?:just |is |are |was |got |has |have |really )*(?:died|dead|killed|destroyed|gone|dies)\\b)', LEAD = '^((?:(?:omg|oh|no|noo|wait|guys|hey|yo|lol|help|and|but|so|sad|bro|damn|wtf|wow) ){0,3})';
const BARE = new RegExp(`${LEAD}(?:friends?|team ?mates?|mates?|buddy|bodyguard|homie|ally)${OF_IT}`), BRO = new RegExp(`${LEAD}(?:bro|man|dude|guy|(?:little|lil) (?:bro|guy|man))${OF_IT}`);
const TEAM_WORD = /\b(?:team ?mates?|squad(?: ?mates?)?|bodyguards?|guards?|followers?|helpers?|bots?|wingman|sidekick|team|ally|allies|duo)\b/;

const REAL = new RegExp(`\\b(?:irl|real life|real world|in reality|for real life|funeral|hospital|cancer|sick|ill|illness|disease|virus|(?:an|the|car|bike|in|his|her|him|bus|train|plane) accident|car|crash|truck|drunk|driver|school|class|grave|cemetery|heaven|suicide|himself|herself|overdose|drugs|ambulance|doctors?|police|knife|earthquake|flood|drown\\w*|yesterday|tomorrow|tonight|last (?:week|month|year|night|summer|winter|spring|weekend)|(?:days?|weeks?|months?|years?) ago|this (?:morning|week|month|year|summer|winter)|on (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|years old|\\d+ years|childhood|buried|passed away|${FAMILY})\\b`);
const GAVE_ALL = /\b(?:sacrificed?|gave|give|threw) (?:himself|herself|him)\b/g;
const GAME = /\b(?:in (?:the|this|dis) (?:game|match|round|arena|room|mode)|in here|in game|ingame|here|(?:this|the) (?:match|round|game)|boss(?:es)?|crashers?|dreadnoughts?|dreads?|bots?|tanks?|smasher|sniper|respawn\w*|spawn\w*|reviv\w*|lvl|level|xp|score|drones?|traps?|trapper|bullets?|missiles?|ram(?:med|mer|ming)?|portal|asgard|turrets?|shapes?|squares?|pentagons?|base|leader|top 1|noobs?|one ?shot|killsteal\w*|destroyed|popped|by (?:him|bob|that|this|some|the)|(?:him|bob|that guy|this guy|that one|the big one) (?:just )?(?:killed|got|shot|ate|smashed))\b/;
const TODAY = /\btoday\b/;

const W = (s: string): RegExp => new RegExp(`\\b(?:${s})\\b`);
const KILLS = '(?:killed|destroyed|shot|murdered|popped|smashed|rammed|finished|ended|ate|slaughtered|took out|took down|wiped out|wiped?|blew up|one ?shot|kills|keeps killing|got|gets)';
const SOFT = '(?:(?:has|have|had|is|are|was|were|just|really|already|also|now|all|both|sadly|too|got|gets|get|been|being|literally|actually|again|then|even|only|finally|always|keeps?|getting|suddenly|instantly|completely) )*';
const NOT_SO = '(?! (?:asleep|in love|off|over|inside|laughing|tired|serious|meat|to me|of laughter|from laughing|for me lol|to (?:school|work|bed|sleep|play|the)|home|shopping|bad|him)\\b)';
const FALLS = '(?:died|dies|dead|gone|down|fell|fallen|slain|perished|rekt|exploded)';
const HURT = '(?:killed|destroyed|popped|murdered|eaten|smashed|rammed|wiped?(?: out)?|one ?shot|wrecked|blown up|shot(?: down)?|finished|sniped)', AUX = '(?:got|gets|get|was|were|is|are|been|being|getting)';
const INTR = new RegExp(`\\bhim ${SOFT}${FALLS}\\b${NOT_SO}|\\bhim ${SOFT}${AUX} ${SOFT}${HURT}\\b(?! him\\b)|\\bhim ${SOFT}${HURT}(?= (?:lol|bro|noo?|omg|rip|help|sad)\\b|$)|\\bhim (?:always |just )?keeps? (?:on )?dying\\b|\\bhim didnt (?:make it|survive)\\b|\\bhim (?:is )?no more\\b`);
const ACTIVE = new RegExp(`(?:^|\\b(?!(?:i|we|you|u|to|can|will|did|didnt|dont|not|never|wanna|gonna)\\b)\\w+ )${SOFT}${KILLS} him\\b(?! back\\b)`);
const LOST = /\b(?:i|we) (?:just |already |have |also )*lost him\b/;
const SAW = /^(?:\w+ )?(?:i|we) (?:just |literally |even )*(?:saw|seen|watched|heard) him (?:\w+ )?(?:die|dying|fall|explode|get (?:killed|destroyed|shot)|getting (?:killed|destroyed|shot))\b/, NOT_HIM = /^(?:(?:no|omg|oh|wait|hey|wtf|why|please|but|guys) )*(?:no (?:no )+|omg (?:no )+|(?:no |oh |omg )?not )him$/;
const NOT_YET = /\b(?:almost|nearly|didnt|did not|isnt|is not|wasnt|was not|never|hasnt|not|wont|dont|cant|if|unless|until|before|when|whenever|would|could|might|maybe|should|will|gonna|about to|did|is him|are him|was him|were him|let|has him|have him)\b/;
const NO_DOUBT = /\b(?:i )?(?:still )?(?:cant|dont|cannot|do not|wont) (?:believe|understand|get)(?: it| that| this| why| how)?\b|\bwhy not me\b/g;

const YOU = W('(?:you|u) (?:have |just |also |already |really |are the one (?:who|that) |were the one (?:who|that) |is the one (?:who|that) )*(?:killed|destroyed|murdered|shot|ate|popped|smashed|rammed|attacked|kill) him|(?:you|u) (?:keep|always|are) (?:\\w+ )?(?:killing|kill|shooting|destroying) him|why (?:did |would |do |have |are )?(?:you|u) (?:just |even |always |keep |have to |had to )*(?:kill|killed|killing|shoot|shooting|shot|destroy|destroyed|destroying|attack|attacked|murder|ram|get rid of) him|did (?:you|u) (?:just |really )?(?:kill|destroy|shoot|murder) him|(?:it was|was it|was that|that was|it is|is it) (?:you|u) who (?:\\w+ )?(?:killed|destroyed|shot|got) him|him (?:\\w+ ){0,3}?(?:killed|shot|destroyed|murdered) by (?:you|u)');
const YOU_TOO = W('because of (?:you|u)|(?:your|ur) fault');
const NOT_YOU = W('(?:can|could|will|would|please|pls|should|must|may|dont|do not|to|and|or|if) (?:you|u) (?:\\w+ )?kill him|(?:you|u) (?:can|could|should|must|will|dont|didnt|let) (?:\\w+ )?kill him');
const MINE_DID = /\bi (?:(?:just|accidentally|think|accidently|kinda|totally|also|really|by accident|by mistake|guess|have|probably) (?:i )?)*(?:killed|shot|destroyed|hit|murdered|rammed) him\b/;
const MINE = W('(?:its|it is|it was|that was|thats|that is|is|was|all) (?:all |totally |kinda |really )?(?:my|mine) (?:own )?fault|because of me|(?:i am|im) the reason|(?:it|this) (?:is|was) (?:all )?(?:me|on me)|because i (?:was|wasnt|went|left|didnt|couldnt|stopped|ran|got|forgot|pushed|attacked|made|let|am)|i (?:couldnt|could not|cant|cannot|didnt|did not|failed to|should have|shouldve|shoulda|wish i|tried to|wanted to|was too \\w+ to) (?:save|saved|help|helped|protect|protected|heal|healed|reach|reached|defend|defended|rescue)(?: him)?|i (?:didnt|did not|never) (?:mean|meant|want|wanted|try|tried) to (?:\\w+ )?(?:kill|shoot|hit|hurt|destroy) him|i let him (?:die|down)');
const THE_ONE = '(?:who|that|which|whoever|what) (?:\\w+ )?(?:killed|destroyed|got|shot|murdered|did (?:that|this|it) to|ate|hurt) him';
const HUNT = '(?:kill|get|attack|destroy|find|hunt|shoot|follow|smash|beat|chase|target|go for|fight|go after|take out|take down)';
const AVENGE = W(`(?:aveng\\w*|veng\\w*|revenge|payback|pay ?back)(?: \\w+){0,3} him|${HUNT}(?: \\w+){0,3}? ${THE_ONE}|(?:this|that|thats|this is|this one is|its|it is) for him|him (?:will|gonna|is gonna|must|shall|has to|better) (?:\\w+ )?pay for (?:\\w+ )?him|(?:die|pay) for him`);
const ORDER = new RegExp(`^(?:(?!(?:i|im|ill|id|who|did)\\b)\\w+ )*?${HUNT}(?: \\w+){0,3}? ${THE_ONE}\\b`);
const POINTS = new RegExp(`^(?:(?:no|him|the|that|this|it is|get|kill) )*(?:one |guy |tank |dude |bot |noob |player |idiot )?${THE_ONE}$`);
const PAID = W(`i (?:just |already |finally |have |also )*(?:got|killed|destroyed|shot|smashed|beat|caught|ended|finished|popped)(?: \\w+){0,3}? ${THE_ONE}|i (?:just |already |finally |have |also )*avenged him|(?:one|guy|tank|dude|bot|noob|player) ${THE_ONE} (?:is|got|was) (?:\\w+ )?(?:dead|killed|gone|destroyed|down)|that (?:was|one was|kill was) for him|him (?:is|got|was) (?:now )?avenged|(?:got|had|have) (?:my |our )?(?:revenge|payback) for him`);
const WHO = W(`who (?:\\w+ ){0,3}?(?:kill|kills|killed|destroyed?|shot|shoot|got|get|murdered|finished|ended|popped|ate|smashed|rammed|hurt|did (?:this|that|it) to) him|what (?:the \\w+ |just |has )?(?:happened|happend|happen|happens) (?:to|with) him|what (?:just |the \\w+ )?(?:killed|destroyed|got|hit|ate) him|(?:how|why|when|where) (?:the \\w+ )?(?:did|has|was|is|were) him (?:\\w+ )?(?:die|died|dead|fall|fell|go down|get (?:killed|destroyed|shot)|killed|destroyed|lose)|how him (?:die|died)|(?:did|has|have) (?:you|u|anyone|anybody|someone|somebody|any of you|guys) (?:\\w+ )?(?:see|saw|seen|notice|noticed|watch|know)(?: \\w+){0,3}? him (?:\\w+ )?(?:die|died|dying|fall|fell|get (?:killed|destroyed)|got (?:killed|destroyed)|killed|dead)|by who him|him ${SOFT}(?:${FALLS}|${HURT}).* (?:who|what|how) (?:did|was|killed|happened|got)`);
const WHO_BARE = /^(?:\w+ )?(?:(?:did|do|have|has|can|any) (?:you|u|anyone|anybody|someone|idea|clue) (?:\w+ )?)?(?:who (?:did|was) (?:it|that|this)|by (?:who|whom)|what (?:just |the \w+ )?(?:happened|happend)(?: there| here| to him)?)$/;
const BACK = W(`(?:will|is|are|does|do|did|can|could|would|when|if|wont|isnt|cant|how long|until|till|hope|hopefully|wish|think|maybe|has|may)(?: \\w+)*? him(?: \\w+)*? (?:back|return|returns|returned|returning|respawn|respawns|respawned|respawning|spawn|spawns|spawned|spawning|revive|revives|revived|reviving|alive again|rejoin|rejoins|rejoined|join again|forever|for ever|for good|gone|reborn)|(?:bring|want|need|have|give|call|wish)(?: \\w+){0,2}? him (?:\\w+ )?(?:back|again|to life)|(?:bring|get|give|call|want|wish) back him|(?:revive|respawn|resurrect) him|(?:is|are|was|were) him (?:really |already |still |now |even |actually |all )*(?:dead|alive|ok|okay|fine|gone|safe|living|down|killed|destroyed)|did him (?:really |just |actually |even |all )*(?:leave|quit|rage ?quit|disconnect|die|survive|fall|make it|get (?:killed|destroyed)|live)|him (?:will|gonna|is gonna|can|should|has to|must|please|better|is) (?:\\w+ )?(?:come|be|coming) back|come back him`);
const HERE = /^(?:(?:and|so|omg|oh|yay|nice|look|hey|yes|wow|lol|finally|but|wait|ok|good|great|guys|see|thx|bro) )*him (?:(?:is|has|have|are|just|finally|already|now|actually) )*(?:back|respawned|returned|revived|reborn|alive|came back|rejoined|spawned)(?: (?:again|now|lol|yay|finally|guys|bro|already|look|nice|here|with (?:me|us)|to life|thx|and \w+))*$/;
const GET_BACK = /\bget him back\b/;
const WHERE = W('where (?:\\w+ )?(?:is|did|are|has|was|s|the) (?:\\w+ )?him|wheres? him|(?:have|did|has|can|do) (?:you|u|anyone|anybody|someone|somebody) (?:\\w+ )?(?:see|seen|saw|find|found) him|i (?:cant|cannot|dont|can not|do not) (?:find|see) him|him (?:\\w+ )?(?:disappear(?:ed)?|vanished|missing|poofed)|(?:looking|searching) for him');
const MISS = W(`miss(?:ed|ing)? him|him (?:was|were) (?:\\w+ ){0,3}?(?:good|best|great|nice|cool|strong|brave|loyal|only|kind|funny|amazing|awesome|hero|legend|true|favorite|sweet|helpful|strongest|bravest|nicest|him|one|fun|everything)|him (?:was|is) him|i (?:\\w+ )?(?:liked|likes?|loved?|loves|trusted) him|poor (?:little |old )?him|rip (?:to )?(?:\\w+ )?him|rest in (?:peace|pieces?|p) (?:\\w+ )?him|him (?:saved|helped|protected|sacrificed|defended|deserved)|(?:never|wont|not) forget him|without him|him died (?:like )?(?:a|as a) (?:hero|legend)|in memory of him|him was (?:\\w+ )?(?:better|stronger|nicer|cooler|smarter|faster|braver) than \\w+`);
const FAREWELL = /^(?:\w+ )?(?:goodbye|bye|farewell|f for|for|salute|f) him$/;
const DYING = /\bhim (?:is |are )?(?:(?:almost|nearly|really|so|very|soon) )*(?:dying|(?:about to|gonna|will) die|(?:almost|nearly) (?:dead|down|gone)|low|(?:low|half) (?:hp|health)|on (?:very |really )?low (?:hp|health)|in (?:trouble|danger)|under attack|getting (?:shot|killed|attacked|destroyed))\b/;
const MAD = /\b(?:is|are|was|will|would|does|did) him (?:\w+ )?(?:be |get )?(?:mad|angry|upset|annoyed|pissed)\b|\b(?:will|would|can|could|does|do|did|is) him (?:\w+ )?(?:forgive|forgives|hates?|trusts?|likes?|hating) me\b/;
const MAD_SAYS = /\bhim (?:is|are|was|will be|must be) (?:\w+ )?(?:mad|angry|upset|annoyed|pissed)\b/;
const STILL = /\b(?:is|will|would|are) him (?:\w+ )?(?:be )?(?:still )?(?:my|our) (?:friend|mate|buddy|pal|teammate)\b/;
const WHEN = /^(?:(?:and|so|but|ok|oh|lol|bro|hm+|yes|yeah|nice|cool|good) )*(?:when|how (?:long|soon|much longer)|how (?:many|much) (?:more )?(?:seconds?|minutes?|time))(?: \w+){0,5}$/;
const TO_BE = /\b(?:be|as|become|being|like|youre|you are|are you|im|i am|am i) him\b/;

const AVENGE_BARE = /^(?:(?:i|we|you|u|must|will|gonna|ok|now|lets|let|us|me|help|please|pls|want|need|get|go|take|our|my|this|calls|for|is|time|its|it|means|have|to|some|bro|guys|come|on|a|the) )*(?:revenge|payback|vengeance)(?: (?:now|time|please|pls|bro|guys|for (?:this|that|it)))*$/;
const WAS_YOU = /^(?:(?:and|so|but|hey|wait|no|omg|wtf) )*(?:(?:was|is) (?:it|that|this) (?:really |just )?(?:you|u)|(?:it|that) (?:was|is) (?:you|u)|(?:did|have) (?:you|u) (?:just )?(?:do|done|did) (?:it|that|this)|(?:(?:you|u|ur|youre) )?(?:are )?(?:a |such a )?(?:murderer|monster|assassin))$/;
const SAD = /^(?:\w+ )?(?:are|arent|is|not) (?:you|u) (?:\w+ )?(?:sad|crying|upset|heartbroken)(?: too| also| now| about (?:it|that|him))*$|\b(?:do|dont|will|wont) (?:you|u) (?:\w+ )?miss him\b/;
const LIKED = /\b(?:did|didnt|do) (?:you|u) (?:\w+ )?(?:like|love|trust|know) him\b|\bwas him (?:your|ur) (?:\w+ )?friend\b/;
const WAS_WHO = /^(?:\w+ )?who (?:the \w+ )?(?:is|was|are|were) him$/;
const NO_HELP = /\b(?:you|u) (?:\w+ )?(?:could|should|can|might) (?:have |ve |of |a )?(?:\w+ )?(?:saved?|help(?:ed)?|protect(?:ed)?|heal(?:ed)?|defend(?:ed)?|rescued?) him\b|\bwhy (?:didnt|did not|dont) (?:you|u) (?:\w+ )?(?:save|help|protect|heal|defend|rescue) him\b|\b(?:you|u) (?:didnt|did not|never) (?:even )?(?:save|help|protect|heal|defend|rescue|try to \w+) him\b/;

function named(t: string, first: boolean): string {
  let n = 0;
  const s = t.replace(WHOM, (m) => (first && n++ > 0 ? m : 'him'));
  return s === t ? t.replace(BARE, '$1him') : s;
}

export function fellOf(line: string, name: boolean, on = false, just = on): Fell | null {
  const t = ` ${line} `.replace(/ (?:his|her|their) him /g, ' him ').replace(/ (my|our) poor /g, ' poor $1 ').replace(NO_DOUBT, '').replace(GAVE_ALL, 'sacrificed').replace(/\s+/g, ' ').trim();
  if (t === '' || /\bin (?:another|a different|his|her|the other|other|some other|my other) (?:game|match|room|round|server)\b/.test(t)) return null;
  const T0 = named(t, false), friend = T0 !== t, T = friend ? T0 : T0.replace(BRO, '$1him'), one = friend ? named(t, true) : T;
  if (/\byour him\b/.test(T)) return null;
  let m = INTR.exec(one) ?? ACTIVE.exec(one);
  if (m !== null && NOT_YET.test(one.slice(0, m.index + m[0].length).replace(/\bdidnt (?:make it|survive)\b/, ''))) m = null;
  const died = m !== null && !/\b(?:gone|down)$/.test(m[0]);
  if (m === null) m = LOST.exec(one);
  let told = m !== null || SAW.test(one);
  const still = STILL.test(t) || STILL.test(one);
  if (friend && !told && TO_BE.test(T) && !still) return null;
  const has = /\bhim\b/.test(T), gone = told || /\bhim (?:\w+ ){0,2}?(?:die|died|dead|killed|destroyed)\b/.test(T);
  let what = 0, did = false, done = false, order = false;
  if (has && NO_HELP.test(T)) what = FELL.NOHELP;
  else if (has && ((YOU.test(T) && !NOT_YOU.test(T)) || (YOU_TOO.test(T) && gone))) what = FELL.YOU;
  else if (has && PAID.test(T)) { what = FELL.AVENGE; done = true; }
  else if (has && MINE_DID.test(T) && !/\b(?:will|want|can|wanna|gonna|should|could|must|didnt|never|almost|nearly|if|when i)\b/.test(T.slice(0, T.search(MINE_DID)))) { what = FELL.MINE; did = true; }
  else if (has && (MAD.test(T) || still || (!friend && MAD_SAYS.test(T)))) what = FELL.MAD;
  else if (MINE.test(T) && (gone || !has || /\bhim\b/.test(MINE.exec(T)![0]))) { what = FELL.MINE; did = /\bi (?:didnt|did not|never) (?:mean|meant|want|wanted|try|tried) to\b/.test(T); }
  else if (has && AVENGE.test(T)) { what = FELL.AVENGE; order = ORDER.test(T); }
  else if (has && WHO.test(T)) what = FELL.WHO;
  else if (has && (BACK.test(T) || (GET_BACK.test(T) && (friend || name)))) what = FELL.BACK;
  else if (has && HERE.test(T)) what = FELL.HERE;
  else if (has && WHERE.test(T)) what = FELL.WHERE;
  else if (name && WAS_WHO.test(T)) what = FELL.WAS;
  else if (SAD.test(T)) what = FELL.SAD;
  else if (has && !friend && LIKED.test(T)) what = FELL.LIKED;
  else if (has && MISS.test(T)) what = FELL.MISS;
  else if (told) what = FELL.TELL;
  else if (friend && DYING.test(T) && !/\b(?:if|when|dont|not|never|was|almost|nearly) him\b|\b(?:almost|nearly) died\b/.test(T)) what = FELL.DYING;
  else if (name && FAREWELL.test(T)) what = FELL.MISS;
  else if (name && /^(?:(?:no|omg|oh|not|wait|hey|yo|what|wtf|noo|nooo|and|but) )*him$/.test(T)) { what = FELL.TELL; told = true; }
  else if (friend && NOT_HIM.test(T)) { what = FELL.TELL; told = true; }
  else if (WHO_BARE.test(T)) what = FELL.WHO;
  else if (WAS_YOU.test(T)) what = FELL.YOU;
  else if (AVENGE_BARE.test(T)) { what = FELL.AVENGE; order = /\bhelp\b/.test(T); }
  else if (/^(?:\w+ )?did (?:you|u) (?:just |guys )?see (?:that|this|it)$/.test(T)) { what = FELL.TELL; told = true; }
  else if (just && /^(?:(?:but|and|so|ok|bro) )*why(?: (?:did|would|do) (?:you|u) (?:just )?(?:do )?(?:that|this|it|so))?$/.test(T)) what = FELL.YOU;
  else if (on && WHEN.test(T)) what = FELL.WHEN;
  else return null;
  const by = name ? 'name' : friend ? 'friend' : has ? 'him' : '';
  const rest = m === null ? '' : one.slice(m.index + m[0].length).replace(/^ *(?:(?:so|and|now|then|but|too|again|today|lol|bro|man|in here|here|rip|noo?|omg|sad|ok|also|because of \w+|cuz|because|by (?:the |a |some )?\w+|in the game|in this game|for me|protecting me) ?)*/, '').trim();
  return {
    what, by, told, soft: told && !died, all: !/\bone of\b/.test(t) && /\b(?:all|both|every\w*) (?:\w+ )?(?:of )?(?:my|our)\b|\b(?:my|our) (?:\w+ )?(?:friends|buddies|mates|team|squad|teammates|pals|bros|homies|crew)\b/.test(t),
    best: /\b(?:best|closest|oldest|bestest) (?:\w+ )?(?:friend|buddy|bud|mate|pal|bro|homie)\b|\bbestie\b/.test(t), mate: TEAM_WORD.test(t),
    real: REAL.test(t) && !(name && !/\b(?:irl|real life|funeral|hospital)\b/.test(t)) ? 1 : GAME.test(t) ? -1 : 0, today: TODAY.test(t), did, done, order, points: POINTS.test(T), how: /\b(?:how|why|when)\b/.test(T), still, rest,
  };
}

export function fellCase(f: Fell, x: BsFallen | null, b: { me: boolean; self: boolean; near: boolean; foe: boolean; low: boolean; on: boolean }, roll: number): readonly [string, string] {
  const known = x !== null && (x.how === 1 || x.how === 2) && x.killer !== '', home = x !== null && x.bound && x.now !== 'back';
  switch (f.what) {
    case FELL.TELL: return ['ans.palfell', x === null ? 'game' : b.self ? 'self' : b.me ? 'me' : x.how === 3 ? 'you' : f.all && !b.near && x.now !== 'back' ? 'all' : x.now === 'back' ? 'back' : b.foe && !b.near ? 'foe' : b.near && roll < 0.5 ? 'pal' : !home && (roll < 0.8 || x.now === 'gone') ? x.now : ''];
    case FELL.WHO: return ['ans.palwho', x === null ? 'none' : x.how === 3 ? 'you' : b.me ? 'me' : !known ? 'none' : b.self ? 'self' : x.how === 2 ? 'boss' : ''];
    case FELL.BACK: return f.how && x !== null && x.now === 'soon' && !b.self ? ['ans.palwhen', ''] : ['ans.palback', b.self ? 'self' : x === null ? '' : x.now === 'back' ? 'back' : home ? 'here' : x.now === 'gone' ? 'gone' : x.mad ? 'you' : 'soon'];
    case FELL.WHERE: return x === null ? ['', ''] : ['ans.palwhere', b.self ? 'self' : !home && (roll < 0.75 || x.now === 'gone') ? x.now : ''];
    case FELL.MISS: return x === null ? (b.on ? ['ans.palmiss', ''] : ['', '']) : ['ans.palmiss', b.self ? 'self' : b.me ? 'me' : x.now === 'back' ? 'back' : b.near && roll < 0.6 ? 'pal' : x.now === 'soon' && roll < 0.8 ? 'soon' : ''];
    case FELL.MINE: return ['ans.palmine', x !== null && x.how !== 0 ? (x.how === 3 ? 'you' : '') : f.did ? 'you' : ''];
    case FELL.AVENGE: return x === null && !f.done ? (b.on ? ['ans.palavenge', 'none'] : ['', '']) : ['ans.palavenge', f.done || x!.paid ? 'done' : x!.how === 3 ? 'you' : b.me ? 'me' : !known ? 'none' : x!.by === '' ? 'gone' : f.order && b.near ? 'away' : b.near ? 'pal' : ''];
    case FELL.YOU: return x === null && b.on && !f.how ? ['ans.palnotme', 'none'] : x === null || (f.by === '' && f.how && !b.me) ? ['', ''] : b.me ? ['war.youkilledfriend', f.how ? 'why' : ''] : ['ans.palnotme', x.how === 3 ? 'you' : known ? '' : 'none'];
    case FELL.MAD: return x === null ? (b.on && !f.still ? ['ans.palmad', ''] : ['', '']) : f.still && x.now === 'gone' && !home ? ['ans.palback', 'gone'] : ['ans.palmad', b.self ? (x.mad ? 'mad' : f.still ? 'yes' : 'self') : f.still ? (x.mad ? 'lost' : 'still') : x.mad ? 'you' : x.how === 3 ? 'oops' : ''];
    case FELL.WHEN: return x === null ? ['ans.palback', ''] : x.now === 'soon' && !b.self ? ['ans.palwhen', ''] : ['ans.palback', b.self ? 'self' : home ? 'here' : x.now];
    case FELL.HERE: return x === null || (f.by === 'him' && x.now !== 'back') ? ['', ''] : ['ans.palback', b.self ? 'self' : x.now === 'back' ? 'seen' : 'notyet'];
    case FELL.SAD: return x === null || !(b.near || b.self) ? ['', ''] : ['ans.palmiss', b.self ? 'self' : 'sad'];
    case FELL.LIKED: return x === null || !b.near || b.self ? ['', ''] : ['ans.palmiss', 'liked'];
    case FELL.WAS: return x === null ? ['', ''] : b.self ? ['ans.palback', 'self'] : ['ans.palwho', 'was'];
    case FELL.NOHELP: return x === null ? ['', ''] : ['us.whynohelp', ''];
    case FELL.DYING: return ['ans.paldying', b.near ? (b.low ? 'low' : 'pal') : ''];
  }
  return ['', ''];
}

export function ofItself(line: string): string {
  return /\bwho (?:\w+ ){0,2}?(?:killed|got|destroyed|shot|did (?:this|that) to) (?:you|u)\b|\bwhat (?:just )?(?:happened|happend) (?:to|with) (?:you|u)\b|\bhow did (?:you|u) die\b|\b(?:you|u) (?:just |really )?(?:died|got (?:killed|destroyed)|were (?:dead|killed|gone))\b|\bdid (?:you|u) (?:just |really )?(?:die|get killed)\b/.test(line)
    ? line.replace(/\b(?:you|u)\b/g, 'him') : '';
}

export function realOrGame(said: string): number {
  const line = said.replace(/^(?:(?:no|nope|nah|yes|yeah|oh|sorry|but|well|i mean|i meant|bro|lol) )+/, '');
  if (/\b(?:not|no|isnt|wasnt|never) (?:\w+ ){0,3}?(?:real|irl|reality)\b/.test(line) || /\b(?:just|only) (?:\w+ ){0,2}?(?:a )?(?:bot|game|tank)\b/.test(line)) return 1;
  if (/\bnot (?:\w+ ){0,2}?(?:game|bot|here|tank)\b/.test(line)) return 0;
  const real = /\b(?:real|irl|reality|life|outside|seriously|for serious|truly)\b/.test(line), game = /\b(?:game|ingame|here|bot|bots|match|tank|round|teammate|this one|playing)\b/.test(line);
  return real === game ? -1 : real ? 0 : 1;
}
export function putsRight(line: string): number {
  const k = realOrGame(line);
  return k >= 0 && line.split(' ').length <= 8 && !/\b(?:love[sd]?|like[sd]?|play(?:ed|s)?|used|together|with|always|favou?rite|when|what|who|where|how|why)\b/.test(line) && (k === 1 ? /\b(?:in (?:the|this) (?:game|match|round)|in here|in ?game|bot|bots|tank|teammate|not (?:in )?(?:real|irl|for real)|not (?:a )?real)\b/ : /\b(?:irl|real life|for real|in reality|real person|real friend|not (?:in )?(?:the|this|a) (?:game|bot))\b/).test(line) ? k : -1;
}
