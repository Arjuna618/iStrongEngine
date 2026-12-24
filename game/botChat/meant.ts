import { tells } from './read/short';
import { SMALL_FIX } from '../smallFixSwitch';

export const SAYS = {
  ELSE: 0,
  AWAY: 1, BYE: 2,
  GOING: 3, GOTO: 4,
  WARN: 5, CHEER: 6, NICE: 7,
  HALT: 8,
  SOOTHE: 9,
  COMEON: 10,
  LONE: 11,
  HOLD: 12,
  GRIPE: 13,
} as const;

export const MT = { AFTER: 15000, WHY: 25000, OTHER: 15000, LEAVE: 20000, NAMED: 9000, HURT: 60000 } as const;

const OPEN = '(?:(?:hi|hey|yo|ok|okay|oh|bro|bruh|dude|man|friend|buddy|mate|guys|lol|haha|omg|wow|no|yes|and|but|so|well|pls|please|quick|sorry|gg|nice|my|good|hmm|then|now) )*';
const TAIL = '(?: (?:pls|please|bro|bruh|dude|man|my|friend|friends|buddy|mate|guys|all|everyone|lol|haha|omg|wow|now|fast|quick|here|again|then|though|ok|okay|yes|no|gg|you|too|really|just|man))*';
const whole = (w: string): RegExp => new RegExp(`^${OPEN}(?:(?:${w})${TAIL}(?: |$))+$`);

const FRIENDS = '(?:friends?|friendship|buddy|buddies|pals?|team|teammates?|partners?|duo)';
const AWAY = [
  /\b(?:go|get|stay|keep) (?:the \w+ |far )?(?:away|lost)\b(?! from (?!me\b))/,
  /\bleave (?:me|us) (?:alone|be|in peace)\b/,
  whole('leave|leave me|leave us|shoo|unfriend(?: me)?|begone|scram'),
  /\b(?:stop|quit|dont|never|no more) (?:\w+ )?(?:follow\w*|chas\w*|trail\w*|tail\w*|walk\w* with|com\w* with)\b(?! (?:him|her|them|it|the|that|this)\b)/,
  new RegExp(`\\b(?:we|you|ur|im|i am|lets) (?:\\w+ ){0,2}(?:not|no longer|arent|never|dont|no) (?:\\w+ ){0,3}${FRIENDS}\\b`),
  new RegExp(`\\b${FRIENDS} (?:\\w+ )?(?:over|done|finished|ended|cancelled|canceled)\\b|\\bno more ${FRIENDS}\\b|\\bunfriend\\b`),
  new RegExp(`\\bi (?:dont|no longer) (?:want|need) (?:you|(?:ur|any|a|another) (?:help|company|${FRIENDS})|${FRIENDS})${TAIL}$`),
  new RegExp(`\\bdone with you${TAIL}$`),
  new RegExp(`\\byou (?:can|may|should|are free to|have to|must) (?:go|leave)${TAIL}$`),
];
const REALLY = '(?: (?:now|soon|today|for (?:now|today|good|dinner|lunch|food)|to (?:sleep|bed|eat|work|school|class|study|dinner|lunch)|offline|afk|home|sleep|sleeping|eat|eating|dinner|lunch|school|work|bed))*';
const BYE = [
  new RegExp(`(?:^(?!go\\b|leave|quit|head|out|log out)|\\b(?:i|im|ill|am|will|gotta|to|must|should|imma|and) )(?:go|going|leave|leaving|off|out|head out|heading out|quit|quitting|log off|logging off|log out)${REALLY}${TAIL}$`),
  new RegExp(`^${OPEN}(?:bye|goodbye|good ?night|gn|gtg|farewell|see you|see ya|later|peace out|take care)\\b(?! (?:in|at|by|near|on|there|to|over|around the|(?:the |a )?(?:boss|noobs?|losers?|bots?|squares?|him|them|easy)\\b))`),
];
const PLACE = '(?:to|for|into|towards?|up|down|left|right|back|over|in|inside|through|after|at|there|that way|this way|ahead|with|around|first|top|middle|center|boss|farm\\w*|kill|heal|fight|hunt|get|hide)';
const GOING = [
  new RegExp(`\\b(?:i|im|ill|we|lets|gotta|imma|must)\\b(?: \\w+){0,3} (?:go|going|head|heading|run|running|move|moving|walk|walking|drive|driving|off|back)\\b(?: \\w+)?? ${PLACE}\\b`),
  /\b(?:gotta|gtg|must) (?:go )?(?:to|for|farm|kill|heal|get)\b/,
  /\bsee you (?:in|at|by|near|on|there|over)\b/, /\bmeet (?:me|you)\b/,
];
const GOTO = new RegExp(`\\b(?:go|walk|drive|run|move|head|get|come|keep|back) (?:\\w+ )??(?:${PLACE.slice(3, -1)}|going|walking|moving|driving|back)\\b`);
const NOWHERE = /\b(?:home|else|elsewhere|out of here|out)\b/;

const THERE = '(?:him|her|them|it|the \\w+|that \\w+|this \\w+|a \\w+)';
const WARN = whole(`(?:you )?(?:run|flee|hide|run away|escape|dodge|retreat)(?: from ${THERE})?|(?:watch|look) out|(?:be |stay )?(?:careful|alert|safe)|(?:it is |that is |very |so )?(?:dangerous|danger|a trap|trap)|(?:a |big |the )?(?:boss|enemy|enemies|dreadnought|dread)|incoming|in coming|(?:look )?behind (?:you|us|ur back)|on (?:ur|the|my|our) (?:left|right|back|tail|six)|watch (?:ur|our) (?:back|left|right|six)|(?:there is|here is|i see) (?:a|an|the|another|some) (?:big |huge |strong )?(?:boss|enemy|guy|tank|dreadnought|dread|one)|(?:stay|get|keep) away from ${THERE}|get out(?: of there)?|(?:him|it) is (?:strong|dangerous|big|huge|behind you|right behind you)`);
const WON = '(?:too |so |very |that was |was |that is )?easy(?: (?:kill|clap|win|xp|one|peasy|points|food|game))?|(?:get )?rekt|owned|what an? (?:\\w+ )?(?:noob|loser|bot|clown|joke)(?: that guy| him)?|such an? (?:noob|loser|bot|clown)|(?:him|that guy|they) (?:is|was|are|were) (?:so |such |just |a |an |really )*(?:noob|bad|trash|weak|easy|loser|clown|slow)|sit(?: down)?|boom|bye (?:the |you )?(?:noobs?|losers?|boss|bots?|him|them|squares?)|next(?: one)?';
const CHEER = whole(WON);
const LONE = whole('noobs?|losers?|clowns?|trash|bad|weak|idiots?|bots?');
const NICE = whole('(?:my|ur|our|its|it is ur|it is my) turn|(?:that is |it is )?mine|(?:im|i am|we are|you are) (?:the )?(?:best|goat|king|pro|pros)|(?:you|we|i) (?:made|did|got) (?:it|him|that)|(?:you|we) are back|well done|good (?:job|work|shot)');
const HALT = [
  /\b(?:stop|dont|quit|no more|never) (?:\w+ )?(?:shoot\w*|kill\w*|attack\w*|fight\w*|hurt\w*|hit\w*|chas\w*|hunt\w*|ram\w*|target\w*|touch\w*|follow\w*) (?!me\b|us\b|you\b|my (?!friend|buddy|mate|pal|teammate)|at me\b|and\b|or\b|pls\b|please\b|now\b|bro\b|in\b|here\b|friend$|friends$|each\b)\w+/,
  /\bleave (?:him|her|them|it|the \w+|that \w+|my \w+|(?!me\b|us\b)\w+) (?:alone|be)\b/,
  /\blet (?:him|her|them|it) (?:live|go|be)\b/,
  /^(?:\w+ )?(?:him|she|he) is (?:my|a|our|with) (?:\w+ )?(?:friend|buddy|mate|pal|team|teammate|us|me)\b/,
];
const SOOTHE = whole('np|no ?problem|(?:it is |that is |all is |everything is |you are |ur |im )?(?:ok|okay|fine|alright|all ?good|good|nothing|cool|forgiven)|(?:dont|no|never) worr(?:y|ies)(?: about it)?|(?:it |that )?happens|(?:i )?(?:forgive|forgave)(?: you)?|no biggie|never ?mind|nvm|no harm(?: done)?|chill|relax|no hard feelings|i know|accidents happen');
const COMEON = whole('come ?on|hurry(?: up)?|faster|lets go|go go(?: go)*|move it|(?:are )?you coming(?: with me| too| along| or not| or what)?');

const HOLD = whole('(?:stay|hold|stand|keep) (?:back|there|here|still|put)');

const HIS = '(?:my|our) (?:\\w+ )??(?:kills?|foods?|shapes?|squares?|triangles?|pentagons?|hexagons?|polygons?|xp|farm|points|score|boss|crashers?|eggs?|gems?)';
const GRIPE = [
  new RegExp(`\\b(?:steal\\w*|stole|stolen|tak(?:e|es|ing)|took|eat\\w*|ate|snatch\\w*|grab\\w*|shoot\\w*|kill\\w*|touch\\w*|leave|give) (?:(?:all|away|the|of|up|me|back) )*${HIS}\\b`),
  new RegExp(`\\b(?:that|it|this|those|these) (?:\\w+ )?(?:is|was|are|were) ${HIS}\\b`), /\b(?:that|the|this) (?:kills?|squares?|food|shapes?|boss|one) (?:is|was) mine\b/, whole(HIS),
  /\bsteal(?:s|er|ers|ing)\b|\b(?:dont|stop|quit|you|no|nice|good) (?:\w+ )?steal\b|\bthie(?:f|ves)\b|^(?:\w+ )?ks(?:ing|er|ers)?\b/,
  /\bleave (?:me )?(?:some|something|a few|a bit|a little|one)\b(?: \w+){0,3} (?:for (?:me|us)|food|squares?|shapes?|xp)\b|\byou owe me\b/,
];

const any = (L: readonly RegExp[], p: string): boolean => { for (const r of L) if (r.test(p)) return true; return false; };

const ON_HIM = /\b(?:shoot|kill|attack|fight|hit|hurt|chas|hunt)\w* (?:him|her|them|it|that|this|the)\b/;
export const gripes = (p: string): boolean => SMALL_FIX.R1277PN !== 0 && any(GRIPE, p) && !ON_HIM.test(p) && !any(AWAY, p) && !any(BYE, p);

const THEM = /\b(?:him|her|them|it|that|this|the|my|those|these|others|people|everyone|everybody|somebody|someone)\b/;
export const forOther = (p: string): boolean => any(HALT, p) && THEM.test(p);

export const forFriend = (p: string, called: boolean): boolean => any(HALT, p) && (called || /\b(?:him|her|them|he|she)\b|\bmy (?:\w+ )?(?:friend|buddy|mate|pal|teammate|brother|bro|sister|clan|team)\b/.test(p));

export function saysTo(p: string): number {
  if (gripes(p)) return SAYS.GRIPE;
  if (any(HALT, p)) return SAYS.HALT;
  if (any(AWAY, p)) return SAYS.AWAY;
  if (WARN.test(p)) return SAYS.WARN;
  if (COMEON.test(p)) return SAYS.COMEON;
  if (HOLD.test(p)) return SAYS.HOLD;
  if (any(BYE, p)) return SAYS.BYE;
  if (NICE.test(p)) return SAYS.NICE;
  if (CHEER.test(p)) return SAYS.CHEER;
  if (LONE.test(p)) return SAYS.LONE;
  if (SOOTHE.test(p)) return SAYS.SOOTHE;
  if (any(GOING, p)) return SAYS.GOING;
  if (GOTO.test(p) && !NOWHERE.test(p)) return SAYS.GOTO;
  return PARTING.test(p) && !NOT_HE.test(p) ? SAYS.BYE : SAYS.ELSE;
}
const PARTING = /\b(?:bye+|goodbye|gtg|good ?night|farewell|see you|talk to you later|(?:have|has|got|need|gotta|had) (?:to )?(?:go|leave|stop|quit)(?: (?:now|soon|sorry|bro|eat|sleep|home))*$)(?: |$)/, NOT_HE = /\byou (?:have|got|need|gotta|must|should|can)\b|\b(?:bye|goodbye) (?:to|for|in|at|by|him|them|her|the|noobs?|boss|losers?)\b/;
const DUEL = /\b(?:1 ?v ?1|1 (?:vs|on) 1|one (?:v|vs|on) one|duel|(?:you|u) (?:v|vs|versus|against) (?:me|i)|(?:me|i) (?:v|vs|versus|against) (?:you|u)|(?:fight|battle|face|challenge) (?:me|you)|(?:lets|wanna|want to|come|come on and) (?:fight|battle)|fight with me|challenge (?:you|u))\b/;
export const duels = (text: string): boolean => DUEL.test(text);

const LIVE = /\b(?:you|u) (?:can|may|will|shall|get to) (?:live|go|leave|pass|stay|run)\b|\blet you\b|\b(?:i|we) (?:wont|will not|would never|never|am not gonna|im not gonna)$|^(?!no\b|nah\b)(?:\w+ ){0,2}(?:i|we) (?:wont|never|will not)\b(?! (?:stop|spare|let|forgive|go|leave|give|make|be))/;
export const spares = (p: string): boolean => LIVE.test(p);

const OTHER = /^(?:(?:no|nah|not|you|him|i|im|mean|meant|want|talking|to|the|that|for|was|is|it|bro|ok) )*(?:other|others|another)(?: (?:one|guy|bot|tank|dude|player|person|bro|pls|please))*$|^(?:(?:no|nah|bro) )*not you(?: (?:bro|lol|sorry|noob))*$/;
export const otherOne = (p: string): boolean => OTHER.test(p);

const TOGETHER = /\b(?:together|with me|as a team|team up)\b|\b(?:be|am|im|ill be|are|is|become) (?:ur|your|my|a) (?:\w+ )?(?:friend|buddy|teammate|partner|pal)\b|\bthen we (?:are |can |will )?(?:be )?(?:team|friends|a team)\b/;
export const invites = (p: string): number => TOGETHER.test(p) ? 2 : /\b(?:lets|we (?:can|could|should)|can we|should we|wanna)\b/.test(p) ? 1 : 0;

const ASKS = /\b(?:dont|stop|pls|please|spare|mercy|kill|shoot|attack|hurt|leave|let|no|not|friendly|truce|me|you|friends?|team|beg)\b/;
export const ofHimself = (p: string): number => ASKS.test(p) ? 0
  : /\bi need (?:\w+ ){0,3}(?:levels?|xp|points|score)\b|\bi (?:lost|had|got|have) my\b/.test(p) ? 2 : /\b(?:im|i am|i) (?:\w+ ){0,2}(?:new|level|lvl|few|beginner|started|respawned|spawned|joined|small|low)\b/.test(p) ? 1 : 0;
export const ofOthers = (p: string): boolean => tells(p) || /^(?:\w+ ){0,2}(?:\w+s|people|him|they|everyone|everybody|nobody) (?:dont|never|cant|wont|do not) (?:\w+ )?(?:shoot|kill|fight|attack|hurt|hit)(?: (?!me\b|us\b|my\b|please\b|pls\b)\w+)*$/.test(p) && !/\b(?:i|we|you|lets)\b/.test(p);
export const isAlone = (p: string): boolean => /^(?:\w+ )?(?:nobody|no one|everyone|everybody|someone|somebody|all of them|him)\b.*\b(?:me|my)\b/.test(p) && !/\b(?:you|will|pls|please|help|can|save|dont|stop)\b/.test(p);

export const whyNot = (p: string): boolean => /^(?:\w+ )?why not\b/.test(p);
export function teamFirst(line: string): boolean {
  const t = line.search(/\b(?:team|friends?|pals?|buddy|duo|join|come|along|company|backup|party)\b/), p = line.search(/\b(?:peace|truce|no fight|no shooting|calm|mercy|stop|leave|gone|break|quiet|chill|white flag|war off|guns down|guns off|go away|back off|no war|deal|halt)\b/);
  return t >= 0 && p >= 0 && t < p;
}
export const isOrder = (p: string): boolean => /\b(?:sec|second|first|1st|2nd|last|latter)\b|#/.test(p);
export const both = (p: string): boolean => /\bboth\b/.test(p);
export const few = (p: string): boolean => p.split(' ').length <= 4;
export const bareWhy = (p: string): boolean => /^(?:(?:but|bro|ok|and|lol|no|wait|hey|man) )*(?:why|how come|how so)(?: (?:though|tho|bro|man|lol|not|is that|is it|pls|please|dude|that one|this one|that|this|so|exactly|is it your favorite|(?:do|did|would) (?:you|u) (?:like|think|say|want|love|hate|prefer|pick|choose)(?: (?:that one|this one|that|it|so|this|them|him|her|those))?))*$/.test(p);
