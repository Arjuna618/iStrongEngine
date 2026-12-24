import type { EnemyTank } from '../../types';
import { plainName } from '../../utils/plainName';
import { hfHash } from '../humanFeel';
import { ASK, BC_PLAYER, WHY, type BcFacts, type BcHost, type BcHow, type BotChat } from './botChat';
import { SMALL_FIX } from '../smallFixSwitch';
import { QUESTIONS, beginChat, beginGuard, companyStep, endGuard, free, hears, leave, newCompany, stayOf, unasked, wordTo, type Company, type Speaker } from './company';
import { MT, SAYS, bareWhy, both, duels, few, forFriend, forOther, gripes, invites, isAlone, isOrder, ofHimself, ofOthers, otherOne, saysTo, spares, teamFirst, whyNot } from './meant';
import { AS_WISH, DC, asksOfThing, decide, type Said } from './mind/decide';
import { GUESS, endOf, guessOf, hisRiddle, type End } from './mind/ends';
import { FELL, fellCase, fellOf, ofItself, putsRight, realOrGame, type BsFallen, type Fell } from './mind/fell';
import { HIM, andThat, bareText, ghostOf, greetsWhom, hisThing, meansToo, ofMyName, resolve, twoSkills, whoseName, type BsAsk, type BsHost, type BsTank } from './mind/facts';
import { ON_HIM, POINTS, asksHim, asksWho, itOf, moreOfHim, ofFolk, onAbout, whole, type It } from './mind/it';
import { WISHES, askMind, askName, byHeart, codeFor, isBob, isRight, isWord, judged, known, mended, mindComing, mindReady, sceneAt, topicOf, type Here } from './mind/mind';
import { askMini, miniStart, miniWork, type MiniJob } from './mind/mini';
import { goalsAt, goesNext, placesOf, type Goes } from './mind/next';
import { asksOfAll, quizOf, sayIn } from './mind/knows';
import { whichOf } from './mind/said';
import { ABOUT_THAT, AFTER, NEXT, SEES, SHORT, SHORT_SHARE, TO_FOE as AT_FOE, YOU_TOO, answerOf, askedBack, goesOn, isNextOnly, isOpen, sameOf } from './mind/ways';
import { MOOD, ODDS, insultMood, lean, peaceOdds, teamOdds } from './odds';
import { POSTS, answerOfPost, calledPost, lineOfPost, namesPost, placeOfPost } from './posts';
import { FIRST_NAMES, kindOf } from './mind/lexicon';
import { inWords } from './read/clean';
import { farName, isCalled, nameOf, unnamed } from './read/names';
import { isRude, readLine } from './read/reader';
import type { Reading, Wish } from './read/types';
import { BC, BCS, DO } from './rules';
import { sayName } from './sayName';
import { caseBits, topicAt } from './topics';
export { DO };

export const TIE = { FREE: 0, MATE: 1, FOE: 2, GROUP: 3, SOLO: 4 } as const;

export interface BtBody {
  e: EnemyTank;
  d: number;
  near: boolean;
  tie: number;
  foe: boolean;
  pal: boolean;
  calm: boolean;
  hitAt: number;
  hurtAt: number;
  kin?: boolean;
  hp?: number;
  vs?: string; prey?: string;
  role?: string;
}
export interface BtOdds {
  trust: number; helps: number; aggression: number; courage: number;
  his: number; its: number;
  rel: number; hisHp: number;
  wag: number;
  dread: boolean; bold: boolean;
  big: boolean;
  spin: boolean;
  busy: number;
  job: number;
  waits: boolean;
  safe: boolean;
  off: boolean;
  grudge: boolean;
  stay: boolean;
  fight: boolean;
}
const newOdds = (): BtOdds => ({ trust: 0.5, helps: 0.5, aggression: 0.5, courage: 0.5, his: 1, its: 1, rel: 1, hisHp: 1, wag: 0, dread: false, bold: false, big: false, spin: false, busy: 0, job: 0, waits: false, safe: false, off: false, grudge: false, stay: false, fight: false });

export interface BtHost extends BcHost, BsHost {
  _btHear(out: BtBody[]): void;
  _btOdds(e: EnemyTank, out: BtOdds): void;
  _btDo(e: EnemyTank, what: number, until: number, target?: EnemyTank | null): void;
  _btFriends(): number;
  _btStill(now: number): number;
  _btWants(): boolean;
  _btNote(r: Reading, e: EnemyTank | null): boolean;
  _bcPost?(): BtBody | null;
}

interface BtMemo {
  peace: number; peaceAt: number;
  team: number; teamAt: number;
  lost: number; lostAt: number; quiet: number;
  who: number;
  ask: '' | 'peace' | 'team' | 'mercy' | 'either' | 'leave' | 'pal'; askAt: number; askUntil: number;
  wanna: boolean;
  swap: boolean;
  helloAt: number;
  rude: number; rudeAt: number;
  ti: number; have: number; facts: BcFacts | null; saidAt: number; up: string[]; words: string; plain: string;
  told: string[]; toldAt: number[]; goes: number;
  line: string; lineAt: number; lineN: number;
  q: number; qAt: number; qUntil: number;
  his: number; back: number;
  fun: number; wait: number; waitAt: number; short: boolean;
  it: It | null; itAt: number; he: string; heAt: number; said: string; own: number;
  did: Wish | '';
  two: BtTwo | null;
  no: number; noAt: number;
  grave: string; graveAt: number;
  gave: number; gaveAt: number; hum: boolean;
  sentAt: number; left: string;
  stopAt: number;
}
interface BtTwo { a: number; b: number; line: string; it: It | null; he: string; from: number; until: number }
const newMemo = (): BtMemo => ({
  peace: 0, peaceAt: -1e9, team: 0, teamAt: -1e9, lost: 0, lostAt: -1e9, quiet: 0, who: 0, ask: '', askAt: -1e9, askUntil: 0, wanna: false, swap: false, helloAt: -1e9,
  rude: 0, rudeAt: -1e9, ti: -1, have: 0, facts: null, saidAt: -1e9, up: [], words: '', plain: '', told: [], toldAt: [], goes: 0, line: '', lineAt: -1e9, lineN: 0,
  q: -1, qAt: -1e9, qUntil: 0, his: -1, back: -1, fun: -1, wait: 0, waitAt: -1e9, short: false,
  it: null, itAt: -1e9, he: '', heAt: -1e9, said: '', own: 0, did: '', two: null, no: -1, noAt: -1e9, grave: '', graveAt: -1e9, gave: 0, gaveAt: -1e9, hum: false, sentAt: -1e9, left: '', stopAt: -1e9,
});
interface BtLine { text: string; full: string; at: number; from: number; job: MiniJob | null; post?: boolean }
interface BtFull { r: Reading; ti: number; text: string; sure?: boolean }

interface BtEnd extends End { id: string; from: number; until: number; n: number }

interface BtWho { id: string; wish: Wish; follow: boolean; please: boolean; until: number; times: number }

interface BtAns { ti: number; have: number; facts: BcFacts | null; yes: boolean; ask: BtMemo['ask'] }

const T = {
  peaceYes: topicAt('peace.yes'), peaceNo: topicAt('peace.no'), teamYes: topicAt('team.yes'),
  weak: topicAt('no.weak'), meh: topicAt('no.meh'), busy: topicAt('no.busy'), trust: topicAt('no.trust'), dread: topicAt('no.dread'), full: topicAt('no.full'), spin: topicAt('no.spin'), again: topicAt('no.again'),
  who: topicAt('who'), whoNone: topicAt('who.none'), what: topicAt('what'), whatHelp: topicAt('what.help'), whatStop: topicAt('what.stop'),
  mad: topicAt('mad'), scared: topicAt('scared'), whatever: topicAt('whatever'), alreadyTeam: topicAt('already.team'), alreadyPeace: topicAt('already.peace'),
  hello: topicAt('hello'), called: topicAt('called'), cya: topicAt('cya'), welcome: topicAt('welcome'), laugh: topicAt('laugh'), gg: topicAt('gg'), luckBack: topicAt('luck.back'),
  howareyou: topicAt('howareyou'), doing: topicAt('doing'), why: topicAt('why'), areyoubot: topicAt('areyoubot'), dunno: topicAt('dunno'), itsok: topicAt('itsok'), spam: topicAt('spam'),
  sameTeam: topicAt('same.team'), otherTeam: topicAt('other.team'), noFight: topicAt('nofightzone'), group: topicAt('has.group'),
  askPeace: topicAt('ask.peace'), askTeam: topicAt('ask.team'), mercy: topicAt('mercy'), keepup: topicAt('keepup'), onesec: topicAt('onesec'),
  byeLeave: topicAt('bye.leave'), byeSent: topicAt('bye.sent'), sorry: topicAt('sorry'), ok: topicAt('ok'), stay: topicAt('stay'),
  askLeave: topicAt('ask.leave'), warned: topicAt('warned'), stayNear: topicAt('stay.near'), nod: topicAt('nod'), onlyOne: topicAt('only.one'),
} as const;
const bits = (ti: number, w: string): number => (topicOf(ti)?.cases?.includes(w) === true ? caseBits(topicOf(ti)!, [w]) : 0);
const S = {
  waitYes: sceneAt('wait.yes'), waitNo: sceneAt('wait.no'), start: sceneAt('hang.start'), end: sceneAt('hang.end'),
  afkPal: sceneAt('afk.pal'), afkMate: sceneAt('afk.mate'), afkCalm: sceneAt('afk.calm'), afkNo: sceneAt('afk.no'), afkFoe: sceneAt('afk.foe'),
  skillx: sceneAt('how.skillx'), back: sceneAt('hi.back'), letsGo: sceneAt('us.letsgo'), cool: sceneAt('re.cool'), howMe: sceneAt('hi.howme'), choice: sceneAt('re.choice'), whereHim: sceneAt('now.wherehim'), leaveHim: sceneAt('war.leavehim'), hiTeam: sceneAt('tm.hiteam'), canKill: sceneAt('us.cankill'), target: sceneAt('war.target'), knock2: sceneAt('fun.knock2'), knock3: sceneAt('fun.knock3'), guessed: sceneAt('fun.guessed'),
  noHelp: sceneAt('ans.nohelp'), noCome: sceneAt('ans.nocome'), noFollow: sceneAt('ans.nofollow'), gone: sceneAt('ans.gone'), stays: sceneAt('ans.stays'), makeWay: sceneAt('ans.makeway'), noMove: sceneAt('ans.nomove'),
  quits: sceneAt('he.quit'), stopWhat: sceneAt('ans.stopwhat'), mateKill: sceneAt('ans.matekill'), ball: sceneAt('tm.ball'), killWho: sceneAt('ans.killwho'), heardOf: sceneAt('me.heardof'), haveYou: sceneAt('me.haveyou'), quiz: sceneAt('bot.quiz'), hisName: sceneAt('he.name'), sayIn: sceneAt('bot.translate'), notMe: sceneAt('ans.notmyname'), killHim: sceneAt('ans.killhim'), halfQ: sceneAt('ans.halfq'), saidNothing: sceneAt('ans.saidnothing'), hiAgain: sceneAt('ans.hiagain'), either: sceneAt('ans.either'), wanna: sceneAt('ans.wannateam'), wannaYes: sceneAt('ans.wannayes'), wannaNo: sceneAt('ans.wannano'), toldYou: sceneAt('ans.toldyou'), solved: sceneAt('fun.solved'), hisJoke: sceneAt('fun.hisjoke'), hisPunch: sceneAt('fun.hispunch'), duel: sceneAt('ans.duel'), waitsNo: sceneAt('wait.no'), backup: sceneAt('tm.backup'), teamBoss: sceneAt('tm.teamboss'), push: sceneAt('tm.push'), whereLeader: sceneAt('now.whereleader'), calm: sceneAt('ans.calm'), knowHim: sceneAt('us.knowhim'), hisRule: sceneAt('he.rule'), really: sceneAt('re.really'), order: sceneAt('us.order'), ofUs: sceneAt('ans.ofus'), cease: sceneAt('ans.cease'), another: sceneAt('fun.another'),
  palAsk: sceneAt('ans.palask'), trouble: sceneAt('safe.trouble'),
} as const;
const TOO = /^(?:(?:and|or|but|so|hey|ok|what about|how about|same for) )*(?:(?:you|u)(?: (?:too|also|as well))?|and|or|what about|how about|same for)$/;
const ASKED = /^(?:(?:hey|hi|yo|ok|so|and|but|guys|pls|please|anyone|somebody|who) )*(?:are|r|is|am|do|does|did|can|could|will|would|should|may|wanna|want|have|has|had|what|whats|who|whos|whose|where|wheres|when|why|how|hows|which|any|ever|got|you|u|lets|tell|say|give)\b/;
const STAYS_ON = new Set(['nod', 'laugh', 'what', 'what.help', 'dunno', 'ans.either', 'ans.toldyou', 'he.theirname', 'ok', 'wait.yes']);
const TOLD = /^(?:how|now|top|fav|fun|safe)\.|^bot\.(?:how|who|rules|chat)/;
const POINTS_BACK = /\b(?:it|its|that|thats|this|these|those|they|them|their|there|then|one|ones|he|hes|she|him|his|her|too|also|else|other|others|more)\b/;
const MORE_OF = /^(?:(?:ok|and|lol|pls|please|one|some|any|a bit|bro|now) )*(?:more|another|again|next)(?: (?:one|pls|please|bro|lol|then))*$/;
const remark = (id: string): boolean => id.startsWith('re.') && !ABOUT_THAT.has(id);
const placeOf = (id: string): number => { const k = sceneAt(id); return k >= 0 ? k : topicAt(id); };
const ASKS = /^(?:(?:and|but|so|ok|okay|hey|bro|wait|well|oh|lol|hm+|yo) )*(?:who|whos|what|whats|when|where|wheres|why|how|hows|which|whose|can|could|do|does|did|is|are|am|will|would|should|have|has|u|you|ur|your|lets|pls|please|stop|come|go|help|give|tell|show|say|wait|follow|kill|attack|shoot|leave|move|look)\b/;
const A_TEAM = /\b(?:teams?|teaming|friends?|friendly|peace|truce|mercy|spare|allys?|ally|allies|alliance|buddy|buddies|duo|partners?|pals?|(?:dont|do not|stop|no|not) (?:\w+ )?(?:shoot|shooting|kill|killing|attack|attacking|hit|hitting|hurt|hurting|fight|fighting|ram|ramming))\b/;
const FIRST_HALF = /^(?:(?:ok|so|well|hm+|um+|lol|and|listen|now|hey|bro) )*(?:what|whats|why|how|who|whos|where|when|which|knock|did you hear|do you know|have you heard|a |an |two |2 |# |there (?:was|is)|once)/;
const ONCE: ReadonlySet<string> = new Set(['fun.joke', 'fun.another', 'fun.riddle', 'fun.story', 'fun.fact', 'fun.solved']);
const SMALL_WORD = new Set<Wish>(['yes', 'no', 'laugh', 'again', 'hello', 'bye', 'thanks', 'sorry', 'praise', 'areyoubot', 'name', 'all', 'you']);
const HALF = /^(?:(?:but|and|so|ok|well|hm|hey|bro) )*(?:why|why (?:not|tho|though|that|is that)|how come|who|where|when|how|which|which one|whose|and you|and u|wbu|hbu|you|u|(?:what|how) about (?:you|u|yours|yourself|urself)|and yours?|then what|and then|and)(?: (?:bro|man|tho|then|lol|now|exactly|pls|please))*$/, HALF_YOU = /\b(?:you|u|wbu|hbu|yours?|yourself|urself)\b/;
const ANYONE = /\b(?:lets|let us|we|together|(?:some|any|every) ?(?:one|body)|people|players|tanks|bots|all)\b/, A_BOSS = /\bboss(?:es)?\b/, A_LEADER = /\b(?:leader|top player|number (?:one|1)|first place|king)\b/;
const CALM = /^(?=.*\b(?:calm|relax|chill|easy|breathe|settle|cool (?:down|it))\b)(?!.*\b(?:peace|truce|friends?|team|shoot|shooting|kill|killing|attack|attacking|fight|fighting|hurt|hurting)\b)/;
const LETS = /^(?:(?:ok|okay|so|come on|now|hey|yo|bro|well|alright) )*(?:lets|let us|we should|we could|shall we|should we)\b(?! (?:be|become|team|ally|join|form|make (?:a )?(?:team|peace)|work|play|stick|group|squad|duo)\b)/;
const JOIN = new Set<Wish>(['yes', 'team', 'peace', 'come', 'help', 'keepup']), ALONE = new Set<Wish>(['no', 'leave', 'stop']);
const NEVER = /^(?:(?:ew+|ugh|lol|haha|hm+|um+|uh+|bro|sorry|thanks but|thx but) )*(?:no|nah|nope|na)\b(?! (?:problems?|prob|worries|doubt)\b)|^with (?:a |such )?(?:noob|you never|u never)|\b(?:never|no way|not with (?:you|u|noobs?)|dont (?:want|need|team))\b|\bteam(?:ing|s|ers?)? (?:is|are|r) (?:so )?(?:lame|for noobs?|bad|trash|cringe|weak|boring|dumb|stupid|cheating)/;
const JOINS = new Set(['us.onlyif', 're.cool', 're.ok', 're.yes', 're.agree', 'tm.push', 'tm.gonow', 'tm.together', 'us.letsgo', 'us.duo', 'us.onemore', 'hi.welcome']), TRUST = new Set(['us.trustyou', 'us.trustme', 'us.promise']);
const KILLED = /\b(?:kill\w*|destroy\w*|murder\w*|died?|dead|death)\b/;
const NOT_NOW = /^(?:(?:no|nah|sorry|hm+|ok|well|bro|thx) )*(?:maybe (?:later|another time|next time|soon|not)|(?:im|i am) (?:good|fine|ok|busy|alright|not sure)|later|another time|next time|not (?:now|today|yet|really|right now))(?: (?:bro|thx|thanks|sorry|lol|now|right now|here|alone|like this))*$/;
const AFTER_ALL = /^(?:(?:ok|okay|well|fine|hm+|so|and|but|wait|no|bro|hey|pls|please|alright|actually) )*(?:(?:do|would|did) (?:you|u) (?:still )?want(?: to| it| that)?|(?:i|ive|i have) changed my mind|i lied|i was (?:just |only )?(?:kidding|joking|lying)|just kidding|jk|is (?:the|your|ur|that) (?:offer|deal) still (?:open|on|there|good)|(?:you|u) asked (?:me )?(?:first|for it)|im in|i am in|i want (?:to|it|that)(?: now| after all)?|last chance|now yes|yes now|now|how about now|deal then|lets do it|come on|cmon|come then|lets go)(?: (?:now|then|bro|pls|please|lol|after all|again))*$/;
const TURNS_DOWN = new Set(['re.shush', 'he.busy']);
const TAKES_IT = /^(?:(?:ok|yea|yeah|yes|yep|sure|lol|haha|well|oh|omg|bro|hm|alright|fine) )*(?:(?:im|i am) (?:so )?(?:down|in|up for (?:it|that)|all for it)|down|count me in|hell yea\w*|(?:i|id|i would|i d) (?:love|like) (?:to|that|it)|(?:come on|cmon) then|sounds? (?:good|great|fun|nice|like (?:a plan|fun))|lets (?:go+|do (?:it|this|that))|say less|bet|deal|yay+|woo+(?:hoo+)?|hurra+y|works for me|i guess(?: so)?|if (?:you|u) (?:want|like|insist)|with pleasure|finally|about time|i thought (?:you|u)(?:d| would)? never ask|took (?:you|u) long enough)(?: (?:then|bro|man|dude|buddy|lol|haha|pls|please|yes|now|too|together))*$/;
const PASSES = /^(?:(?:ok|no|nah|nope|sorry|thx|thanks|lol|haha|well|hm+|bro) )*(?:(?:hard |ill |i will )?pass|(?:id |i would )?rather not|(?:im|i am) not (?:down|in|into (?:it|that|teams?)|interested|up for (?:it|that))|(?:i|im|i am|id|ill)(?: (?!dont|not|hate|scared|tired|sick|never|wont|cant)\w+){0,3} (?:solo|alone|by myself|on my own)|solo(?: (?:only|player|for life|is better))?|not (?:my thing|for me|into teams?))(?: (?:bro|man|dude|buddy|lol|haha|sorry|thx|thanks|here|today|now|this time))*$/;
const ANEW = new Set(['us.changedmind', 'us.youasked', 'us.askagain']);
const HIM_THEN = /\b(?:him|it|that|this) [^ ]+$/;
const CEASE = /\b(?:stop|dont|do not|quit|no|hold|cease)\b(?: \w+){0,2} (?:shoot\w*|fire|firing|attack\w*|fight\w*|kill\w*)\b(?!.*\b(?:me|us|my|you)\b)/;
const WHY_NO = /^(?:(?:but|and|so|ok|bro|hey|lol|wait|no) )*(?:why (?:not|no|dont you|wont you|cant you|wouldnt you|are you not|arent you)(?: (?:want(?: to| it| that)?|like (?:it|that)|do (?:it|that)|just|come|stop|agree))*|whats? (?:stops|stopping|is stopping|holds|keeps) you)(?: (?:bro|tho|though|man|pls|please|then|lol))*$/;
const HIS_RULE = /^(?:(?:and|ok|so|also|then|now|but) )*(?:my )?(?:(?:the )?(?:first|second|third|next|last|other) rule|rule (?:number |no )?(?:\d+|one|two|three|four|five|six))\b/;
const DOUBTS = /^(?:(?:oh|ah|hm+|wait|bro|lol|omg|wow) )*(?:yeah|yea|yes|ye|yep|true|right|yeah right|oh yeah|is it|it is|is that so|that so|are you|you do|you did|you are|you have|u do|u did|u are|you can|u can)\s*\?+$/i;
const GRAVE = /^safe\.(?:trouble|hurt|danger)/;
const THAT_ONE = /\b(?:him|her|them|(?:that|this|the other) (?:guy|one|tank|player|dude|noob|bot|idiot|bully)|(?:those|these) (?:guys|two|tanks|players|dudes))\b/;
const FELL_FIRST = new Set(['', 'huh', 'only', 'pal', 'fell', 'hurt', 'die', 'allydie', 'allies', '-', '-again']);
const LOSS: Fell = { what: FELL.TELL, by: 'friend', told: true, all: false, best: false, mate: false, real: -1, soft: false, today: false, did: false, done: false, order: false, points: false, how: false, still: false, rest: '' };
const CALM_WISH = new Set<Wish>(['hello', 'bye', 'thanks', 'sorry', 'yes', 'no', 'again']);
const TO_FRIEND = new Set(['us.order', 'ans.cease', 'us.letsgo', 'us.whynotcome', 'us.toofar', 'us.distance', 'us.splitup', 'us.goheal']);
const TO_ENEMY = new Set(['tm.fairwin', 'tm.tease', 'tm.giveup', 'tm.mybase', 'tm.count3', 'tm.deal', 'tm.buy']);
const SMALL_WORDS = new Set('a an the of or is am are do does did i im you we it its that this to in on at for with about what who how which where when why if my your his her me and not'.split(' '));
const LEADS = /^[^\p{L}\p{N}]*(?:(?:ok|okay|hey|yo|now|so|and|hi|guys|alright|well|pls|please|team|listen)[^\p{L}\p{N}]+)*$/iu;
const ORDER = /^(?:pls |please |lets |wanna |want |can we |hi|hey|hello)*(?:come|follow|help|stop|wait|go|stay|team|peace|truce|attack|join|friends?|be my|be friends|be a team|make peace|play together|leave|hi|hey|hello|sorry|thanks|thx|thank|bye)\b/;
const TO_YOU = /\b(?:you|u|ur|your|youre|yours|yourself)\b/, ABOUT_IT = /^(?:is|isnt|was|wasnt|has|had|will|would|can|cant|could|did|does|doesnt|just|and|or|vs|with|\w+ed|\w+s) (?!you\b|u\b|ur\b|your\b|we\b|i\b)/;
const ruled = (r: Reading): string => (r.sure === 0 ? 'none' : r.wish + r.sure);
const NOT = /^(?:(?:so|but|and|bro|hey|wait|why) )*(?:are not|arent|is not|isnt|dont|do not|does not|doesnt|cant|can not|wont|will not|did not|didnt|have not|havent|was not|wasnt|should not|shouldnt|would not|wouldnt|could not|couldnt) (?:you|u|we|i|him|it|that|this|there)\b/;
const BEGS = new Set(['run.tank', 'run.boss', 'run.dread', 'trap', 'trap.long', 'nofight'].map(topicAt));
const NOES = new Set<number>([S.noHelp, S.noCome, S.noFollow, S.stays, S.noMove, S.waitsNo]);
const REFUSED = new Set<number>([T.peaceNo, T.weak, T.meh, T.busy, T.trust, T.dread, T.full, T.spin, T.again, T.otherTeam, T.group, T.onlyOne]);
const YESES = new Set<number>([T.peaceYes, T.teamYes, T.ok, T.mercy, T.keepup, T.onesec, T.alreadyTeam, T.alreadyPeace, S.waitYes, S.wannaYes, S.gone, S.makeWay]);
const WAITS_WORD = new Set<number>([T.what, T.whatHelp, T.whatStop, T.who, T.whoNone, T.spam, T.nod, T.askPeace, T.askTeam, T.askLeave, T.called]);
const OWN = new Set<Wish>(['hello', 'bye', 'howareyou', 'doing', 'areyoubot', 'again', 'laugh', 'sorry']);
const WELL = /^(?:(?:im|i am|all|pretty|very|its|yeah|yes) )*(?:good|fine|ok|okay|great|well|not bad|bad|alright|nice|tired|same)\b/;
const BARE = /^(?:(?:oh|ok|very|so|thats|that is|its|pretty|really|yeah|wow|haha|lol) )*(?:good|nice|cool|great|awesome|amazing|neat|sweet|not bad)(?: man| bro| dude| one| to hear| to know)*$/;
const IDLE = /^(?:hello|howareyou|cya|welcome|itsok|gg)$|^(?:hi|me|fav|fun|bot|he|top|re)\.|^us\.(?:likeyou|likeme|hateyou|goodjob|takecare|teach|tip|isawthat|iamhere|changetank|hepromises|staring)$|^war\.(?:yougood|youbrave|heisnice)$/;
const HERE = /^(?:(?:ok|hi|hey|im|i am|and|so) )*(?:back|here|here again|returned)(?: now| again| guys| everyone| all| to the game)*$/;
const WISH = new Set<Wish>(['peace', 'team', 'provoke', 'leave', 'keepup', 'help', 'attack', 'come', 'wait', 'stop', 'move']);
const TO_PAL = new Set<Wish>(['help', 'attack', 'come', 'wait', 'move', 'leave', 'stop']);
const TO_FOE = new Set<Wish>(['peace', 'leave', 'stop', 'wait', 'move', 'provoke']);
const FOE_FIRST = new Set<Wish>(['leave', 'stop']);
const OF_PALS = /\b(follow\w*|friends?|friendship|teams?|teaming)\b/;
const NOT_PAL = new Set<Wish>(['team', 'peace', 'keepup']);
const OF_NAMED = new Set<Wish>(['team', 'peace', 'keepup', 'provoke']);
const NOT_HIM = /(?:^| )(?:kill|shoot|attack|hit|hunt|chase|fight|ram|destroy|eat|get|take|catch|target|for|trust|forget|ignore|leave|without|against|versus|vs|than|from|not|of|follow) (?:the )?$/;
const ABOUT_ME = new Set<Wish>(['praise', 'areyoubot', 'doing', 'howareyou', 'why']);
const NEAR_ONLY = new Set<Wish>(['none', 'question', 'laugh']);
const OF_HIM = new Set<Wish>(['none', 'question', 'attack', 'help', 'why', 'doing', 'howareyou', 'areyoubot', 'praise']);
const STANDS = new Set<Wish>(['hello', 'howareyou', 'doing', 'areyoubot', 'question', 'none', 'praise', 'peace', 'team', 'help', 'wait']);
const stands = (s: Said): boolean => (s.ti < 0 ? STANDS.has(s.r.wish) : !AFTER.has(topicOf(s.ti)!.id) && !/^(?:war|us|re)\./.test(topicOf(s.ti)!.id));
const HIT_ALL = /\b(?:kill|killing|attack|attacking|get|hunt|hunting|fight|fighting|shoot|shooting|find|eat|beat|destroy|hit|farm|ram|chase)(?: (?:the|some|down))? (?:someone|somebody|anyone|anybody|everyone|everybody|all|others|one)\b/;
const MAKER = 'arjuna';
const HIS_NAME = /^(?:(?:and|ok|nice|cool|hi|hey|hello|yo|well|oh) )*(im|i am|call me|its me|its|mine is|mines|me|)\b ?([a-z]{3,12})$/, SAYS_ME = /^(?:im|i am|call me|its me)$/;
const HI_TEAM = /^(?:hi|hey|hello|yo|sup|heya|hiya|what is up|good (?:morning|evening)|morning|greetings)(?: my)? (?:team|teammates?|mates?|squad|guys|everyone|everybody|all|crew|boys|gang|friends)(?: (?:lol|bro|again|haha|how are you|what is up|hi|hello))*$/;
const LUCK = /\b(gl|glhf|hf|good luck|have fun)\b/;

const WARM = ['hi', 'can we be friends', 'pls dont kill me bro', 'follow me', 'stop shooting me', 'u are so bad lol', 'who are you', 'help me kill bob', 'yes', 'no thanks', 'sorry man',
  'bye', 'wait here', 'come here', 'wanna team up', 'why did you kill me'];
const WARM_NAMES = ['bob'];
const POST_LEVEL = 25;
const MAY_I = /^(?:(?:and|so|but|ok|hey) )*(?:can|could|may|should|must|will|would|do|did|am|what if|if|when|how do|how can) i\b(?!.*\b(?:you|u|us|we)\b)/;
let _warm = 0;
export function warmReader(): void { if (_warm < WARM.length) readLine(WARM[_warm++], { names: WARM_NAMES, waits: '' }); }

export class BotTalk implements Speaker {
  private _memo = new Map<string, BtMemo>();
  private _think: BtLine[] = [];
  private _share: number = BCS.WORK; private _slow = 0;
  private _early: { text: string; at: number }[] = [];
  private _wannaLook = 0; private _wannaAt = 0; private _wannaN = 0; private _wannaId = ''; private _wannaFrom = 0;
  private _thought = 0;
  private _end: BtEnd | null = null;
  private _text = '';
  co: Company = newCompany();
  private _killId = ''; private _killName = ''; private _killAt = -1e9;
  private _who: BtWho | null = null;
  private _whoAt = -1e9;
  private _withId = ''; private _withAt = -1e9;
  private _loss: { id: string; f: Fell; line: string; until: number } | null = null; private _gameAt = -1e9; private _fellAt = -1e9;
  private _lossWas: { id: string; f: Fell; line: string; until: number } | null = null; private _lossTo = '';
  private _callId = ''; private _callAt = -1e9;
  private _lastId = ''; private _lastAt = -1e9; private _lastTi = -1;
  private _askText = ''; private _askBy = ''; private _askAt = -1e9;
  private _tookId = ''; private _tookAt = -1e9; private _tookWish: Wish = 'none'; private _tookFollow = false;
  private _laughAt = -1e9;
  private _his = new Map<string, Record<string, string>>();
  private _far: { id: string; name: string; rest: string } | null = null;
  private _named = false;
  private _fullUntil = 0;
  private _o = newOdds();
  private _o2 = newOdds();
  private _it: It | null = null;
  private _on = false;
  private _line = ''; private _lineTi = -1; private _lineHe = ''; private _lineAt = -1e9; private _lineLook = 0; private _lineOff = 0; private _lineN = 0; private _lineCaught = false; private _lineZ: Float32Array | null = null;
  private _lineOut: string[] = [];
  private _lineFell = false;
  private _away: string[] = [];
  private _posted = { id: '', list: '', at: -1e9, lost: 0, line: '', lineAt: -1e9, lineN: 0 };
  private _postRead = new Map<string, number>();
  wish: Wish = 'none';
  scene = '';
  by: string[] = [];

  constructor(private h: BtHost, private dir: BotChat) {}

  reset(): void {
    this._memo.clear(); this._his.clear(); this._who = null; this._whoAt = -1e9; this._withId = ''; this._withAt = -1e9; this._callId = ''; this._callAt = -1e9; this._lastId = ''; this._lastAt = -1e9;
    this._loss = this._lossWas = null; this._lossTo = ''; this._gameAt = -1e9; this._fellAt = -1e9;
    this._end = null; this._laughAt = -1e9; this._fullUntil = 0; this.wish = 'none'; this.scene = ''; this.by.length = 0;
    this._line = ''; this._lineOut.length = 0; this._lastTi = -1; this._tookId = ''; this._askText = ''; this._think.length = 0; this._slow = 0; this._early.length = 0; this._thought = 0; this._wannaLook = this._wannaAt = this._wannaN = 0; this._wannaId = ''; this.co = newCompany(); this._killId = '';
    this._posted = { id: '', list: '', at: -1e9, lost: 0, line: '', lineAt: -1e9, lineN: 0 };
  }
  drop(id: string): void { this._memo.delete(id); if (this._end?.id === id) this._end = null; leave(this.co, id); if (this._withId === id) this._withId = ''; if (this._callId === id) this._callId = ''; if (this._lastId === id) this._lastId = ''; }

  heard(text: string): void {
    const h = this.h, talk = h._bcLevel() > 0 && !h._bcScene();
    this.wish = 'none'; this.scene = ''; this.by.length = 0; this._line = '';
    if (!talk) this._think.length = this._early.length = 0;
    if (!talk && !h._btWants()) return;
    if (talk && !mindReady()) {
      askMind(); askMini();
      if (mindComing() && this._early.length < BCS.LINES) { this._early.push({ text, at: h._bcNow() }); return; }
    }
    this._hear(text, talk);
  }
  private _hear(text: string, talk: boolean): void {
    const h = this.h, now = h._bcNow(), L: BtBody[] = [];
    h._btHear(L);
    if (talk) { this.dir.heard(now); hears(this.co, now); }
    text = inWords(text) || text;
    const P = talk ? h._bcPost?.() ?? null : null, its = P === null ? null : this._forPost(P, text, L, now);
    if (P !== null && its !== null) { text = its; L.length = 0; L.push(P); }
    const two = its === null && talk && mindReady() && this._think.length === 0 && !h._btWants() ? this._orders(text, L, now) : null;
    if (two !== null) { two.forEach((x, i) => { this._thought = i * BC.YES_STEP; this._reply(x, this._full(x, L, now), L, null, now, true); }); this._thought = 0; return; }
    const f = this._full(text, L, now), line = this._plain(f.text, f.r, L), job = talk && f.ti < 0 && f.sure !== true && mindReady() && this._slow < BCS.SLOW && !byHeart(line) ? miniStart(line, isBob, ruled(f.r)) : null;
    if (job === null && this._think.length === 0) { this._reply(text, f, L, null, now, talk); return; }
    if (this._think.length >= BCS.LINES) this._done(this._think.shift()!, now, talk);
    this._think.push({ text, full: f.text, at: now, from: 0, job, post: its !== null });
    const b = job === null ? null : f.r.to.length > 0 ? L[f.r.to[0]] : this._talker(L, now);
    if (b !== null && this._stands(b, f.r.to.length > 0, now)) h._btDo(b.e, DO.STAY, now + BCS.READ_MOST);
  }
  private _orders(text: string, L: BtBody[], now: number): string[] | null {
    const N = L.filter((b) => b.pal || b.tie === TIE.MATE).map((b) => nameOf(this.h._bcNameOf(b.e.id)));
    if (N.length < 2) return null;
    const at: { i: number; k: number }[] = [];
    for (const t of text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) { const w = plainName(t[0]), k = N.findIndex((n) => isCalled(w, [n])); if (k >= 0 && (at.length === 0 || at[at.length - 1].k !== k)) at.push({ i: t.index!, k }); }
    if (at.length !== 2 || !LEADS.test(text.slice(0, at[0].i))) return null;
    const P = [text.slice(at[0].i, at[1].i).replace(/(?:[^\p{L}\p{N}]|\b(?:and|but|while|then)\b)+$/iu, ''), text.slice(at[1].i)];
    for (const x of P) {
      const f = this._full(x, L, now), s = f.ti >= 0 || f.sure === true ? { r: f.r, ti: f.ti, p: 1 } : this._judge(f.text, f.r, L, null);
      if (s.r.to.length !== 1 || !((s.ti < 0 && WISH.has(s.r.wish) && s.r.sure !== 0) || saysTo(s.r.plain) === SAYS.GOTO)) return null;
    }
    return P;
  }
  private _full(text: string, L: BtBody[], now: number, late = false): BtFull {
    const r = this._read(text, L, now, late), as: BtFull = { r, ti: -1, text };
    this._it = null; this._lineHe = ''; this._on = false;
    if (L.length === 0 || !mindReady() || r.to.length > 1) return as;
    if (S.hiTeam >= 0 && r.to.length === 0 && HI_TEAM.test(r.plain) && L.some((x) => x.tie === TIE.MATE)) return { r, ti: S.hiTeam, text };
    if (this._who !== null && now < this._who.until) return as;
    const b = r.to.length > 0 ? L[r.to[0]] : this._talker(L, now), m = b === null ? undefined : this._memo.get(b.e.id), first = r.to.length > 0 ? null : this._toldName(r, text);
    if (first !== null) return first;
    if (b === null) return as;
    const own = (s: string): string => (r.to.length > 0 ? unnamed(s, [this.h._bcNameOf(b.e.id)]).replace(/^(?:bob\b[^\p{L}\p{N}]*)+|(?:[^\p{L}\p{N}]*\bbob)+(?=[^\p{L}\p{N}]*$)/gu, '').trim() : s);
    const p = own(r.plain), raw = own(text);
    if (r.to.length > 0 && /^(?:and|what about|how about)$/.test(p)) {
      const t = this._talker(L, now), n = t === null ? undefined : this._memo.get(t.e.id);
      if (n !== undefined && n.ti >= 0 && now - n.saidAt < MT.WHY && ON_HIM.has(topicOf(n.ti)!.id)) return { r: { ...r, to: [], about: r.to }, ti: n.ti, text: n.said };
    }
    if (r.to.length === 1 && this._askText !== '' && this._askBy !== b.e.id && now - this._askAt < MT.WHY && TOO.test(p)) { const q = this._read(this._askText, L, now); return { r: { ...q, to: r.to, all: false }, ti: -1, text: this._askText }; }
    const told = r.to.length > 0 ? this._toldName(r, raw) : null;
    if (told !== null) return told;
    if (m === undefined) return as;
    if (r.all) return (this._far !== null || r.about.length > 0 ? null : this._next(b, m, { ...r, all: false }, raw, L, now)) ?? as;
    const last = m.ti >= 0 && now - m.saidAt < MT.WHY ? topicOf(m.ti)!.id : '';
    if (r.about.length > 0 || this._far !== null) return ON_HIM.has(last) && onAbout(p) ? { r, ti: m.ti, text: m.said } : as;
    const g = this._next(b, m, r, raw, L, now);
    if (g !== null) return g;
    if (m.no >= 0 && REFUSED.has(m.no) && now - m.noAt < MT.WHY && (WHY_NO.test(p) || (last === 'hi.please' && bareWhy(p)))) return { r: { ...r, wish: 'why', sure: 2, plain: 'why not' }, ti: -1, text: 'why not', sure: true };
    if (S.hisRule >= 0 && HIS_RULE.test(bareText(raw)) && !byHeart(raw)) return { r: { ...r, wish: 'none', sure: 0 }, ti: S.hisRule, text };
    if (S.really >= 0 && last !== '' && DOUBTS.test(raw.trim()) && this._asker(L, now) === null && this._asks(L, now) === null) return { r, ti: S.really, text };
    if (ofFolk(p)) m.he = '';
    if (last === 'ok' && S.target >= 0 && (m.did === 'attack' || m.did === 'help') && /^(?:and |but |ok |so )?(?:who|whom|which one|which|who is it|who is that|who do we (?:kill|attack|fight|get))$/.test(p)) return { r, ti: S.target, text };
    const it = m.it !== null && now - m.itAt < MT.WHY ? m.it : null, he = m.he !== '' && now - m.heAt < MT.WHY && !(it !== null && (it.kind === 'pet' || it.kind === 'boss') && m.itAt >= m.heAt);
    if (he) {
      const id = asksHim(p) || (ON_HIM.has(last) && moreOfHim(p) ? 'now.hisstats' : '') || (last !== '' && m.saidAt >= m.heAt && (m.facts?.dir ?? '') !== '' ? '' : asksWho(p));
      if (id !== '' && sceneAt(id) >= 0) return { r: this._means(r, L, m.he), ti: sceneAt(id), text };
    }
    const w = whole(p, raw, last, it, he);
    this._on = w !== null;
    if (w !== null && w.id !== '' && sceneAt(w.id) >= 0) return { r, ti: sceneAt(w.id), text: w.text === '' ? text : w.text };
    if (w !== null && w.text !== '') return { r: this._read(w.text, L, now), ti: -1, text: w.text };
    if (he && /\bhi[ms]\b/.test(p) && OF_HIM.has(r.wish) && (r.wish !== 'attack' || (now - m.heAt < MT.OTHER && !L.some((x) => x.foe)))) return { r: this._means(r, L, m.he), ti: -1, text };
    if (it !== null && POINTS.test(p)) this._it = it;
    return as;
  }
  private _hisName(raw: string, after: boolean): string {
    const n = S.hisName < 0 ? null : HIS_NAME.exec(bareText(raw)), w = n === null || (!after && !SAYS_ME.test(n[1])) ? '' : n[2];
    if (w === '' || w === MAKER || FIRST_NAMES.has(w)) return w;
    return /[aeiouy]/.test(w) && !/[^aeiouy]{4}/.test(w) && !isRight(w) && !isWord(w) && kindOf(w) === '' && !isRude(w) && mended('im ' + w) === 'im ' + w && (after || !/(?:in|ing|ed|er|ish)$/.test(w)) ? w : '';
  }
  private _toldName(r: Reading, line: string): BtFull | null { const n = r.about.length > 0 || this._far !== null ? '' : this._hisName(line, false); return n === '' ? null : { r: { ...r, wish: 'none', sure: 0 }, ti: S.hisName, text: 'im ' + n }; }
  private _next(b: BtBody, m: BtMemo, r: Reading, raw: string, L: BtBody[], now: number): BtFull | null {
    const fresh = now - m.saidAt < MT.WHY && r.about.length === 0, was = fresh ? m.facts?.means ?? '' : '', word = fresh && topicOf(m.ti)?.id === 'bot.means', t = was === '' && !word ? '' : bareText(raw);
    const all = t === '' ? -1 : word ? (meansToo(t) ? m.ti : -1) : quizOf(t, was) !== '' ? S.quiz : sayIn(t, was) !== '' ? S.sayIn : -1;
    if (all >= 0) { this._on = true; return { r: { ...r, wish: 'none', sure: 0 }, ti: all, text: raw }; }
    const n = now - m.saidAt < MT.AFTER && /^(?:me\.name|hi\.meet|he\.name)/.test(topicOf(m.ti)?.id ?? '') ? this._hisName(raw, true) : '';
    if (n !== '') { this._on = true; return { r: { ...r, wish: 'none', sure: 0 }, ti: S.hisName, text: 'im ' + n }; }
    const P = this._places(b, m, r, L, now), g = P === null ? null : goesNext(P, raw);
    return g === null || (r.plain === 'ok' && g.id === 'hi.howme' && m.back !== S.howMe) ? null : this._goes(g, r, raw);
  }
  private _places(b: BtBody, m: BtMemo, r: Reading, L: BtBody[], now: number): string[] | null {
    const own = this._lastId === b.e.id && this._lastAt > m.saidAt && now - this._lastAt < MT.AFTER, tp = topicOf(own ? this._lastTi : m.ti);
    if (tp === undefined || (!own && now - m.saidAt >= MT.WHY)) return null;
    if ((r.wish === 'yes' || r.wish === 'no') && (this._asker(L, now) !== null || this._asks(L, now) !== null)) return null;
    return placesOf(tp.id, own ? '' : m.words, own ? [] : (tp.cases ?? []).filter((_, i) => (m.have & (1 << i)) !== 0), own ? [] : m.grave !== '' && now - m.graveAt < BCS.GRAVE_FOR && !m.up.includes(m.grave) ? [...m.up, m.grave] : m.up);
  }
  private _goals(r: Reading, L: BtBody[], now: number): ReadonlyMap<string, Goes> | null {
    if (L.length === 0 || !mindReady() || r.to.length > 1 || r.about.length > 0 || this._far !== null || (this._who !== null && now < this._who.until)) return null;
    const b = r.to.length > 0 ? L[r.to[0]] : this._talker(L, now), m = b === null ? undefined : this._memo.get(b.e.id), P = b === null || m === undefined ? null : this._places(b, m, r, L, now);
    return P === null ? null : goalsAt(P);
  }
  private _goes(g: Goes, r: Reading, raw: string): BtFull | null {
    const text = g.text === '' ? raw : g.text, ti = g.id.startsWith('do.') ? -1 : sceneAt(g.id), W = ti < 0 ? (WISHES as readonly string[]).includes(g.id.slice(3)) ? g.id.slice(3) as Wish : undefined : AS_WISH[topicOf(ti)!.id];
    if (ti < 0 && W === undefined) return null;
    this._on = true;
    return W === undefined ? { r, ti, text } : { r: { ...r, wish: W, sure: 2 }, ti: -1, text, sure: true };
  }
  private _means(r: Reading, L: BtBody[], id: string): Reading {
    this._lineHe = id;
    const i = L.findIndex((b) => b.e.id === id);
    if (i >= 0) return { ...r, about: [i] };
    const all: BsTank[] = [];
    this.h._bsAll(L[0].e, all);
    const t = all.find((x) => x.id === id);
    if (t !== undefined) this._far = { id, name: t.name, rest: '' };
    return r;
  }
  private _read(text: string, L: BtBody[], now: number, late = false): Reading {
    const names: string[] = [];
    for (const b of L) names.push(b.role === undefined ? this.h._bcNameOf(b.e.id) : '');
    const waits = late ? '' : this._who !== null && now < this._who.until ? 'who' : this._asker(L, now) !== null || this._asks(L, now) !== null ? 'yn' : '';
    let r = readLine(text, { names, waits });
    this._far = null;
    if (L.length > 0 && r.to.length === 0 && r.about.length === 0) {
      const all: BsTank[] = [], near = new Set(L.map((b) => b.e.id));
      this.h._bsAll(L[0].e, all);
      const A = all.filter((t) => t.id !== HIM && t.boss !== 1 && !near.has(t.id)), n = farName(text, A.map((t) => t.name), (w) => kindOf(w) !== '');
      if (n !== null) {
        this._far = { id: A[n.who].id, name: A[n.who].name, rest: n.rest };
        r = readLine(n.rest !== '' && !ABOUT_IT.test(n.rest) && TO_YOU.test(n.rest) ? n.rest : n.him, { names, waits });
      }
    }
    if (r.wish === 'attack' && r.to.length === 0 && r.about.length === 1 && HIM_THEN.test(r.plain)) { const b = L[r.about[0]]; if (b.pal || b.tie === TIE.MATE) r = { ...r, to: r.about, about: [] }; }
    return r.all && HIT_ALL.test(r.plain) ? { ...r, all: false } : r;
  }
  private _absent(L: BtBody[], r: Reading, now: number, asks: boolean): boolean {
    const f = this._far;
    if (f === null || S.whereHim < 0) return false;
    const you = f.rest !== '' && !ABOUT_IT.test(f.rest) && (TO_YOU.test(f.rest) || ORDER.test(f.rest)), at = !asks && r.wish === 'attack' && r.sure !== 0;
    if (!you && !at) return false;
    const b = this._near(L, r, now);
    return b === null || (at && !you && !b.pal && b.tie !== TIE.MATE) ? you : this._spam(b, r, now) || this._tell(b, S.whereHim, now, r, L);
  }
  private _plain(text: string, r: Reading, L: BtBody[]): string { const s = this._bobbed(text, r, L); return known(s) === null ? mended(s) : s; }
  private _bobbed(text: string, r: Reading, L: BtBody[]): string {
    const N = this._far !== null ? [this._far.name] : r.to.concat(r.about).map((i) => this.h._bcNameOf(L[i].e.id));
    if (N.length === 0) { const g = ghostOf(text); if (g !== '' && known(text) === null) N.push(g); }
    const u = unnamed(text, N), g = N.length === 0 || /\bbob\b/.test(u) ? '' : ghostOf(text);
    return g === '' ? u : unnamed(text, [g]);
  }
  private _judge(text: string, R: Reading, L: BtBody[], z: Float32Array | null, goals: ReadonlyMap<string, Goes> | null = null): Said {
    const r = (R.wish === 'team' || R.wish === 'peace') && R.sure !== 0 && mindReady() && !A_TEAM.test(R.plain) && L.length > 0 && L.every((b) => b.tie === TIE.MATE) ? { ...R, wish: 'none' as const, sure: 0 as const, follow: false } : R;
    if (!mindReady()) return { r, ti: -1, p: 0 };
    if (r.to.length === 0 && r.about.length === 0 && S.notMe >= 0 && this._far === null && greetsWhom(text) !== '') return { r: { ...r, wish: 'none', sure: 0 }, ti: S.notMe, p: 1 };
    const all = r.about.length === 0 && S.quiz >= 0 && S.sayIn >= 0 ? asksOfAll(bareText(text)) : '';
    if (all !== '') return { r: { ...r, wish: 'none', sure: 0 }, ti: all === 'quiz' ? S.quiz : S.sayIn, p: 1 };
    if (r.about.length === 0 && S.skillx >= 0 && twoSkills(bareText(text)) !== null) return { r: { ...r, wish: 'none', sure: 0 }, ti: S.skillx, p: 1 };
    const s = decide(r, judged(this._plain(text, r, L), ruled(r), z, this._here(L, goals)));
    if (s.ti >= 0 && s.ti === S.quits && /\bgive up\b/.test(bareText(text)) && L.some((b) => b.foe && this.h._bcNow() - Math.max(b.hurtAt, b.hitAt) < BCS.NO_HITS)) return { r: { ...s.r, wish: 'peace', sure: 1 }, ti: -1, p: 1 };
    return (s.ti < 0 ? s.r.sure === 0 || s.r.wish === 'none' || s.r.wish === 'question' : s.p < DC.EITHER || (s.ti === S.haveYou && /\bheard (?:of|about)\b/.test(bareText(text)))) && r.about.length === 0 && r.to.length === 0 && S.heardOf >= 0 && asksOfThing(text) ? { r: s.r, ti: S.heardOf, p: 0.9 } : s; }
  private _here(L: BtBody[], goals: ReadonlyMap<string, Goes> | null): Here { const h = this.h, mode = h._bsMode(); return { goals, sides: L.some((b) => b.tie === TIE.MATE) || h._bsSides().length > 1 || /duo|squad|clan/.test(mode), mode, wave: h._bsWave() > 0, hunted: L.some((b) => b.foe), low: L.length > 0 && this._odds(L[0]).hisHp < BC.LOW_HP }; }
  private _done(q: BtLine, now: number, talk: boolean): void {
    const L: BtBody[] = [];
    if (q.post === true) { const P = this.h._bcPost?.() ?? null; if (P === null) return; L.push(P); }
    else this.h._btHear(L);
    this._thought = q.at - now;
    const f = this._full(q.text, L, now);
    this._reply(q.text, f, L, q.job !== null && f.text === q.full ? q.job.z : null, now, talk);
    this._thought = 0;
  }
  private _reply(text: string, f: BtFull, L: BtBody[], z: Float32Array | null, now: number, talk: boolean): void {
    const h = this.h, sure = f.ti >= 0 || f.sure === true, G = sure || f.text !== text ? null : this._goals(f.r, L, now), s = sure ? { r: f.r, ti: f.ti, p: 1 } : this._judge(f.text, f.r, L, z, G), r = s.r, he = this._lineHe;
    const g = G === null || s.ti < 0 ? undefined : G.get(topicOf(s.ti)!.id);
    if (g !== undefined) { this._on = true; f = { r, ti: s.ti, text: g.text === '' || this._alone(f.text, f.r, L, s.p) ? f.text : g.text }; }
    this.wish = r.wish; this.scene = s.ti < 0 ? '' : topicOf(s.ti)!.id; this.by.length = 0;
    const caught = h._btWants() && h._btNote(f.ti >= 0 || f.text === text ? r : { ...r, plain: readLine(text, { names: [], waits: '' }).plain }, this._meant(L, r, now));
    if (!talk) return;
    const P = L.length === 1 && L[0].role !== undefined ? L[0] : sure || g !== undefined || caught || r.all || r.to.length + r.about.length > 0 || this._far !== null ? null : h._bcPost?.() ?? null;
    if (P !== null) {
      const k = P === L[0] ? 2 : placeOfPost(P.role!, bareText(this._plain(f.text, r, L)), this.scene, s.p);
      if (k === 2 || (k === 1 && this._talker(L, now) === null)) { this._post(P, s, caught, now, f.text); this._on = false; return; }
    }
    if (L.length !== 0) this._take(L, s, caught, now, f.text);
    if (this.by.length === 0 && L.length !== 0) this._notes(L, text, now);
    else if (this.by.length > 0) {
      const q = r.to.length === 0 ? f.text : unnamed(f.text, r.to.map((i) => this.h._bcNameOf(L[i].e.id))).replace(/^(?:bob\b[^\p{L}\p{N}]*)+|(?:[^\p{L}\p{N}]*\bbob)+(?=[^\p{L}\p{N}]*$)/gu, '').trim();
      if ((WISH.has(r.wish) && r.sure !== 0) || ASKED.test(bareText(q))) { this._askText = q; this._askBy = this.by[0]; this._askAt = now; }
    }
    this._on = false;
    const fell = L.length === 0 ? !stands(s) && this._ofFallen(f.text) : this._fellAt === now && this.by.length > 0;
    if ((!stands(s) && !fell) || r.to.length > 0 || (r.stranger && !fell) || (L.length !== 0 && this.by.length === 0)) return;
    this._lineFell = fell; this._line = f.text; this._lineTi = f.ti; this._lineHe = he; this._lineZ = z; this._lineAt = this._lineOff = now; this._lineLook = now + BC.LINE_LOOK; this._lineN = 0; this._lineCaught = caught; this._lineOut.length = 0;
  }
  private _ofFallen(text: string): boolean {
    const F = this.h._bsFell?.() ?? [], n = F.length === 0 ? null : farName(text, F.map((x) => x.name), (w) => kindOf(w) !== ''), p = readLine(n === null ? text : n.him, { names: [], waits: '' }).plain;
    return fellOf(p, n !== null) !== null || (this._loss !== null && realOrGame(p) >= 0);
  }
  private _alone(text: string, r: Reading, L: BtBody[], p: number): boolean { return p >= 1 || (!POINTS_BACK.test(bareText(text)) && known(this._plain(text, r, L)) !== null); }
  private _notes(L: BtBody[], text: string, now: number): void {
    const b = this._talker(L, now), m = b === null ? undefined : this._memo.get(b.e.id), it = m === undefined ? null : itOf('', '', null, text);
    if (m !== undefined && it !== null) { m.it = it; m.itAt = now; }
  }
  get busy(): boolean { return this._end !== null || this._think.length !== 0 || this._early.length !== 0 || this._line !== '' || this.co.stays.length !== 0; }
  step(now: number): void {
    const h = this.h;
    if (this._early.length !== 0 && (!mindComing() || now - this._early[0].at > BCS.EARLY)) { const E = this._early; this._early = []; for (const x of E) this._hear(x.text, h._bcLevel() > 0 && !h._bcScene()); }
    const q = this._think[0];
    if (q !== undefined) {
      const talk = h._bcLevel() > 0 && !h._bcScene();
      if (q.from === 0) q.from = now;
      if (!talk || q.job === null || this._reads(q.job) || now - q.from > BCS.READ_MOST) {
        if (talk && q.job !== null) this._slow = q.job.z === null ? this._slow + 1 : 0;
        this._think.shift(); this._done(q, now, talk);
      }
    }
    if (this._line !== '') this.look(now);
    if (this._end !== null && now >= this._end.until) this._lateEnd(now);
    this.dir.rests = this.co.afk !== 0 || this._end !== null;
    if (this.co.stays.length !== 0 && !h._bcScene()) companyStep(this.co, this, this.dir, now);
  }
  private _reads(j: MiniJob): boolean {
    const t0 = performance.now(), done = miniWork(j, this._share), ms = performance.now() - t0;
    if (ms > 0) this._share = Math.max(BCS.WORK_LO, Math.min(BCS.WORK_HI, this._share * Math.max(0.5, Math.min(1.5, BCS.WORK_MS / ms))));
    return done;
  }
  get open(): boolean { return this._line !== ''; }
  told(id: string): void { if (this._line !== '' && this.by.indexOf(id) >= 0 && !this.dir.types(id)) this._line = ''; }
  look(now: number): void {
    if (now < this._lineLook) return;
    this._lineLook = now + BC.LINE_LOOK;
    const h = this.h, away = this._away;
    if (now - this._lineAt > BC.LINE_STANDS || h._bcScene()) { this._line = ''; return; }
    const n = this.dir.answers(away);
    if (n > away.length) { this._lineOff = now; return; }
    if (n > 0) {
      if (now - this._lineOff < BC.LINE_AWAY) return;
      for (const id of away) { const e = h._bcBot(id); if (e !== null && e.hf.bcPal === 1) return; }
    }
    const L: BtBody[] = [];
    h._btHear(L);
    const M = L.filter((b) => away.indexOf(b.e.id) < 0 && this._lineOut.indexOf(b.e.id) < 0);
    if (M.length === 0) return;
    for (const id of away) { this.dir.hush(id); this._lineOut.push(id); this._unasked(id); }
    if (++this._lineN > BC.LINE_TRIES) { this._line = ''; return; }
    if (this._lossTo === this._line && this._lossWas !== null) this._loss = this._lossWas;
    const line = this._line, he = this._lineHe, f = this._lineTi < 0 ? this._full(line, M, now, true) : { r: this._read(line, M, now, true), ti: this._lineTi, text: line };
    if (this._lineTi >= 0 && he !== '') f.r = this._means(f.r, M, he);
    const s = f.ti >= 0 || f.sure === true ? { r: f.r, ti: f.ti, p: 1 } : this._judge(f.text, f.r, M, f.text === line ? this._lineZ : null);
    if (this._lineFell && !this._lineCaught) { this._text = line; this._fellOne(M, s, now); }
    else if (stands(s) || (f.ti >= 0 && this._lineTi < 0)) this._take(M, s, this._lineCaught, now, f.text);
    this._on = false;
    this._lineOff = now;
    if (this.dir.answers(away) === 0) this._line = '';
  }
  private _unasked(id: string): void {
    if (this._who !== null && this._who.id === id) { this._who = null; this._whoAt = -1e9; }
    if (this._loss !== null && this._loss.id === id) this._loss = null;
    const m = this._memo.get(id);
    if (m !== undefined && m.askAt >= this._lineAt) m.ask = '';
  }
  private _meant(L: BtBody[], r: Reading, now: number): EnemyTank | null {
    if (r.to.length > 0) return L[r.to[0]].e;
    const b = this._asker(L, now) ?? this._called(L, now) ?? this._with(L, now) ?? L.find((x) => x.near);
    return b === undefined ? null : b.e;
  }
  take(L: BtBody[], r: Reading, caught: boolean, now: number): void { this._take(L, this._judge(r.plain, r, L, null), caught, now, r.plain); }
  private _take(L: BtBody[], s: Said, caught: boolean, now: number, text: string): void {
    let r = s.r, clear = s.ti >= 0 && s.p >= BCS.CLEAR && !SHORT.has(topicOf(s.ti)!.id);
    this._text = text;
    this._named = SMALL_FIX.R1277PC !== 0 && r.to.length > 0;
    if (this._who !== null && now >= this._who.until) this._who = null;
    if (this._who !== null && !clear && this._answerWho(this._who, L, r, now)) return;
    if (this._chosen(L, s, now)) return;
    const fell = caught ? false : this._fellOne(L, s, now);
    if (fell === true) return;
    if (fell !== false) { s = fell; r = s.r; clear = s.ti >= 0 && s.p >= BCS.CLEAR && !SHORT.has(topicOf(s.ti)!.id); }
    if (this._absent(L, r, now, clear && ON_HIM.has(topicOf(s.ti)!.id))) return;
    if (S.leaveHim >= 0 && mindReady() && forFriend(this._ofHim(L, r), r.about.length > 0) && !ofOthers(r.plain)) { r = { ...r, wish: 'none', sure: 0 }; s = { r, ti: S.leaveHim, p: 1 }; }
    if (this._grave(L, s, now)) return;
    if (SMALL_FIX.R1277PB !== 0 && spares(r.plain)) { const a = this._asker(L, now); if (a !== null && this._of(a.e.id).ask === 'mercy' && (r.to.length === 0 || L[r.to[0]] === a)) { this._answerYn(a, true, now); return; } }
    if (this._joined(L, s, now) || this._afterAll(L, s, now) || this._solved(L, s, now) || this._hisTurn(L, s, now) || this._chatted(L, s, now)) return;
    if (SMALL_FIX.R1277PB !== 0 && !clear && this._answers(L, r, now)) return;
    const b = this._asker(L, now);
    if (b !== null && !clear && r.to.length === 0 && (r.wish === 'yes' || r.wish === 'no')) { this._answerYn(b, r.wish === 'yes', now); return; }
    if (SMALL_FIX.R1277PA !== 0 && this._friend(L, s, now)) return;
    s = this.co.afk !== 0 && S.back >= 0 && HERE.test(r.plain) ? { r, ti: S.back, p: 1 } : s.p >= 1 ? s : this._goesOn(L, r, now) ?? this._backed(L, s, now);
    if (s.two !== undefined && !caught && this._either(L, s, now)) return;
    if (s.ti >= 0 && s.ti === S.push && r.wish === 'attack' && r.about.length > 0) s = { r, ti: -1, p: 1 };
    if (s.ti >= 0 && (s.ti === S.push || s.ti === S.teamBoss)) {
      const P = L.filter((x, i) => x.pal && (r.to.length === 0 || r.to.indexOf(i) >= 0));
      if (P.length > 0 && s.ti === S.push) { this._act(P, { ...r, wish: 'attack', sure: 2 }, now, null); return; }
      for (const x of P) this.h._btDo(x.e, DO.HELP, now + BC.HELP_FOR, null);
    }
    if (!caught && (s.ti >= 0 ? s.p < BCS.TELLS : WISH.has(r.wish) && r.sure === 1) && r.to.length + r.about.length === 0) { const t = this._talker(L, now); if (t !== null && this._more(t, r, now)) return; }
    if (s.ti >= 0) { if (!caught) this._scene(L, s, now); return; }
    const said = r;
    if (SMALL_FIX.R1277PB !== 0 && (s.p === 0 || r.wish === 'attack')) { r = this._sense(L, r); if (r !== said) this.wish = r.wish; }
    const side = L.some((x) => x.pal) ? 2 : L.some((x) => x.tie === TIE.MATE) ? 1 : 0;
    const big = said.wish !== 'attack' || said.sure === 0 || said.about.length > 0 || !mindReady() || (side === 0 && r !== said) ? -1 : A_BOSS.test(r.plain) ? S.teamBoss : A_LEADER.test(r.plain) ? S.whereLeader : side === 1 && r !== said ? S.push : -1;
    if (big >= 0) {
      for (const b of L) if (b.pal) this.h._btDo(b.e, DO.HELP, now + BC.HELP_FOR, null);
      this._scene(L, { r: said, ti: big, p: 1 }, now);
      return;
    }
    if (WISH.has(r.wish) && r.sure !== 0) {
      const tgt = r.about.length > 0 ? L[r.about[0]].e : null;
      let M = this._whom(L, r, now);
      if (M === null && r !== said && r.sure === 1) M = [this._cands(L, r)[0]];
      if (M === null) this._askWho(L, r, now);
      else if (M.length === 0) { if (!caught && !this._prey(L, r, now) && !this._notMine(L, r, now)) this._huh(L, r, now); }
      else this._act(M, r, now, tgt);
      this._callId = '';
      return;
    }
    this._small(L, r, caught, now);
  }
  private _prey(L: BtBody[], r: Reading, now: number): boolean {
    if (r.wish !== 'attack' || r.about.length === 0 || S.canKill < 0) return false;
    const b = L[r.about[0]];
    return this._spam(b, r, now) || this._tell(b, S.canKill, now, r, L);
  }
  private _notMine(L: BtBody[], r: Reading, now: number): boolean {
    if (r.wish !== 'attack' || r.about.length > 0 || S.killHim < 0 || !mindReady() || !THAT_ONE.test(r.plain)) return false;
    const b = this._near(L, r, now);
    return b !== null && (this._spam(b, r, now) || this._tell(b, S.killHim, now, r, L));
  }
  private _notHis(b: BtBody, tgt: EnemyTank | null): BtAns {
    const have = this._state(b, S.killHim, null);
    return have !== 0 || tgt === null ? ans(S.killHim, have) : ans(S.killHim, bits(S.killHim, 'named'), { x: this.h._bcNameOf(tgt.id) });
  }
  private _either(L: BtBody[], s: Said, now: number): boolean {
    const [a, b] = s.two!, x = `${askName(a)} or ${askName(b)}`, r = s.r, B = a >= 0 ? this._speaker(L, r, topicOf(a)!.id, now) : this._near(L, r, now);
    if (B === null || S.either < 0 || alike(askName(a), askName(b))) return false;
    const m = this._of(B.e.id);
    if (now < m.quiet || (m.lost > 0 && now - m.lostAt < BC.LOST_ROW)) return false;
    if (this._spam(B, r, now)) return true;
    const line = this._text, it = this._it, he = this._lineHe;
    if (!this._say(B, S.either, 0, { x }, now, 0)) return false;
    m.lost = 1; m.lostAt = now;
    m.two = { a, b, line, it, he, from: this.dir.due, until: this.dir.due + BC.ASK_WAIT };
    this.h._btDo(B.e, DO.STAY, now + BC.ASK_WAIT / 2);
    return true;
  }
  private _chosen(L: BtBody[], s: Said, now: number): boolean {
    let B: BtBody | null = null, q: BtTwo | null = null;
    for (const x of L) { const k = this._memo.get(x.e.id)?.two ?? null; if (k !== null && now >= k.from && now < k.until && (q === null || k.from > q.from)) { B = x; q = k; } }
    if (B === null || q === null || (s.r.to.length > 0 && L[s.r.to[0]] !== B)) return false;
    const o = this._asker(L, now);
    if (o !== null && this._of(o.e.id).askAt > q.from) return false;
    const at = codeFor(s.ti, s.r.wish), clear = s.ti >= 0 ? s.p >= BCS.CLEAR && !SHORT.has(topicOf(s.ti)!.id) : WISH.has(s.r.wish) && s.r.sure === 2;
    const i = at !== -1 && at === q.a ? 0 : at !== -1 && at === q.b ? 1 : whichOf(bareText(this._text), askName(q.a), askName(q.b), clear), m = this._of(B.e.id);
    if (i < 0) { if (s.r.wish !== 'again') m.two = null; return false; }
    m.two = null;
    if (i > 1) { this._unclear(B, now); return true; }
    m.lost = 0;
    let r = this._read(q.line, L, now, true);
    if (q.he !== '') r = this._means(r, L, q.he);
    this._it = q.it; this._text = q.line;
    const c = i === 0 ? q.a : q.b, W = c < 0 ? WISHES[-2 - c] : AS_WISH[topicOf(c)!.id];
    r = W === undefined ? { ...r, to: [L.indexOf(B)] } : { ...r, to: [L.indexOf(B)], wish: W, sure: 2 };
    this.wish = r.wish; this.scene = c < 0 ? '' : topicOf(c)!.id;
    if (c < 0) this._act([B], r, now, r.about.length > 0 ? L[r.about[0]].e : null);
    else if (W !== undefined) this._small(L, r, false, now);
    else this._scene(L, { r, ti: c, p: 1 }, now);
    return true;
  }
  private _huh(L: BtBody[], r: Reading, now: number): void {
    const b = this._near(L, r, now);
    if (b === null || this._spam(b, r, now) || this._more(b, r, now) || this._half(b, r, now)) return;
    if (SMALL_FIX.R1277PF !== 0 && !mindReady() && this._nods(b, r, now)) return;
    if (this._hums(b, r, now)) return;
    this._unclear(b, now);
  }
  private _hums(b: BtBody, r: Reading, now: number): boolean {
    const m = this._of(b.e.id), ti = this._justSaid(b, now), k = bits(T.nod, 'hm');
    if (!mindReady() || k === 0 || m.hum || ti < 0 || ti !== m.ti || WAITS_WORD.has(ti) || ti === S.either || b.foe || r.please || r.to.length > 0 || !few(r.plain) || ASKS.test(r.plain) || TO_YOU.test(r.plain) || /\?\s*$/.test(this._text)) return false;
    if (!this._say(b, T.nod, k, null, now, 0)) return false;
    m.hum = true;
    return true;
  }
  private _more(b: BtBody, r: Reading, now: number, any = false): boolean {
    const m = this._memo.get(b.e.id);
    if (m === undefined || now - m.saidAt >= MT.WHY || m.goes >= BCS.GOES * (any ? 2 : 1) || (!any && (ASKS.test(r.plain) || /\?\s*$/.test(this._text) || HALF.test(r.plain)))) return false;
    let ti = -1;
    for (const id of [topicOf(m.ti)?.id ?? '', ...m.up]) { const k = placeOf(id), w = k < 0 ? 0 : bits(k, 'more'); if (w !== 0 && this.dir.can(k, w, m.facts)) { ti = k; break; } }
    if (ti < 0) return false;
    const n = m.goes + 1;
    this._on = true;
    if (!this._say(b, ti, bits(ti, 'more'), m.facts, now, 0)) return false;
    m.goes = n;
    return true;
  }
  private _fellOne(L: BtBody[], s: Said, now: number): boolean | Said {
    if (S.palAsk < 0 || !mindReady() || L.length === 0) return false;
    const h = this.h, r = s.r.to.length === 0 && s.r.about.length === 1 && /^bob (?:was|is) (?:it|that) (?:you|u)\b/.test(s.r.plain) ? { ...s.r, to: s.r.about, about: [], plain: s.r.plain.slice(4) } : s.r, F = h._bsFell?.() ?? [], t0 = this._talker(L, now), t = t0 === null || (r.to.length > 0 && L[r.to[0]] !== t0) ? null : t0, m = t === null ? undefined : this._memo.get(t.e.id), last = m === undefined || m.ti < 0 || now - m.saidAt >= MT.WHY ? '' : topicOf(m.ti)!.id;
    const n = F.length === 0 || r.to.some((i) => F.some((x) => x.body === L[i].e.id)) ? null : farName(this._text, F.map((x) => x.name), (w) => kindOf(w) !== ''), q = n === null ? r : readLine(n.him, { names: L.map((b) => (b.role === undefined ? h._bcNameOf(b.e.id) : '')), waits: '' });
    let k = n === null ? -1 : n.who;
    const N = q.to.concat(q.about).map((i) => h._bcNameOf(L[i].e.id));
    if (n === null && this._far !== null) N.push(this._far.name);
    let p = N.length === 0 ? q.plain : unnamed(q.plain, N);
    if (q.to.length > 0) p = p.replace(/^(?:bob\b ?)+|(?: ?\bbob)+$/g, '');
    else if (k < 0 && N.length === 1) { k = F.findIndex((x) => x.name === N[0]); if (k >= 0) p = p.replace(/\bbob\b/, 'him'); }
    const just = last.startsWith('ans.pal') && last !== topicOf(S.palAsk)!.id, on = just || now - this._fellAt < BCS.FELL_THAT, me = k >= 0 ? undefined : F.find((y) => y.ago < BCS.FELL_FOR && (t !== null ? y.body === t.e.id : L.some((z) => z.e.id === y.body))), its = me === undefined ? '' : ofItself(p), x = k >= 0 ? F[k] : its !== '' ? me! : F.find((y) => y.ago < (y.own ? BCS.FELL_FOR : BCS.FELL_HE)) ?? null, f = fellOf(its === '' ? p : its, k >= 0 || its !== '', on, just);
    const o = this._loss;
    if (o !== null && (r.to.length === 0 || L[r.to[0]].e.id === o.id)) {
      const fight = f !== null && f.what !== FELL.TELL && f.what !== FELL.MISS && f.what !== FELL.MINE, c = realOrGame(p);
      const w = c >= 0 ? c : r.wish === 'yes' ? 0 : r.wish === 'no' ? 1 : f !== null ? (f.real < 0 || (f.real === 0 && fight) ? 1 : 0) : s.ti >= 0 && GRAVE.test(topicOf(s.ti)!.id) ? 0 : -1;
      if (r.wish === 'again' && now < o.until) return false;
      this._loss = null; this._lossWas = w < 0 ? null : o; this._lossTo = this._text;
      if (w >= 0 && this.dir.types(o.id)) this.dir.hush(o.id);
      const b = w < 0 || now >= o.until ? null : L.find((y) => y.e.id === o.id) ?? this._speaker(L, r, 'ans.palfell', now);
      if (w === 1) this._gameAt = now;
      if (b !== null) {
        if (!fight || w === 0) this._text = o.line;
        return w === 0 ? this._sad(b, L, r, now) : this._speaks(b, fight ? f! : o.f, x, L, r, now);
      }
    }
    if (m !== undefined && t !== null && last !== '') {
      const c = putsRight(p);
      if (c === 0 && last.startsWith('ans.pal')) return this._sad(t, L, r, now);
      if (c === 1 && GRAVE.test(last)) { m.grave = ''; this._gameAt = now; return this._speaks(t, { ...LOSS }, x, L, r, now); }
    }
    if (f === null && k < 0 && x !== null && x.ago < BCS.FELL_SEEK && s.ti >= 0 && topicOf(s.ti)!.id === 'war.youkilledfriend') {
      const b = this._speaker(L, r, 'ans.palfell', now);
      if (b !== null && b.e.id !== x.by && b.role === undefined) return this._speaks(b, { ...LOSS }, x, L, r, now);
    }
    if (f === null || (f.what === FELL.YOU && r.to.length === 0 && this._far !== null && this._far.id !== x?.body)) return false;
    if (f.what === FELL.DYING && x !== null && h._btFriends() === 0) { f.what = FELL.TELL; f.told = true; }
    if (f.what === FELL.TELL && r.wish === 'attack' && r.sure === 2) {
      const a = r.about.length > 0 ? L[r.about[0]].e.id : this._far !== null ? this._far.id : '';
      if (x === null || a === '' || a !== x.by) return false;
      f.what = FELL.AVENGE; f.order = true;
    }
    if (k < 0 && (x === null ? f.soft && f.real === 0 && !f.mate && !on : !f.told && x.ago >= BCS.FELL_SEEK && !on && (f.what === FELL.WHERE || f.what === FELL.MISS))) return false;
    const W = x === null ? [] : L.filter((y) => y.pal && now < this._of(y.e.id).who);
    if (f.by === '' || f.by === 'him') {
      const a = r.about.length > 0 ? L[r.about[0]].e.id : this._far !== null ? this._far.id : m !== undefined && m.he !== '' && now - m.heAt < MT.WHY ? m.he : '';
      if ((x === null ? !on : x.over || (!on && x.ago >= (!x.own ? BCS.FELL_MATE : f.by === '' ? BCS.FELL_THAT : BCS.FELL_HE))) || (a !== '' && a !== x?.by && a !== x?.body)) return false;
      if (f.what === FELL.WHERE && f.by === 'him' && a !== '' && a === x?.by) return false;
    }
    const sad = m !== undefined && m.grave !== '' && now - m.graveAt < BCS.GRAVE_FOR;
    if (f.real > 0) { if (!f.told || f.by === '') return false; const b = this._speaker(L, r, 'safe.trouble', now); return b === null || this._sad(b, L, r, now); }
    if (sad && f.real === 0 && k < 0) return false;
    if (f.rest !== '' && f.what === FELL.TELL) {
      const g = this._read(f.rest, L, now, true);
      if (WISH.has(g.wish) && g.sure === 2) { this._text = f.rest; return this._judge(f.rest, r.to.length > 0 ? { ...g, to: r.to } : g, L, null); }
    }
    const b = (its !== '' ? L.find((y) => y.e.id === me!.body) : f.what === FELL.YOU && x !== null && r.to.length === 0 ? L.find((y) => y.e.id === x.by) : undefined) ?? this._speaker(L, r, 'ans.palfell', now);
    if (b === null) return false;
    if (k < 0 && f.real === 0 && !f.mate && (x === null ? !on : f.today || f.best) && now - this._gameAt >= BCS.GRAVE_FOR) {
      if (f.what === FELL.TELL || f.what === FELL.DYING || (f.what === FELL.MINE && (f.told || f.by === 'friend')) || (f.what === FELL.WHO && f.how)) {
        if (f.what === FELL.DYING && h._btFriends() > 0) return this._speaks(b, f, null, L, r, now);
        if (this._spam(b, r, now)) return true;
        const line = this._text;
        if (this._say(b, S.palAsk, 0, null, now, 0)) { this._loss = { id: b.e.id, f, line, until: this.dir.due + BC.ASK_WAIT }; h._btDo(b.e, DO.STAY, now + BC.ASK_WAIT / 2); }
        return true;
      }
    }
    if (x !== null && x.by !== '' && ((f.what === FELL.AVENGE && !f.done) || (W.length > 0 && f.points))) {
      const i = L.findIndex((y) => y.e.id === x.by), A = W.length > 0 ? W : L.filter((y, j) => y.pal && (r.to.length === 0 || r.to.includes(j)));
      if (i >= 0 && A.length > 0) {
        if (f.order || f.points || r.wish === 'attack') { for (const y of A) this._of(y.e.id).who = 0; this._act(A, { ...r, wish: 'attack', sure: 2, to: [], about: [i] }, now, L[i].e); return true; }
        for (const y of A) h._btDo(y.e, DO.HELP, now + BC.HELP_FOR, L[i].e);
      }
    }
    return this._speaks(b, f, x, L, r, now);
  }
  private _sad(b: BtBody, L: BtBody[], r: Reading, now: number): boolean { return this._spam(b, r, now) || this._tell(b, S.trouble, now, r, L, 0, 'death') || true; }
  private _speaks(b: BtBody, f: Fell, x: BsFallen | null, L: BtBody[], r: Reading, now: number): boolean {
    if (f.what === FELL.NOHELP && b.role !== undefined) return false;
    const [id, c] = fellCase(f, x, { me: x !== null && x.by === b.e.id, self: x !== null && x.body === b.e.id, near: b.pal || b.tie === TIE.MATE, foe: b.foe, low: (b.hp ?? 1) < BC.LOW_HP, on: now - this._fellAt < BCS.FELL_THAT }, hfHash(b.e.hf.seed, 0x7fe1, now | 0)), ti = id === '' ? -1 : sceneAt(id);
    if (ti < 0) return false;
    if (this._spam(b, r, now)) return true;
    this.wish = 'none'; this.scene = id;
    if (id === 'us.whynohelp') return this._tell(b, ti, now, r, L) || true;
    if (id === 'ans.palwhere' && c === 'back') return this._tell(b, S.whereHim, now, this._means(r, L, x!.body), L) || true;
    const facts: BcFacts = {}, a = x === null ? '' : sayName(x.name), k = x === null ? '' : sayName(x.killer);
    if (a !== '') facts.x = a;
    if (k !== '') facts.killer = k;
    const have = bits(ti, c === '' && k === '' ? 'none' : c);
    if (!this._say(b, ti, have !== 0 && this.dir.can(ti, have, facts) ? have : 0, facts, now, 0)) return true;
    this._fellAt = now;
    const m = this._of(b.e.id);
    m.he = x === null ? '' : k !== '' && this.dir.said.includes(k) ? x.by : x.body; m.heAt = now;
    return true;
  }
  private _grave(L: BtBody[], s: Said, now: number): boolean {
    const b = this._talker(L, now), m = b === null ? undefined : this._memo.get(b.e.id), r = s.r;
    if (b === null || m === undefined || now - m.saidAt >= MT.WHY || !GRAVE.test(topicOf(m.ti)?.id ?? '') || (r.to.length > 0 && L[r.to[0]] !== b)) return false;
    if (s.ti >= 0 ? s.p >= BCS.CLEAR + 0.05 || GRAVE.test(topicOf(s.ti)!.id) : s.p >= 1 || CALM_WISH.has(r.wish) || (r.sure === 2 && this._words(r.plain) < 4)) return false;
    return this._spam(b, r, now) || this._more(b, r, now, true);
  }
  private _words(t: string): number { return t.trim().split(/\s+/).length; }
  private _solved(L: BtBody[], s: Said, now: number): boolean {
    const e = this._end, b = e === null ? undefined : L.find((x) => x.e.id === e.id), r = s.r;
    if (e === null || b === undefined || now < e.from || r.about.length > 0 || (r.to.length > 0 && L[r.to[0]] !== b)) return false;
    const p = bareText(this._text), g = guessOf(e, p), id = s.ti < 0 ? '' : topicOf(s.ti)!.id;
    if (g === '' || (g !== 'yes' && s.p >= 1 && isNextOnly(id)) || (g === 'no' && !GUESS.test(p) && (s.ti >= 0 ? s.p >= BCS.CLEAR && !AFTER.has(id) && !ABOUT_THAT.has(id) : WISH.has(r.wish) && r.sure === 2))) return false;
    const c = g === 'yes' ? 'yes' : !e.riddle ? 'joke' : g === 'tell' ? '' : e.n === 0 ? 'no' : 'last';
    if (this._spam(b, r, now)) return true;
    if (!this._ends(b, e, c, now)) return false;
    if (c === 'no') { e.n++; e.from = this.dir.due; e.until = e.from + BCS.END_RIDDLE; } else this._end = null;
    return true;
  }
  private _hisTurn(L: BtBody[], s: Said, now: number): boolean {
    const b = this._talker(L, now), m = b === null ? undefined : this._memo.get(b.e.id), r = s.r;
    if (b === null || m === undefined || S.hisJoke < 0 || m.ti !== S.hisJoke || now - m.saidAt >= BCS.END_RIDDLE || r.about.length > 0 || (r.to.length > 0 && L[r.to[0]] !== b)) return false;
    const id = s.ti < 0 ? '' : topicOf(s.ti)!.id, asks = FIRST_HALF.test(r.plain);
    if (s.ti >= 0 ? s.p >= 1 || (s.p >= BCS.CLEAR && !(asks && m.goes === 0) && id !== topicOf(S.hisJoke)!.id) : SMALL_WORD.has(r.wish) || (WISH.has(r.wish) && r.sure === 2 && s.p >= BCS.CLEAR)) return false;
    if (this._spam(b, r, now)) return true;
    const n = m.goes + 1, first = asks && m.goes === 0, x = first ? hisRiddle(this._text) : '', known = x === '' ? 0 : bits(S.hisJoke, 'known');
    if (!this._say(b, first ? S.hisJoke : S.hisPunch, known, known === 0 ? null : { said: x }, now, 0)) return false;
    if (first) this._of(b.e.id).goes = n;
    return true;
  }
  private _ends(b: BtBody, e: BtEnd, c: string, now: number): boolean { return S.solved >= 0 && this._say(b, S.solved, c === '' ? 0 : bits(S.solved, c), { said: e.end }, now, 0); }
  private _lateEnd(now: number): void {
    const e = this._end!, m = this._memo.get(e.id), L: BtBody[] = [];
    this._end = null;
    if (m === undefined || m.saidAt > e.from || this.h._bcScene()) return;
    this.h._btHear(L);
    const P = this.h._bcPost?.() ?? null, b = P !== null && P.e.id === e.id ? P : L.find((x) => x.e.id === e.id);
    if (b !== undefined && !b.foe) this._ends(b, e, e.riddle ? '' : 'joke', now);
  }
  private _half(b: BtBody, r: Reading, now: number): boolean {
    if (!mindReady() || S.halfQ < 0 || !HALF.test(r.plain) || now < this._of(b.e.id).quiet) return false;
    return this._say(b, S.halfQ, HALF_YOU.test(r.plain) ? bits(S.halfQ, 'you') : 0, null, now, 0);
  }
  private _nods(b: BtBody, r: Reading, now: number): boolean {
    if (gripes(r.plain)) { this._say(b, b.pal ? T.nod : T.whatever, 0, null, now, 0); return true; }
    const ti = this._justSaid(b, now);
    if (!(ti >= 0 && !WAITS_WORD.has(ti) && few(r.plain) && (r.wish === 'none' || r.sure === 0)) && !ofOthers(r.plain) && ofHimself(r.plain) === 0) return false;
    this._say(b, ti !== T.sorry && hfHash(b.e.hf.seed, 0x2d51, now | 0) < 0.3 ? T.laugh : T.nod, ti === T.sorry ? bits(T.nod, 'sorry') : 0, null, now, 0);
    return true;
  }
  private _justSaid(b: BtBody, now: number, within: number = MT.AFTER): number {
    const m = this._memo.get(b.e.id), own = this._lastId === b.e.id && now - this._lastAt < within;
    if (m !== undefined && m.ti >= 0 && now - m.saidAt < within && (!own || m.saidAt > this._lastAt)) return m.ti;
    return own ? this._lastTi : -1;
  }
  private _answers(L: BtBody[], r: Reading, now: number): boolean {
    const b = this._asker(L, now), p = r.plain, W = r.wish;
    if (r.to.length + r.about.length === 1 && (W === 'name' || W === 'none' || W === 'attack' || r.sure === 0)) {
      const i = r.to.length > 0 ? r.to[0] : r.about[0], x = L[i], f = L.find((y) => y !== x && y.pal && now < this._of(y.e.id).who);
      if (f !== undefined && !x.pal) { this._of(f.e.id).who = 0; this._act([f], { ...r, wish: 'attack', sure: 2, to: [], about: [i] }, now, x.e); return true; }
    }
    if (b !== null && r.about.length === 0 && (r.to.length === 0 || (r.to.length === 1 && L[r.to[0]] === b))) {
      const m = this._of(b.e.id), q = m.ask;
      if (q === 'mercy') { if ((W === 'peace' && !CEASE.test(p)) || W === 'leave' || W === 'sorry' || (W !== 'provoke' && W !== 'yes' && W !== 'team' && W !== 'peace' && spares(p))) { this._answerYn(b, true, now); return true; } }
      else if (q === 'leave') { if (b.pal && (W === 'leave' || W === 'bye') && saysTo(p) === SAYS.ELSE) { this._answerYn(b, true, now); return true; } }
      else if (W === 'peace' || W === 'team' || (q === 'either' && W === 'yes' && both(p))) {
        const w: Wish = W === 'yes' ? 'team' : q === 'either' && m.swap && isOrder(p) ? (W === 'team' ? 'peace' : 'team') : W;
        m.ask = '';
        this._act([b], { ...r, wish: w, sure: 2 }, now);
        return true;
      }
    }
    if (this._tookId !== '' && now - this._tookAt < MT.OTHER && r.to.length === 0 && otherOne(p)) {
      const o = this._pool(L).find((x) => x.e.id !== this._tookId && !x.pal);
      if (o !== undefined) { this._act([o], { ...r, wish: this._tookWish, follow: this._tookFollow, sure: 2 }, now); return true; }
    }
    if (this._tookId !== '' && now - this._tookAt < MT.OTHER && /\b(?:mean|meant|talking to|talked to|asked|asking|was for|not you)\b/.test(p)) {
      const I = r.to.concat(r.about).filter((i) => L[i].e.id !== this._tookId), x = L[I[I.length - 1] ?? -1];
      if (x !== undefined) { this._act([x], { ...r, wish: this._tookWish, follow: this._tookFollow, sure: 2, to: [L.indexOf(x)], about: [] }, now); return true; }
    }
    return false;
  }
  private _friend(L: BtBody[], s: Said, now: number): boolean {
    const r = s.r, words = s.ti < 0, pals = r.to.length > 0 ? r.to.map((i) => L[i]).filter((b) => b.pal) : L.filter((b) => b.pal), W = r.wish;
    if (pals.length === 0 || pals.length < r.to.length) return false;
    if ((W === 'bye' || W === 'leave') && r.to.length === 0 && !OF_PALS.test(r.plain) && this._talker(L, now)?.pal === false) return false;
    const k = saysTo(this._ofHim(L, r)), foe = r.to.length === 0 && L.some((b) => b.foe && !b.pal), b = this._talker(pals, now) ?? pals[0], none = W === 'none' || r.sure === 0;
    const sorry = this._justSaid(b, now) === T.sorry, says = (ti: number, have = 0): boolean => { if (!this._spam(b, r, now)) this._say(b, ti, have, null, now, 0); return true; };
    const tell = (wish: Wish): boolean => { this._act(pals, { ...r, wish, sure: 2, about: [] }, now); return true; };
    if (words && k === SAYS.SOOTHE && (none || (sorry && !WISH.has(W)) || (sorry && W === 'peace'))) return says(T.nod, sorry ? bits(T.nod, 'sorry') : 0);
    switch (k) {
      case SAYS.WARN: return words && (none || W === 'provoke' || W === 'leave' || W === 'keepup') ? (sorry ? says(T.nod, bits(T.nod, 'sorry')) : says(T.warned)) : false;
      case SAYS.HALT: {
        if ((!none && !(W === 'peace' && (forOther(r.plain) || r.about.length > 0 || this._far !== null))) || ofOthers(r.plain)) return false;
        for (const x of pals) this._lets(x, L, r, now + BCS.LET_FRIEND);
        return words ? says(T.nod) : false;
      }
      case SAYS.GOING: {
        if (!none && W !== 'bye' && W !== 'question' && W !== 'leave') return false;
        if (words) return tell('come');
        for (const x of pals) this.h._btDo(x.e, DO.COME, now + BC.MOVE_FOR, null);
        return false;
      }
      case SAYS.GOTO: return words && (none || W === 'leave') ? says(T.stayNear) : false;
      case SAYS.COMEON: return words && (W === 'team' || W === 'come' || (W === 'provoke' && !r.rude)) ? tell('come') : false;
      case SAYS.HOLD: return words && W === 'leave' ? tell('wait') : false;
      case SAYS.CHEER: return words && !foe && (none || W === 'provoke' || W === 'bye') ? says(T.laugh) : false;
      case SAYS.LONE: return words && !foe && W === 'provoke' && !r.rude && (L.length > pals.length || this._odds(b).fight) ? says(T.laugh) : false;
      case SAYS.NICE: return words && !foe && (none || W === 'provoke' || W === 'team') ? says(T.nod) : false;
      case SAYS.GRIPE: return words && (none || W === 'leave' || W === 'peace' || W === 'stop' || W === 'question' || W === 'hello') ? says(T.nod) : false;
      case SAYS.AWAY: return W === 'provoke' || W === 'bye' || (!words && W === 'leave') ? tell('leave') : false;
      case SAYS.BYE: return false;
    }
    if (words && !foe && (W === 'leave' || W === 'bye')) { this._act([b], { ...r, wish: 'leave', sure: 2 }, now); return true; }
    return false;
  }
  private _ofHim(L: BtBody[], r: Reading): string { return r.about.length === 1 ? unnamed(r.plain, [this.h._bcNameOf(L[r.about[0]].e.id)]).replace(/\bbob\b/, 'him') : r.plain; }
  private _lets(b: BtBody, L: BtBody[], r: Reading, until: number): void { this.h._btDo(b.e, DO.LET, until, r.about.length > 0 ? L[r.about[0]].e : null); }
  private _sense(L: BtBody[], r: Reading): Reading {
    const p = r.plain, W = r.wish;
    if (r.sure === 0) return r;
    const pal = r.to.length > 0 ? r.to.some((i) => L[i].pal) : L.some((b) => b.pal);
    if (W === 'attack' && !pal) { const k = invites(p); return k === 0 ? r : { ...r, wish: 'team', sure: k === 2 ? 2 : 1, follow: true }; }
    if ((W === 'team' || (W === 'help' && !pal)) && isAlone(p)) return { ...r, wish: 'team', sure: 1 };
    if (W !== 'peace') return r;
    if (ofOthers(p)) return { ...r, wish: 'none', sure: 0 };
    const k = ofHimself(p), foe = L.some((b) => b.foe);
    if (k === 0 || (k === 1 && foe)) return r;
    return foe ? { ...r, sure: 1 } : /^(?:hi|hey|hello|yo)\b/.test(p) ? { ...r, wish: 'hello', sure: 2 } : { ...r, wish: 'none', sure: 0 };
  }
  spoke(e: EnemyTank, ti: number, toHim: boolean, now: number, about = ''): void {
    this._lastId = e.id; this._lastAt = now; this._lastTi = ti;
    if (!toHim && about !== '' && about !== e.id) { const m = this._of(e.id); m.he = about; m.heAt = now; }
    if (!toHim) return;
    this._withId = e.id; this._withAt = now;
    if (!BEGS.has(ti)) return;
    const m = this._of(e.id);
    m.ask = 'mercy'; m.askAt = now; m.askUntil = now + BC.BEG_WAIT;
    this._keep(m, ti, 0, null, now);
  }
  forget(id: string): void { const m = this._memo.get(id); if (m !== undefined) { m.peace = 0; m.team = 0; m.wait = 0; if (m.ask === 'pal') m.ask = ''; } }
  parted(id: string, why: string): void { const m = this._of(id); m.left = why; m.sentAt = -1e9; }
  killedHim(id: string, name: string, now: number): void { this._killId = id; this._killName = name; this._killAt = now; }

  private _of(id: string): BtMemo {
    let m = this._memo.get(id);
    if (m === undefined) { m = newMemo(); this._memo.set(id, m); }
    return m;
  }
  private _asker(L: BtBody[], now: number): BtBody | null {
    let best: BtBody | null = null, at = -1e9;
    for (const b of L) {
      const m = this._memo.get(b.e.id);
      if (m !== undefined && m.ask !== '' && now < m.askUntil && m.askAt > at) { at = m.askAt; best = b; }
    }
    return best;
  }
  private _with(L: BtBody[], now: number): BtBody | null {
    if (this._withId === '' || now - this._withAt > BC.LAST_WITH) return null;
    let best: BtBody | null = null, at = now - BC.LAST_WITH;
    for (const b of L) {
      if (b.e.id === this._withId) return b;
      const m = this._memo.get(b.e.id);
      if (m !== undefined && m.ti >= 0 && m.saidAt > at) { at = m.saidAt; best = b; }
    }
    return best;
  }
  private _called(L: BtBody[], now: number): BtBody | null {
    if (this._callId === '' || now - this._callAt > BC.ASK_WAIT) return null;
    for (const b of L) if (b.e.id === this._callId) return b;
    return null;
  }
  private _pool(L: BtBody[]): BtBody[] { const n = L.filter((b) => b.near); return n.length > 0 ? n : L; }
  private _cands(L: BtBody[], r: Reading): BtBody[] {
    const W = r.wish, vs = r.about.length > 0 && W !== 'provoke';
    const pool = this._pool(vs ? L.filter((b) => r.about.indexOf(L.indexOf(b)) < 0) : L);
    if (!NOT_PAL.has(W)) return pool;
    const p = pool.filter((b) => !b.pal);
    return p.length > 0 ? p : pool;
  }
  private _whom(L: BtBody[], r: Reading, now: number): BtBody[] | null {
    const W = r.wish, fight = W === 'help' || W === 'attack';
    if (r.to.length > 0) return r.to.map((i) => L[i]);
    if (r.about.length > 0 && OF_NAMED.has(W)) {
      const M = W === 'provoke' ? r.about : r.about.filter((i) => W === 'keepup' || !this._other(r.plain, L[i]));
      if (M.length > 0) return M.map((i) => L[i]);
    }
    const pool = this._cands(L, r);
    if (pool.length === 0) return pool;
    if (r.all) return pool;
    const c = this._called(L, now);
    if (c !== null && pool.indexOf(c) >= 0) return [c];
    const cease = W === 'peace' && CEASE.test(r.plain);
    if (mindReady() && (cease || (W === 'team' && LETS.test(r.plain)) || (W === 'peace' && CALM.test(r.plain))) && !L.some((b) => !b.pal && (b.foe || (cease && now - b.hurtAt < BC.JUST_HIT)))) {
      const P = L.filter((b) => b.pal), w = this._with(L, now), A = cease ? P.filter((b) => b.e.aiState === 'attacking') : [];
      if (A.length > 0) return A;
      if (P.length > 0 && (w === null || w.pal)) return P;
    }
    const pals = TO_PAL.has(W) ? L.filter((b) => b.pal && !(fight && r.about.indexOf(L.indexOf(b)) >= 0)) : [], foes = TO_FOE.has(W) ? L.filter((b) => b.foe && !b.pal) : [];
    if (pals.length > 0 && foes.length > 0 && FOE_FIRST.has(W)) {
      const hit = W === 'stop' && !foes.some((b) => now - b.hurtAt < BC.JUST_HIT) ? pals.filter((b) => { const m = this._memo.get(b.e.id); return now - b.hurtAt < BC.JUST_HIT || (mindReady() && m !== undefined && (m.did === 'attack' || m.did === 'help') && now - m.saidAt < BCS.ORDER_FOR); }) : [];
      return hit.length > 0 ? hit : OF_PALS.test(r.plain) ? pals : foes;
    }
    if (W === 'leave' && pals.length > 0 && !OF_PALS.test(r.plain)) { const w = this._with(L, now); if (w !== null && !w.pal) return [w]; }
    if (pals.length > 0) return pals;
    if (W === 'attack') { const m = mindReady() ? pool.find((b) => b.tie === TIE.MATE) : undefined; return m === undefined ? [] : [m]; }
    if (foes.length > 0) return W === 'provoke' ? [foes[0]] : foes;
    if (W === 'help') { const n = pool.filter((b) => b.tie === TIE.FREE && !b.foe && !this._refused(b, 'team', now)); return n.length > 0 ? [n[0]] : [pool[0]]; }
    if (pool.length === 1) return pool;
    const w = this._with(L, now);
    if (w !== null) {
      if (!this._refused(w, W, now)) return [w];
      const rest = pool.filter((b) => b !== w && !this._refused(b, W, now));
      if (rest.length === 0) return [w];
      if (rest.length === 1) return rest;
    }
    if (W === 'wait' || W === 'stop') return [pool[0]];
    if (pool.every((b) => b.tie !== TIE.FREE)) return [pool[0]];
    return null;
  }
  private _other(plain: string, b: BtBody): boolean {
    const name = plainName(this.h._bcNameOf(b.e.id));
    let at = -1, n = 0;
    for (const m of plain.matchAll(/[^ ]+/g)) if (m[0].length > n && (m[0] === name || (m[0].length > 2 && name.includes(m[0])))) { n = m[0].length; at = m.index; }
    return at > 0 && NOT_HIM.test(plain.slice(0, at));
  }
  private _refused(b: BtBody, W: Wish, now: number): boolean {
    const m = this._memo.get(b.e.id);
    return m !== undefined && ((W === 'team' && m.team === 2 && now - m.teamAt < BC.WISH_HOLD) || (W === 'peace' && m.peace === 2 && now - m.peaceAt < BC.PEACE_HOLD));
  }
  private _one(L: BtBody[], r: Reading, now: number): BtBody {
    if (r.to.length > 0) return L[r.to[0]];
    if (r.about.length > 0 && ABOUT_ME.has(r.wish)) return L[r.about[0]];
    return this._talker(L, now) ?? L.find((b) => b.pal) ?? L[0];
  }
  private _talker(L: BtBody[], now: number): BtBody | null {
    const last = this._lastId !== '' && now - this._lastAt < BC.LAST_SAID && this._lastAt > this._withAt ? L.find((b) => b.e.id === this._lastId) : undefined;
    return this._called(L, now) ?? last ?? this._with(L, now);
  }
  private _near(L: BtBody[], r: Reading, now: number): BtBody | null {
    if (r.to.length > 0) return L[r.to[0]];
    return this._talker(L, now) ?? L.find((b) => b.pal && b.near) ?? L.find((b) => b.near) ?? null;
  }

  private _forPost(P: BtBody, text: string, L: BtBody[], now: number): string | null {
    const r = this._read(text, L, now), plain = bareText(text), called = r.to.length > 0 ? null : calledPost(plain);
    if (r.to.length > 0) return null;
    if (called !== null) return called;
    if (L.length === 0 || namesPost(plain)) return text;
    if (r.all || r.about.length > 0 || this._far !== null || (this._who !== null && now < this._who.until) || this._asker(L, now) !== null || this._asks(L, now) !== null) return null;
    if (WISH.has(r.wish) && r.sure !== 0 && !MAY_I.test(plain) && L.some((b) => b.pal || b.tie === TIE.MATE)) return null;
    const id = P.e.id, its = Math.max(this._withId === id ? this._withAt : -1e9, this.dir.mind(P.e).last), b = this._talker(L, now);
    if (now - its >= BC.LAST_WITH && !this.dir.tells(id)) return null;
    return b !== null && Math.max(this._lastId === b.e.id ? this._lastAt : -1e9, this._withId === b.e.id ? this._withAt : -1e9, this._memo.get(b.e.id)?.saidAt ?? -1e9) > its ? null : text;
  }
  private _post(b: BtBody, s: Said, caught: boolean, now: number, text: string): void {
    if (caught) return;
    const h = this.h, e = b.e, role = b.role!, L = [b], id = s.ti < 0 ? '' : topicOf(s.ti)!.id, plain = bareText(this._plain(text, s.r, L));
    if (id === 'he.afk' || id === 'hi.brb' || (this.co.afk !== 0 && (id === 'hi.back' || HERE.test(s.r.plain)))) {
      const B: BtBody[] = [];
      h._btHear(B);
      if (B.some((x) => x.pal || x.tie === TIE.MATE)) { this._take(B, s, false, now, text); return; }
    }
    if (this._posted.id !== e.id) this._posted = { id: e.id, list: '', at: -1e9, lost: 0, line: '', lineAt: -1e9, lineN: 0 };
    const Q = this._posted, m = this.dir.mind(e);
    Q.lineN = plain === Q.line && now - Q.lineAt < BC.SPAM_MS ? Q.lineN + 1 : 1; Q.line = plain; Q.lineAt = now;
    if (Q.lineN > BC.SPAM_N) return;
    const last = now - Q.at < MT.WHY ? Q.list : now - m.last < MT.WHY ? 'greet' : '', like = last === '-';
    const a = this._on || (like && this._asker(L, now) !== null) ? { list: '-', x: '' } : answerOfPost(role, plain, id, s.p, s.r.sure === 0 ? 'none' : s.r.wish, last);
    let list = a.list;
    this._text = text;
    if (FELL_FIRST.has(list) && (h._bsFell?.() ?? []).length > 0 && this._fellOne(L, s, now) === true && this.by.length > 0) { Q.list = '-'; Q.at = now; Q.lost = 0; return; }
    if (list === '-' || ((list === '' || list === '-again') && like) || (list === '' && this._end?.id === e.id)) {
      this._take(L, s, false, now, text);
      if (this.by.length > 0) { Q.list = '-'; Q.at = now; Q.lost = 0; return; }
      if (!ASKED.test(plain)) return;
      list = '';
    }
    if (list === '' || list === 'huh') { Q.lost = now - Q.at < BC.LOST_ROW ? Q.lost + 1 : 1; list = (Q.lost & 1) === 1 ? 'huh' : 'ask'; } else Q.lost = 0;
    if (list === 'quiet' || list === 'known') this.dir.mute(e, now);
    let n = 0;
    if (list === 'level') { const all: BsTank[] = []; h._bsAll(e, all); n = all.find((t) => t.id === HIM)?.level ?? 0; list = n >= POST_LEVEL ? 'level.ok' : 'level.low'; }
    let line = list === '-again' ? m.text : '';
    if (line === '') {
      if (list === '-again') list = 'ask';
      const have = this._postRead.get(list) ?? 0, S = POSTS[role].says[list], i = lineOfPost(role, list, plain, have, m.text);
      if (i < 0) return;
      const read = have | (1 << i);
      this._postRead.set(list, read === 2 ** S.length - 1 ? 1 << i : read);
      line = S[i].replace('{l}', String(n)).split('{x}').join(a.x);
    }
    if (!this.dir.answer(e, line, this._thought)) return;
    this._memo.delete(e.id);
    this._withId = e.id; this._withAt = now; this._callId = '';
    if (list !== '-again') Q.list = list;
    Q.at = now;
    this.by.push(e.id);
  }

  private _askWho(L: BtBody[], r: Reading, now: number): void {
    const pool = this._cands(L, r);
    if (now - this._whoAt < BC.WHO_GAP) { this._act([pool[0]], r, now); return; }
    let a = pool.find((b) => b.tie === TIE.FREE && !b.pal && !this._refused(b, r.wish, now)) ?? pool[0];
    if (!this._say(a, T.who, 0, null, now, 0)) { a = pool[0]; this._act([a], r, now); return; }
    this._who = { id: a.e.id, wish: r.wish, follow: r.follow, please: r.please, until: now + BC.WHO_WAIT, times: 0 };
    this._whoAt = now;
    this.h._btDo(a.e, DO.STAY, now + BC.ASK_WAIT);
  }
  private _answerWho(w: BtWho, L: BtBody[], r: Reading, now: number): boolean {
    const a = L.find((b) => b.e.id === w.id) ?? this._pool(L)[0];
    let M: BtBody[] | null = null;
    if (SMALL_FIX.R1277PB !== 0 && r.to.length === 0 && otherOne(r.plain)) { const P = this._pool(L); M = [P.find((x) => x !== a && !x.pal) ?? P.find((x) => x !== a) ?? a]; }
    else if (r.to.length > 0) M = r.to.map((i) => L[i]);
    else if (r.all || r.wish === 'all') M = this._pool(L);
    else if (r.wish === 'you' || r.wish === 'yes') M = [a];
    else if (r.wish === 'nobody' || r.wish === 'no') { this._who = null; return true; }
    else if (r.wish === 'again') { this._say(a, T.who, 0, null, now, 0); return true; }
    else if (WISH.has(r.wish) && r.sure !== 0) M = [a];
    else if (r.stranger) {
      this._say(a, T.whoNone, 0, null, now, 0);
      if (++w.times >= 2) this._who = null; else { w.until = now + BC.WHO_WAIT; this.h._btDo(a.e, DO.STAY, now + BC.ASK_WAIT); }
      return true;
    }
    if (M === null) return false;
    this._who = null;
    this._act(M, WISH.has(r.wish) && r.sure !== 0 ? r : { ...r, wish: w.wish, follow: w.follow, please: w.please || r.please, sure: 2 }, now);
    return true;
  }

  private _answerYn(b: BtBody, yes: boolean, now: number): void {
    const m = this._of(b.e.id), ask = m.ask;
    m.ask = '';
    if (ask === 'mercy') {
      if (yes) { this._grant(b, m, now); this._say(b, T.mercy, 0, null, now, 0); }
      else { const o = this._odds(b); this._mood(b, o, now, 0); }
      return;
    }
    if (ask === 'leave') {
      if (yes && b.pal) this._answered(b, this._odds(b).stay ? ans(T.stay) : this._part(b, now, T.byeSent), now, 0); else if (b.pal) this._say(b, T.stayNear, 0, null, now, 0);
      return;
    }
    if (ask === 'pal') {
      if (yes) { m.team = 1; m.teamAt = now; this._wannaN = 0; this.h._btDo(b.e, DO.PAL, 0); this._say(b, S.wannaYes, 0, null, now, 0); }
      else { this.h._btDo(b.e, DO.AVOID, now + BC.AVOID); this._say(b, S.wannaNo, 0, null, now, 0); }
      return;
    }
    const wish: Wish = ask === 'team' ? 'team' : 'peace';
    if (ask === 'either') { this._ask(b, m, 'team', now); return; }
    if (yes) { this._act([b], { wish, sure: 2, to: [], about: [], all: false, stranger: false, follow: true, please: false, rude: false, plain: '' }, now); return; }
    if (ask === 'peace') this._ask(b, m, 'team', now); else this._say(b, T.what, 0, null, now, 0);
  }
  private _ask(b: BtBody, m: BtMemo, what: 'peace' | 'team', now: number): void {
    if (!this._say(b, what === 'peace' ? T.askPeace : T.askTeam, 0, null, now, 0)) return;
    m.ask = what; m.askAt = now; m.askUntil = now + BC.ASK_WAIT;
    this.h._btDo(b.e, DO.STAY, m.askUntil);
  }

  private _joined(L: BtBody[], s: Said, now: number): boolean {
    const b = this._asker(L, now), r = s.r, p = r.plain;
    if (b === null || r.about.length > 0 || (r.to.length > 0 && L[r.to[0]] !== b)) return false;
    const m = this._of(b.e.id), id = s.ti < 0 ? '' : topicOf(s.ti)!.id, his = m.ask === 'pal' ? bareText(this._text) : '', takes = TAKES_IT.test(his), passes = PASSES.test(his);
    if (m.ask !== 'pal' || (TRUST.has(id) && !takes) || (!takes && !passes && s.ti >= 0 && s.p >= BCS.CLEAR && !JOINS.has(id) && !TURNS_DOWN.has(id) && !SHORT.has(id) && !/^(?:yes|sure|ok)\b/.test(p) && !whyNot(p) && !NEVER.test(p) && !NOT_NOW.test(p))) return false;
    const no = !JOINS.has(id) && !whyNot(p) && !takes && (passes || NEVER.test(p) || NOT_NOW.test(p) || TURNS_DOWN.has(id) || (ALONE.has(r.wish) && r.sure !== 0)), yes = !no && (takes || JOINS.has(id) || whyNot(p));
    if (yes || no || (JOIN.has(r.wish) && r.sure !== 0)) { this._answerYn(b, !no, now); return true; }
    if (r.wish !== 'why' || p.split(' ').length > 3) return false;
    if (this._say(b, S.wanna, bits(S.wanna, 'why'), null, now, 0)) m.askUntil = this.dir.due + BC.ASK_WAIT;
    return true;
  }
  private _afterAll(L: BtBody[], s: Said, now: number): boolean {
    const b = this._talker(L, now), m = b === null ? undefined : this._memo.get(b.e.id), r = s.r;
    if (b === null || m === undefined || b.pal || b.foe || b.tie !== TIE.FREE || m.ask !== '' || r.about.length > 0 || (r.to.length > 0 && L[r.to[0]] !== b)) return false;
    if (!(m.wanna && m.team !== 1 && now - m.askAt < BCS.WANNA_STANDS) && now - m.sentAt >= BCS.BACK_FOR) return false;
    if (!(s.ti >= 0 && ANEW.has(topicOf(s.ti)!.id)) && !AFTER_ALL.test(bareText(this._text))) return false;
    this._act([b], { ...r, wish: 'team', sure: 2, follow: true }, now);
    return true;
  }
  wanna(now: number): void {
    if (now < this._wannaLook || S.wanna < 0) return;
    this._wannaLook = now + BCS.WANNA_LOOK;
    if (this._wannaAt === 0) this._wannaAt = now + BCS.WANNA_FIRST;
    const h = this.h;
    if (now < this._wannaAt || !mindReady() || this.busy || now - this._withAt < BCS.WANNA_TALKED || h._bcScene() || h._btFriends() > 0) return;
    const L: BtBody[] = [];
    h._btHear(L);
    const b = L.some((x) => x.foe) ? undefined : L.find((x) => this._would(x, now));
    if (b === undefined) { this._wannaId = ''; return; }
    if (b.e.id !== this._wannaId) { this._wannaId = b.e.id; this._wannaFrom = now; return; }
    if (now - this._wannaFrom < BCS.WANNA_BESIDE || !this.tells(b.e, S.wanna, this._state(b, S.wanna, null), null, now, 0)) return;
    const m = this._of(b.e.id);
    m.ask = 'pal'; m.askAt = now; m.askUntil = this.dir.due + BC.ASK_WAIT; m.wanna = true;
    h._btDo(b.e, DO.STAY, m.askUntil);
    this._wannaAt = now + (BCS.WANNA_LO + (BCS.WANNA_HI - BCS.WANNA_LO) * hfHash(b.e.hf.seed, 0x7ea5, now | 0)) * 2 ** Math.min(this._wannaN++, 3);
  }
  private _would(b: BtBody, now: number): boolean {
    if (!b.near || b.tie !== TIE.FREE || b.pal || b.foe || (b.vs ?? '') !== '' || now - b.hitAt < BCS.WANNA_QUIET || now - b.hurtAt < BCS.WANNA_QUIET || this.dir.types(b.e.id)) return false;
    const m = this._memo.get(b.e.id), o = this._odds(b);
    if (m !== undefined && (m.wanna || m.team === 2 || m.peace === 2)) return false;
    if (o.job !== 0 || o.busy !== 0 || o.waits || o.safe || o.off || o.spin || o.grudge || o.fight) return false;
    return hfHash(b.e.hf.seed, 0x7ea4, (now / 60000) | 0) < teamOdds(o.his, o.its, lean(o.trust, o.helps, o.aggression), 0, false) * (o.dread ? ODDS.DREAD_ASKS : 1);
  }

  private _act(M: BtBody[], r: Reading, now: number, tgt: EnemyTank | null = null): void {
    if (M.length === 0) return;
    if (this._spam(M[0], r, now)) return;
    if (SMALL_FIX.R1277PB !== 0) {
      for (const b of M) { const m = this._memo.get(b.e.id); if (m !== undefined) m.ask = ''; }
      if (M.length === 1 && r.to.length === 0 && (r.wish === 'team' || r.wish === 'peace' || r.wish === 'come' || r.wish === 'help')) { this._tookId = M[0].e.id; this._tookAt = now; this._tookWish = r.wish; this._tookFollow = r.follow; }
    }
    if (r.sure === 1 && !(SMALL_FIX.R1277PA !== 0 && M[0].pal && r.wish !== 'provoke' && r.wish !== 'keepup')) {
      if (r.wish === 'peace' || r.wish === 'team') { if (M[0].tie === TIE.FREE || (r.wish === 'team' && M[0].kin === true)) this._ask(M[0], this._of(M[0].e.id), r.wish, now); else this._unclear(M[0], now); return; }
      if (r.wish === 'provoke' || r.wish === 'leave' || r.wish === 'keepup' || !M[0].pal) { this._unclear(M[0], now); return; }
    }
    const A: BtAns[] = [];
    let rolls = 0;
    for (const b of M) {
      const before = this.h._btFriends();
      A.push(this._answer(b, r, now, rolls, tgt));
      this._of(b.e.id).did = r.wish;
      if (before > 0) rolls++;
    }
    let after = 0, no = 0;
    const most = A.some((x) => x.yes) ? 1 : 2;
    for (let i = 0; i < M.length; i++) if (A[i].yes) { this._answered(M[i], A[i], now, after); after += BC.YES_STEP; }
    for (let i = 0; i < M.length; i++) if (!A[i].yes && no < most) { no++; this._answered(M[i], A[i], now, after); after += BC.ALL_STEP_LO + (BC.ALL_STEP_HI - BC.ALL_STEP_LO) * hfHash(M[i].e.hf.seed, 0x3a11, now | 0); }
  }
  private _answered(b: BtBody, a: BtAns, now: number, after: number): void {
    if (a.ti < 0) return;
    this._say(b, a.ti, a.have, a.facts, now, after);
    if (a.ask !== '') { const m = this._of(b.e.id); m.ask = a.ask; m.askAt = now; m.askUntil = now + BC.ASK_WAIT; }
  }
  private _odds(b: BtBody): BtOdds { this.h._btOdds(b.e, this._o); return this._o; }
  private _free(b: BtBody): boolean { this.h._btOdds(b.e, this._o2); return this._o2.job === 0; }

  private _answer(b: BtBody, r: Reading, now: number, rolls: number, tgt: EnemyTank | null): BtAns {
    const W = r.wish, o = this._odds(b), mate = b.tie === TIE.MATE, kin = b.kin === true;
    if (W === 'peace' && (b.pal || mate) && S.calm >= 0 && mindReady() && CALM.test(r.plain) && now - b.hurtAt >= BC.JUST_HIT) return ans(S.calm, 0, null, true);
    if (b.pal) {
      switch (W) {
        case 'leave': {
          if (o.stay) return ans(T.stay);
          const k = SMALL_FIX.R1277PA !== 0 ? saysTo(r.plain) : SAYS.AWAY;
          if (k === SAYS.BYE && mindReady() && bits(T.cya, 'pal') !== 0) return { ...this._part(b, now, T.cya), have: bits(T.cya, 'pal') };
          return k === SAYS.AWAY || k === SAYS.BYE ? this._part(b, now, T.byeSent) : ans(T.askLeave, 0, null, false, 'leave');
        }
        case 'come': return this._told(b, DO.COME, 'come', now);
        case 'move': return this._told(b, DO.MOVE, 'move', now);
        case 'wait': if (S.order >= 0 && mindReady() && saysTo(r.plain) === SAYS.GOTO) return ans(S.order, bits(S.order, 'pal')); beginChat(this.co, this, b.e, now, false); return this._told(b, DO.WAIT, 'wait', now);
        case 'stop': return now - b.hurtAt < BC.JUST_HIT ? ans(T.sorry, 0, null, true) : this._told(b, DO.WAIT, 'wait', now);
        case 'help': case 'attack': {
          if (tgt !== null && W === 'attack' && S.ofUs >= 0 && mindReady() && tgt.hf.bcPal === 1) return ans(S.ofUs, 0, { x: this.h._bcNameOf(tgt.id) });
          const a = this._told(b, DO.HELP, o.fight || tgt !== null ? 'help' : 'come', now, tgt);
          if (W === 'help' || tgt !== null || !mindReady() || S.killWho < 0 || ANYONE.test(r.plain)) return a;
          this._of(b.e.id).who = now + BC.ASK_WAIT;
          return o.fight ? a : ans(S.killWho, 0, null, true);
        }
        case 'provoke': if (this._duels()) return ans(S.duel, bits(S.duel, 'pal'), null, true); return this._joke(b, now, o);
        case 'peace':
          if (now - b.hurtAt >= BC.JUST_HIT && mindReady() && CEASE.test(r.plain)) {
            if (b.e.aiState !== 'attacking' || S.cease < 0) return ans(S.stopWhat, bits(S.stopWhat, 'shoot'));
            this.h._btDo(b.e, DO.LET, now + BCS.LET_FRIEND, null);
            return ans(S.cease, 0, null, true);
          }
          return ans(now - b.hurtAt < BC.JUST_HIT ? T.sorry : T.alreadyTeam, 0, null, true);
        case 'team':
          if (S.letsGo >= 0 && mindReady() && LETS.test(r.plain)) { this.h._btDo(b.e, DO.COME, now + BC.MOVE_FOR, null); return ans(S.letsGo, this._state(b, S.letsGo, null), null, true); }
          if (r.follow) return this._told(b, DO.COME, 'come', now);
          return ans(T.alreadyTeam, 0, null, true);
        case 'keepup': return ans(T.keepup, 0, null, true);
        default: return ans(T.alreadyTeam, 0, null, true);
      }
    }
    const stays = stayOf(this.co, b.e.id);
    if (stays !== undefined) {
      if (W === 'leave') { free(this.co, this, b.e); return ans(mindReady() ? S.end : T.byeSent); }
      if (W === 'wait') { beginChat(this.co, this, b.e, now, true); return mindReady() ? ans(S.start, 0, null, true) : ans(T.ok, bits(T.ok, 'wait'), null, true); }
      if (W === 'come' || W === 'move') return this._told(b, W === 'come' ? DO.COME : DO.MOVE, W, now);
      if (W === 'provoke' && !r.rude && saysTo(r.plain) === SAYS.COMEON) return this._told(b, DO.COME, 'come', now);
      if (W === 'provoke' && !mate) free(this.co, this, b.e);
    }
    if ((b.tie === TIE.FREE || kin) && !b.foe && !o.grudge && mindReady() && now - this._of(b.e.id).sentAt < BCS.BACK_FOR && (W === 'come' || W === 'wait' || W === 'team' || W === 'help' || W === 'peace' || W === 'keepup')) {
      const m = this._of(b.e.id);
      m.team = 1; m.teamAt = now; m.sentAt = -1e9; m.left = '';
      this.h._btDo(b.e, DO.PAL, 0);
      return W === 'come' || W === 'wait' || W === 'help' ? this._told(b, W === 'wait' ? DO.WAIT : W === 'help' ? DO.HELP : DO.COME, W, now, tgt) : ans(T.teamYes, 0, null, true);
    }
    if (W === 'come' && b.foe && b.tie === TIE.FREE && !r.please && S.duel >= 0 && mindReady()) return ans(S.duel, bits(S.duel, 'come'));
    switch (W) {
      case 'peace': return this._peace(b, r, o, now, T.peaceYes);
      case 'leave': case 'move': return this._off(b, r, o, now);
      case 'keepup': { const a = this._peace(b, r, o, now, T.keepup); return (a.ti === T.peaceNo || a.ti === T.again) && mindReady() && S.noFollow >= 0 ? ans(S.noFollow) : a; }
      case 'team': case 'come': case 'help': {
        const plan = W === 'help' && mate && mindReady() && S.backup >= 0;
        if (plan && !kin) return ans(S.backup, bits(S.backup, this._fights(b, o) ? 'fight' : 'mate'));
        const a = this._team(b, W === 'team' ? r.follow : true, o, now, rolls);
        if (plan && !a.yes) return ans(S.backup, bits(S.backup, this._fights(b, o) ? 'fight' : 'mate'));
        if (a.yes && W === 'help') this.h._btDo(b.e, DO.HELP, now + BC.HELP_FOR, tgt);
        if (W === 'team' || !mindReady()) return a;
        if (a.ti === T.teamYes) return { ...a, ti: T.ok, have: bits(T.ok, W) };
        const no = a.ti !== T.meh && a.ti !== T.again ? -1 : W === 'help' ? S.noHelp : S.noCome;
        return no >= 0 ? { ...a, ti: no } : a;
      }
      case 'wait': {
        if (!b.foe) return this._waits(b, o, now);
        const a = this._peace(b, r, o, now, T.peaceYes), w = a.yes && mindReady() ? this._waits(b, this._odds(b), now, true) : a;
        return w.yes ? w : a.ti === T.peaceNo && mindReady() ? ans(S.waitNo, this._state(b, S.waitNo, null)) : a;
      }
      case 'stop': return b.foe ? this._peace(b, r, o, now, T.peaceYes) : mindReady() && S.stopWhat >= 0 ? ans(S.stopWhat, mate ? bits(S.stopWhat, 'mate') : 0) : ans(T.called);
      case 'attack': if (mate && mindReady() && S.ball >= 0 && tgt === null && this.h._bsMode() === 'soccer') return ans(S.ball, this._state(b, S.ball, null));
        return mate && mindReady() && S.mateKill >= 0 ? ans(S.mateKill, this._fights(b, o) ? bits(S.mateKill, 'fight') : 0) : mate ? ans(T.sameTeam, bits(T.sameTeam, this._fights(b, o) ? 'fight' : 'follow'))
        : mindReady() && S.killHim >= 0 && (tgt !== null || THAT_ONE.test(r.plain)) ? this._notHis(b, tgt) : ans(this._lost(b, now));
      case 'provoke': {
        if (o.safe) return ans(T.noFight);
        if (this._duels()) {
          const is = (w: string): BtAns => ans(S.duel, w === '' ? 0 : bits(S.duel, w));
          if (mate) return is('mate');
          if (b.foe) return is('foe');
          if ((b.hp ?? 1) < BC.LOW_HP) return is('low');
          if (b.calm && hfHash(b.e.hf.seed, 0x1f5a, now | 0) >= ODDS.INSULT) return is('');
          if (b.calm) { this.h._btDo(b.e, DO.WARY, 0); this._of(b.e.id).peace = 0; }
          const m = this._of(b.e.id), k = m.ti === S.duel && (m.have & bits(S.duel, 'yes')) !== 0 && now - m.saidAt < MT.WHY ? T.mad : this._moodOf(b, o, now);
          return k === T.mad ? is('yes') : k === T.scared ? ans(k) : is('');
        }
        if (mate) return ans(T.whatever);
        if (b.calm && hfHash(b.e.hf.seed, 0x1f5a, now | 0) >= ODDS.INSULT) return ans(T.whatever);
        if (b.calm) { this.h._btDo(b.e, DO.WARY, 0); this._of(b.e.id).peace = 0; }
        return ans(this._moodOf(b, o, now));
      }
    }
    return ans(-1);
  }

  private _fights(b: BtBody, o: BtOdds): boolean { return b.e.aiState === 'attacking' && o.busy === 2; }
  private _duels(): boolean { return mindReady() && S.duel >= 0 && duels(bareText(this._text)); }
  private _waits(b: BtBody, o: BtOdds, now: number, peace = false): BtAns {
    const m = this._of(b.e.id), st = b.e.aiState, mate = b.tie === TIE.MATE;
    if (m.wait !== 2 || now - m.waitAt >= BCS.NO_HOLD) {
      const busy = o.busy !== 0 || o.job !== 0 || o.waits || (!peace && (st === 'fleeing' || st === 'attacking'));
      const p = (b.tie !== TIE.FREE && !mate) || (o.spin && !mate) ? 0 : busy ? BCS.YES_BUSY : o.dread ? BCS.YES_DREAD : BCS.YES_LO + ((BCS.YES_HI - BCS.YES_LO) * (o.trust + o.helps)) / 2 + (mate ? BCS.YES_MATE : 0);
      m.waitAt = now;
      if (hfHash(b.e.hf.seed, 0x3a17, now | 0) < p) { m.wait = 1; beginChat(this.co, this, b.e, now, true); return mindReady() ? ans(S.waitYes, 0, null, true) : ans(T.ok, bits(T.ok, 'wait'), null, true); }
      m.wait = 2;
    }
    return mindReady() ? ans(S.waitNo, this._state(b, S.waitNo, null)) : ans(T.meh);
  }

  private _off(b: BtBody, r: Reading, o: BtOdds, now: number): BtAns {
    const away = r.wish === 'leave', yes = away ? S.gone : S.makeWay, no = away ? S.stays : S.noMove;
    if (!mindReady() || yes < 0) return this._peace(b, r, o, now, T.peaceYes);
    if (b.tie === TIE.MATE) return ans(yes, bits(yes, 'mate'));
    const a = o.safe ? ans(yes) : this._peace(b, r, o, now, T.peaceYes);
    if (a.ti === yes || a.ti === T.peaceYes || a.ti === T.alreadyPeace) { this.h._btDo(b.e, DO.AVOID, now + BC.AVOID); return ans(yes, 0, null, true); }
    return a.ti === T.peaceNo || a.ti === T.again ? ans(no) : a;
  }

  private _peace(b: BtBody, r: Reading, o: BtOdds, now: number, yes: number): BtAns {
    const m = this._of(b.e.id);
    if (o.safe) return ans(T.noFight);
    if (b.tie === TIE.MATE) return ans(T.sameTeam, bits(T.sameTeam, 'team'));
    if (b.tie !== TIE.FREE) return ans(b.tie === TIE.SOLO ? T.onlyOne : T.otherTeam);
    if (b.calm && !b.foe) { const no = SMALL_FIX.R1277PB !== 0 && (m.peace === 2 || (m.peace !== 1 && mindReady())); this._grant(b, m, now); return ans(yes === T.keepup || no ? yes : T.alreadyPeace, 0, null, true); }
    if (o.spin) { this.h._btDo(b.e, DO.AVOID, now + BC.AVOID); return ans(T.spin, bits(T.spin, 'ask')); }
    if (m.peace === 2 && now - m.peaceAt < BC.PEACE_HOLD) return ans(T.again);
    const p = o.off || (o.dread && o.bold) ? 0 : peaceOdds(o.trust, o.aggression, o.rel, r.please || o.hisHp < BC.LOW_HP, o.wag, o.grudge);
    if (hfHash(b.e.hf.seed, 0x5eac, now | 0) < p) { this._grant(b, m, now); return ans(yes, 0, null, true); }
    m.peace = 2; m.peaceAt = now;
    return ans(T.peaceNo);
  }
  private _grant(b: BtBody, m: BtMemo, now: number): void { m.peace = 1; m.peaceAt = now; this.h._btDo(b.e, DO.PEACE, 0); }

  private _team(b: BtBody, follow: boolean, o: BtOdds, now: number, rolls: number): BtAns {
    const m = this._of(b.e.id), kin = b.kin === true, same = b.tie === TIE.MATE ? ans(T.sameTeam, bits(T.sameTeam, !follow ? 'team' : this._fights(b, o) ? 'fight' : 'follow')) : null;
    if (same !== null && !kin) return same;
    if (b.tie === TIE.FOE) return ans(T.otherTeam);
    if (b.tie === TIE.SOLO) return ans(T.onlyOne);
    if (b.tie === TIE.GROUP) return ans(T.group);
    if (o.spin && !kin) { this.h._btDo(b.e, DO.AVOID, now + BC.AVOID); return ans(T.spin, bits(T.spin, 'ask')); }
    if (m.wanna && !b.foe && !o.grudge && m.team !== 1 && now - m.askAt < BCS.WANNA_STANDS && mindReady()) { m.team = 1; m.teamAt = now; this._wannaN = 0; this.h._btDo(b.e, DO.PAL, 0); return ans(S.wannaYes, 0, null, true); }
    if (m.team === 2 && now - m.teamAt < BC.WISH_HOLD) return same ?? ans(T.again);
    if (o.off) { m.team = 2; m.teamAt = now; return same ?? ans(T.meh); }
    const friends = this.h._btFriends(), l = lean(o.trust, o.helps, o.aggression) + (o.busy === 1 ? 0.4 : o.busy === 2 ? -0.3 : 0);
    let p = teamOdds(o.his, o.its, l, friends, o.dread);
    if (o.grudge) p *= ODDS.GRUDGE;
    if (friends > 0 && (rolls >= 2 || (friends > 1 && now < this._fullUntil))) p = 0;
    if (hfHash(b.e.hf.seed, 0x7ea3, now | 0) < p) {
      m.team = 1; m.teamAt = now;
      this.h._btDo(b.e, DO.PAL, 0);
      return ans(o.waits ? T.onesec : T.teamYes, 0, null, true);
    }
    if (friends > 1 && now >= this._fullUntil) this._fullUntil = now + (friends > 2 ? BC.FULL_FOUR : BC.FULL_THREE);
    if (same !== null) { m.team = 2; m.teamAt = now; return same; }
    if (o.busy !== 0 && !o.dread) return ans(T.busy, bits(T.busy, o.busy === 1 ? 'flee' : 'fight'));
    m.team = 2; m.teamAt = now;
    if (o.dread) return ans(o.his < o.its && !o.grudge ? T.dread : T.trust);
    if (o.grudge) return ans(T.trust);
    if (friends > 0 && teamOdds(o.his, o.its, l, 0, false) >= 0.35) return ans(T.full, SMALL_FIX.R1277PD !== 0 && friends === 1 ? bits(T.full, 'one') : 0, { n: String(friends) });
    if (o.his < 0.6 * o.its && o.big !== true) return ans(T.weak);
    return ans(o.trust < 0.4 || o.rel > 1.3 ? T.trust : T.meh);
  }

  private _told(b: BtBody, what: number, word: string, now: number, tgt: EnemyTank | null = null): BtAns {
    this.h._btDo(b.e, what, now + (what === DO.WAIT ? BC.WAIT_FOR : what === DO.HELP ? BC.HELP_FOR : BC.MOVE_FOR), tgt);
    return ans(T.ok, bits(T.ok, word), null, true);
  }
  private _part(b: BtBody, now: number, ti: number): BtAns {
    const m = this._of(b.e.id);
    m.team = 0; m.peace = 1; m.peaceAt = now;
    this.h._btDo(b.e, DO.PART, 0);
    if (ti !== T.byeLeave) { m.sentAt = now; m.left = 'bye'; }
    return ans(ti);
  }
  private _joke(b: BtBody, now: number, o: BtOdds): BtAns {
    const m = this._of(b.e.id);
    m.rude = now - m.rudeAt < BC.JOKES ? m.rude + 1 : 1; m.rudeAt = now;
    if (m.rude > 2 && !o.stay) { m.rude = 0; return this._part(b, now, T.byeLeave); }
    return ans(hfHash(b.e.hf.seed, 0x90ce, now | 0) < 0.5 ? T.laugh : T.whatever);
  }
  private _moodOf(b: BtBody, o: BtOdds, now: number): number {
    const k = insultMood(o.courage, o.aggression, o.rel, hfHash(b.e.hf.seed, 0x4bad, now | 0));
    if (k === MOOD.MAD) this.h._btDo(b.e, DO.ANGRY, now + BC.ANGRY_FOR);
    else if (k === MOOD.SCARED) this.h._btDo(b.e, DO.SCARE, now + BC.SCARED_FOR);
    return k === MOOD.MAD ? T.mad : k === MOOD.SCARED ? T.scared : T.whatever;
  }
  private _mood(b: BtBody, o: BtOdds, now: number, after: number): void { this._say(b, this._moodOf(b, o, now), 0, null, now, after); }

  private _small(L: BtBody[], r: Reading, caught: boolean, now: number): void {
    const W = r.wish, pals = L.filter((b) => b.pal), wise = mindReady();
    if (SMALL_FIX.R1277PF !== 0 && ((W === 'why' && (!wise || bareWhy(r.plain))) || whyNot(r.plain)) && this._whyAgain(L, r, now)) return;
    if (W === 'yes' || W === 'no' || W === 'you' || W === 'all' || W === 'nobody') return;
    if (W === 'none' || r.sure === 0 || (wise && W === 'question')) { if (!caught) this._huh(L, r, now); return; }
    if (NEAR_ONLY.has(W) && this._near(L, r, now) === null) return;
    let b = this._one(L, r, now);
    if (W === 'bye' && r.to.length === 0 && pals.length > 0 && (this._talker(L, now)?.pal ?? true)) { this._act(pals, { ...r, wish: 'leave' }, now); return; }
    if (W === 'sorry' && r.to.length === 0) { let at = now - BC.SORRY_FOR; for (const x of L) if (x.hitAt > at) { at = x.hitAt; b = x; } }
    if (W === 'why' && r.to.length === 0) b = (KILLED.test(r.plain) ? L.find((x) => this._slew(x, now)) : undefined) ?? L.find((x) => x.foe) ?? this._hitHim(L, now) ?? b;
    if (this._spam(b, r, now)) return;
    const m = this._of(b.e.id), hurt = now - b.hurtAt < BC.JUST_HIT;
    switch (W) {
      case 'hello': {
        if (LUCK.test(r.plain) && this._luck(L, r, b, now)) return;
        const M = r.to.length > 0 ? r.to.map((i) => L[i]) : r.all ? this._pool(L).slice(0, BC.ALL_SPEAK) : [b];
        if (r.to.length === 0 && !r.all) { const o = this._pool(L).find((x) => x !== b && now - this._of(x.e.id).helloAt > BC.HELLO_AGAIN); if (o !== undefined && hfHash(o.e.hf.seed, 0x4e11, now | 0) < 0.4) M.unshift(o); }
        let after = 0;
        for (const x of M) {
          const k = this._of(x.e.id), known = now - k.helloAt < BC.HELLO_AGAIN;
          k.helloAt = now;
          this._say(x, !known ? T.hello : wise && S.hiAgain >= 0 ? S.hiAgain : T.called, known ? 0 : this._state(x, T.hello, null), null, now, after); after += BC.ALL_STEP_LO;
        }
        this._withId = b.e.id;
        return;
      }
      case 'name':
        if (r.to.length === 0 && wise && S.knowHim >= 0 && ghostOf(this._text) !== '') { this._tell(b, S.knowHim, now, r, L); return; }
        this._say(b, T.called, 0, null, now, 0); this._callId = b.e.id; this._callAt = now; this.h._btDo(b.e, DO.STAY, now + BC.ASK_WAIT / 2); return;
      case 'again':
        if (m.ti >= 0 && now - m.saidAt < BC.ASK_WAIT) { if (!this._again(b, m, now)) this._say(b, m.ti, m.have, m.facts, now, 0); }
        else this._say(b, wise && S.saidNothing >= 0 && now - this.dir.mind(b.e).last > MT.HURT ? S.saidNothing : T.called, 0, null, now, 0);
        return;
      case 'thanks': case 'praise': {
        if (W === 'praise' && S.cool >= 0 && wise && BARE.test(r.plain) && !b.foe && !hurt && now - b.hitAt > MT.HURT) { this._scene(L, { r, ti: S.cool, p: 1 }, now); return; }
        const t = W === 'thanks' ? T.welcome : T.gg; if (hurt) this._say(b, T.sorry, 0, null, now, 0); else this._say(b, t, this._state(b, t, null), null, now, 0); return; }
      case 'sorry': {
        if (b.pal) { this.h._btDo(b.e, DO.SORRY, 0); this._say(b, T.itsok, this._state(b, T.itsok, null), null, now, 0); return; }
        if (b.foe) {
          const a = this._peace(b, r, this._odds(b), now, T.itsok), late = bits(T.itsok, 'foe');
          this._answered(b, wise && a.ti === T.peaceNo && late !== 0 && this.dir.can(T.itsok, late, null) ? ans(T.itsok, late) : a, now, 0); return;
        }
        this._say(b, T.itsok, this._state(b, T.itsok, null), null, now, 0); return;
      }
      case 'laugh': if (now - this._laughAt >= BC.LAUGH_GAP) { this._laughAt = now; this._say(b, T.laugh, 0, null, now, 0); } return;
      case 'bye': free(this.co, this, b.e); this._say(b, T.cya, this._state(b, T.cya, null), null, now, 0); return;
      case 'howareyou': this._say(b, T.howareyou, this._state(b, T.howareyou, null), null, now, 0); return;
      case 'doing': this._say(b, T.doing, this._state(b, T.doing, null), null, now, 0); return;
      case 'why': {
        const slew = this._slew(b, now) && (!b.foe || KILLED.test(r.plain)) ? bits(T.why, 'slew') : 0;
        if (slew !== 0 && this.dir.can(T.why, slew, null)) { this._say(b, T.why, slew, null, now, 0); return; }
        const never = !b.foe && now - b.hurtAt > MT.HURT, none = bits(T.why, 'none');
        if (never && bareWhy(r.plain) && SMALL_FIX.R1277PF !== 0) { if (!wise) this._say(b, T.dunno, 0, null, now, 0); else if (!this._half(b, r, now)) this._unclear(b, now); return; }
        this._say(b, T.why, never && none !== 0 && this.dir.can(T.why, none, null) ? none : this._state(b, T.why, null), null, now, 0);
        return;
      }
      case 'areyoubot': this._say(b, T.areyoubot, 0, null, now, 0); return;
      case 'question': if (!caught) this._say(b, mindComing() ? T.what : T.dunno, 0, null, now, 0); return;
    }
  }
  private _again(b: BtBody, m: BtMemo, now: number): boolean {
    const { ti, have, facts, plain, words } = m;
    if (S.toldYou < 0 || !mindReady() || plain === '' || (!ONCE.has(topicOf(ti)!.id) && sameOf(b.e.displayName || b.e.id, topicOf(ti)!.id, facts?.x ?? '') < 0)) return false;
    this._on = true;
    if (!this._say(b, S.toldYou, bits(S.toldYou, 'again'), { said: plain }, now, 0)) return false;
    this._stays(m, ti, have, facts, plain, words, now);
    return true;
  }
  private _stays(m: BtMemo, ti: number, have: number, facts: BcFacts | null, plain: string, words: string, now: number): void { this._keep(m, ti, have, facts, now); m.plain = plain; m.words = words; const id = topicOf(ti)!.id; m.up = m.up.filter((u) => u !== id); }
  private _state(b: BtBody, ti: number, facts: BcFacts | null): number {
    const has = topicOf(ti)?.cases, st = b.e.aiState;
    if (has === undefined || SMALL_FIX.R1277PE === 0) return 0;
    const is = (w: string): number => { const k = has.includes(w) ? bits(ti, w) : 0; return k !== 0 && this.dir.can(ti, k, facts) ? k : 0; };
    return (b.foe && !b.pal && !(IDLE.test(topicOf(ti)!.id) && this._holds(b, this.h._bcNow())) ? is('foe') : 0) || (st === 'fleeing' ? is('run') : 0) || (st === 'attacking' && has.includes('fight') && this._odds(b).busy === 2 ? is('fight') : 0) || ((b.hp ?? 1) < BC.LOW_HP ? is('low') : 0) ||
      (st === 'targeting_shapes' ? is('farm') : 0) || (b.pal ? is('pal') : 0) || (b.tie === TIE.MATE ? is('mate') : b.tie === TIE.FOE ? is('enemy') : 0) || (b.calm && !b.pal ? is('calm') : 0);
  }
  private _luck(L: BtBody[], r: Reading, b: BtBody, now: number): boolean {
    if (!L.some((x) => x.tie === TIE.MATE)) return false;
    const mates = this._pool(L).filter((x) => x.tie === TIE.MATE), M = r.to.length > 0 ? r.to.map((i) => L[i]) : mates.length > 0 ? mates.slice(0, BC.ALL_SPEAK) : [b];
    let after = 0;
    for (const x of M) { this._say(x, x.tie === TIE.MATE ? T.luckBack : T.hello, 0, null, now, after); after += BC.ALL_STEP_HI; }
    this._withId = b.e.id;
    return true;
  }
  private _hitHim(L: BtBody[], now: number): BtBody | null { let b: BtBody | null = null, at = now - MT.HURT; for (const x of L) if (x.hurtAt > at) { at = x.hurtAt; b = x; } return b ?? L.find((x) => this._slew(x, now)) ?? null; }
  private _slew(b: BtBody, now: number): boolean { return this._killId === b.e.id && now - this._killAt < BCS.SLEW; }
  private _whyAgain(L: BtBody[], r: Reading, now: number): boolean {
    let b: BtBody | null = null, at = now - MT.WHY;
    for (const x of r.to.length > 0 ? r.to.map((i) => L[i]) : L) { const m = this._memo.get(x.e.id); if (m !== undefined && m.ti >= 0 && m.saidAt > at) { at = m.saidAt; b = x; } }
    if (b === null || L.some((x) => x.foe && x.hurtAt > at)) return false;
    const m = this._of(b.e.id), old = whyNot(r.plain) && m.no >= 0 && m.no !== m.ti && now - m.noAt < MT.WHY, up = !old && whyNot(r.plain) && bits(m.ti, 'why') === 0 && isNextOnly(topicOf(m.ti)?.id ?? '') ? m.up.map(placeOf).find((k) => k >= 0 && bits(k, 'why') !== 0) : undefined;
    const ti = old ? m.no : up ?? m.ti, facts = old || up !== undefined ? null : m.facts, why = bits(ti, 'why'), can = why !== 0 && this.dir.can(ti, why, facts);
    if (!can && !REFUSED.has(ti)) return false;
    if (!this._spam(b, r, now)) this._say(b, ti, can ? why : old ? 0 : m.have, facts, now, 0);
    return true;
  }

  private _scene(L: BtBody[], s: Said, now: number): void {
    const r = s.r;
    let ti = s.ti, id = topicOf(ti)!.id;
    if (id === 'he.afk' || id === 'hi.brb') { this._afk(L, r, ti, id, now); return; }
    if (id === 'hi.back' && this.co.afk !== 0) { const G = endGuard(this.co, this), g = L.find((x) => G.indexOf(x.e) >= 0); for (const e of G) this.dir.mute(e, now); if (g !== undefined) this._tell(g, ti, now, r, L); return; }
    if (id === 'hi.gl' && this._luck(L, r, L[0], now)) return;
    if (id === 'tm.hiteam') {
      const M = this._pool(L).filter((x) => x.tie === TIE.MATE).slice(0, BC.ALL_SPEAK);
      let after = 0;
      for (const x of M) { this._tell(x, ti, now, r, L, after); after += BC.ALL_STEP_HI; }
      if (M.length > 0) return;
    }
    if (id === 're.why' && this._whyAgain(L, r, now)) return;
    let b = this._speaker(L, r, id, now);
    this._callId = '';
    if (b === null) {
      const n = id === 're.more' && MORE_OF.test(bareText(this._text)) && bits(S.halfQ, 'moreof') !== 0 ? this._near(L, r, now) : null;
      if (n !== null && !this._spam(n, r, now)) this._say(n, S.halfQ, bits(S.halfQ, 'moreof'), null, now, 0);
      else if (n === null && ABOUT_THAT.has(id)) this._huh(L, r, now);
      return;
    }
    if (this._spam(b, r, now)) return;
    const m = this._of(b.e.id);
    if (ti === S.hisJoke) { this._end = null; const x = hisRiddle(this._text); if (x !== '' && this._say(b, ti, bits(ti, 'known'), { said: x }, now, 0)) return; }
    if (SHORT.has(id)) {
      if (m.short || hfHash(b.e.hf.seed, 0x5407, now | 0) >= SHORT_SHARE) { m.short = false; return; }
    }
    if (id === 'hi.please' && now - m.noAt < MT.WHY && m.no >= 0) { this._tell(b, ti, now, r, L, 0, 'again'); return; }
    if (id === 're.andyou') { const k = m.his < 0 ? undefined : YOU_TOO[topicOf(m.his)!.id]; if (k !== undefined && sceneAt(k) >= 0) { ti = sceneAt(k); id = k; } }
    else if (id === 're.more' && m.his >= 0 && sceneAt(NEXT[topicOf(m.his)!.id] ?? '') >= 0) { ti = s.ti = sceneAt(NEXT[topicOf(m.his)!.id]); id = topicOf(ti)!.id; }
    else if (id === 'fun.another' && m.fun >= 0) { ti = m.fun; id = topicOf(ti)!.id; }
    else if (id === 'fun.another' && bits(S.halfQ, 'moreof') !== 0 && MORE_OF.test(bareText(this._text))) { this._say(b, S.halfQ, bits(S.halfQ, 'moreof'), null, now, 0); return; }
    else if (id === 're.shush') this.dir.mute(b.e, now + BCS.MUTE);
    else if (id === 'hi.thankshelp' && now - b.hurtAt < BC.JUST_HIT) { this._say(b, T.sorry, 0, null, now, 0); return; }
    else if (SEES.has(id) && r.to.length === 0) {
      const first = b, f = topicOf(ti)!.facts ?? [];
      for (const x of [b, ...L.filter((o) => o !== first && o.near)].slice(0, 4)) { const own = resolve(this.h, id, f, this._knows(x, L, r, now)).own; if (own === 'yes' || (id === 'now.whosthat' && own !== 'none')) { b = x; break; } }
    }
    if (this._does(b, ti, id, r, L, now)) { this._of(b.e.id).his = s.ti; return; }
    const was = m.said;
    if (!this._tell(b, ti, now, r, L)) { if (this.dir.why === WHY.NO_LINE) this._unclear(b, now); return; }
    const n = this._of(b.e.id);
    n.his = s.ti; n.short = SHORT.has(id);
    this._learns(b, id, was);
    if (id === 'he.sad' || /^safe\.(?:hurt|trouble|danger)/.test(id)) for (const x of id === 'he.sad' ? [b] : L) if (x.tie === TIE.FREE && !x.pal && !this._odds(x).off) this._grant(x, this._of(x.e.id), now);
    if (r.all && r.to.length === 0 && /^(?:me|fav|now|hi|us|bot)\./.test(id)) { const first = b, o = this._pool(L).find((x) => x !== first); if (o !== undefined) this._tell(o, ti, now, r, L, BC.ALL_STEP_HI); }
    switch (id) {
      case 'hi.talk': if (!b.foe && (b.tie === TIE.FREE || b.tie === TIE.MATE) && b.e.aiState !== 'fleeing' && b.e.aiState !== 'attacking') beginChat(this.co, this, b.e, now, !b.pal); return;
      case 'hi.question': case 'hi.guess': case 'hi.look': this._callId = b.e.id; this._callAt = now; this.h._btDo(b.e, DO.STAY, now + BC.ASK_WAIT / 2); return;
      case 'war.leavehim': for (const x of L) if (x.pal) this._lets(x, L, r, now + BCS.LET_FRIEND); return;
      case 'war.letme': for (const x of L) if (x.pal || (x === b && x.tie === TIE.MATE)) this._lets(x, L, r, now + BCS.LET_KILL); return;
      case 'fun.guess': case 'fun.knock': this.asks(b.e, ti, now); return;
      case 'fun.joke': case 'fun.riddle': case 'fun.story': case 'fun.fact': {
        n.fun = ti;
        const e = endOf(this.dir.said);
        this._end = e === null ? null : { ...e, id: b.e.id, from: this.dir.due, until: this.dir.due + (e.riddle ? BCS.END_RIDDLE : BCS.END_JOKE), n: 0 };
        return;
      }
      case 're.notyou': this._withId = ''; this._lastId = ''; return;
      case 'us.waited': if (b.pal) { if (now < b.e.hf.bcStand) this.h._btDo(b.e, DO.COME, now + BC.MOVE_FOR); } else free(this.co, this, b.e); return;
    }
  }
  private _does(b: BtBody, ti: number, id: string, r: Reading, L: BtBody[], now: number): boolean {
    const m = this._of(b.e.id), free0 = b.tie === TIE.FREE && !b.pal, stays = stayOf(this.co, b.e.id) !== undefined, tell = (c = ''): boolean => this._tell(b, ti, now, r, L, 0, c);
    switch (id) {
      case 'us.askagain': {
        const W = m.did;
        if (m.no < 0 || now - m.noAt >= BCS.ASK_ANEW || W === '' || W === 'attack' || !WISH.has(W)) return false;
        this._answered(b, this._answer(b, { ...r, wish: W, sure: 2, follow: true }, now, 0, null), now, 0);
        return true;
      }
      case 'us.whynoteam': return m.no >= 0 && REFUSED.has(m.no) && now - m.noAt < MT.WHY && this._whyAgain([b], { ...r, to: [], about: [], plain: 'why not' }, now);
      case 'us.smalloffer': {
        if (!free0) return false;
        const a = this._peace(b, { ...r, please: true }, this._odds(b), now, T.peaceYes);
        if (a.ti === T.spin || a.ti === T.noFight) { this._answered(b, a, now, 0); return true; }
        return tell(a.yes ? 'yes' : 'no');
      }
      case 'us.distance': if (b.pal || stays) this.h._btDo(b.e, DO.MOVE, now + BC.MOVE_FOR, null); else if (free0 && !b.foe) this.h._btDo(b.e, DO.AVOID, now + BC.AVOID); return tell();
      case 'us.splitup': if (b.pal) this.h._btDo(b.e, DO.WAIT, now + BC.WAIT_FOR, null); else if (stays) free(this.co, this, b.e); return tell();
      case 'us.askme': {
        const Q = QUESTIONS.filter((q) => q !== 'hang.leader' && sceneAt(q) !== m.his), q = sceneAt(Q[Math.floor(hfHash(b.e.hf.seed, 0x5a21, now | 0) * Q.length)]);
        if (q < 0 || !this._say(b, q, 0, null, now, 0)) return false;
        this.asks(b.e, q, now);
        return true;
      }
    }
    return false;
  }
  private _learns(b: BtBody, id: string, was: string): void {
    let k = '', w = this._of(b.e.id).facts?.x ?? '';
    if (id === 'he.name') k = 'name';
    else if (id === 'he.from') k = 'home';
    else if (id === 'he.theirname') k = whoseName(this._text) || whoseName(was) || 'pet';
    else if (id === 'he.likes') { const t = hisThing(this._text); if (t !== null) [k, w] = t; }
    if (k === '' || w === '') return;
    const n = b.e.displayName || b.e.id, K = this._his.get(n) ?? {};
    K[k] = w;
    if (k !== 'name') K.last = w;
    this._his.set(n, K);
  }
  private _subject(m: BtMemo, now: number): string {
    if (m.ti >= 0 && now - m.saidAt < BCS.BACK_FOR) for (const id of [topicOf(m.ti)!.id, ...m.up]) { const k = placeOf(id), w = k < 0 ? '' : askName(k); if (w !== '') return w; }
    return '';
  }
  private _speaker(L: BtBody[], r: Reading, id: string, now: number): BtBody | null {
    if (r.to.length > 0) return L[r.to[0]];
    const after = AFTER.has(id), that = ABOUT_THAT.has(id) && !(id === 're.howknow' && ofMyName(this._text));
    if (after || that) { const b = this._talker(L, now); return b !== null && this._justSaid(b, now, that ? MT.WHY : MT.AFTER) >= 0 ? b : null; }
    const rest = r.about.length > 0 ? L.filter((_, i) => r.about.indexOf(i) < 0) : L, M = rest.length > 0 ? rest : L;
    if (id === 'war.youhitme' || id === 'us.betrayed') { const b = this._hitHim(M, now); if (b !== null) return b; }
    if (id === 'war.youkilledme') { const b = M.find((x) => x.e.id === this._killId); if (b !== undefined) return b; }
    const t = this._talker(M, now), side = TO_ENEMY.has(id) ? TIE.FOE : id.startsWith('tm.') ? TIE.MATE : -1;
    if (side >= 0 && t?.tie !== side) { const b = M.find((x) => x.tie === side && x.near) ?? M.find((x) => x.tie === side); if (b !== undefined) return b; }
    const pal = M.find((x) => x.pal && x.near), near = M.find((x) => x.near);
    if (t !== null) return TO_FRIEND.has(id) && !t.pal && t.tie !== TIE.MATE ? pal ?? t : t;
    if (isOpen(id)) return pal ?? near ?? null;
    if (AT_FOE.has(id)) { const b = M.find((x) => x.foe); if (b !== undefined) return b; }
    return pal ?? near ?? M.find((x) => x.pal) ?? M[0];
  }
  private _knows(b: BtBody, L: BtBody[], r: Reading, now: number): BsAsk {
    const m = this._of(b.e.id);
    let weak = '', low = 0.6;
    for (const x of L) if ((x.hp ?? 1) < low) { low = x.hp ?? 1; weak = x.e.id; }
    this.h._btOdds(b.e, this._o2);
    const fresh = m.ti >= 0 && now - m.saidAt < MT.WHY, co = this.co;
    return { last: fresh ? m.plain : '', lastId: fresh && m.have === 0 ? topicOf(m.ti)!.id : '', subject: this._subject(m, now), knows: this._his.get(b.e.displayName || b.e.id), hisHp: this._o2.hisHp,
      guarded: co.fought.length > 0 && co.guards.indexOf(b.e.id) >= 0 ? 'yes' : co.guards.indexOf(b.e.id) >= 0 ? 'none' : '', said: now - m.gaveAt >= MT.WHY || m.gave === 0 ? '' : m.gave === 1 ? 'yes' : 'no', left: b.pal ? '' : b.tie === TIE.MATE ? 'mate' : m.left === '' ? 'never' : m.left, pal: b.pal, told: fresh && TOLD.test(topicOf(m.ti)!.id),
      e: b.e, text: this._text, about: r.about.length > 0 || this._far === null ? r.about.map((i) => L[i].e.id) : [this._far.id], to: r.to.map((i) => L[i].e.id), rude: isRude, roll: (k) => hfHash(b.e.hf.seed, 0x61c0 + k, now | 0), hp: b.hp ?? 1, foe: b.vs ?? '', weak, hurt: b.foe || now - b.hurtAt < MT.HURT || this._slew(b, now), slew: this._killId === b.e.id && now - this._killAt < BCS.KILLER,
      killer: this._killId !== '' && now - this._killAt < BCS.KILLER ? sayName(this._killName) : '', victim: b.prey === undefined || b.prey === '' ? '' : sayName(b.prey), prev: now - m.saidAt < MT.WHY ? m.facts : null, it: this._it };
  }
  private _tell(b: BtBody, ti: number, now: number, r: Reading, L: BtBody[], after = 0, own = '', bare = false): boolean {
    if (ti < 0) return false;
    const q = this._knows(b, L, r, now);
    let tp = topicOf(ti)!, a = resolve(this.h, tp.id, tp.facts ?? [], q);
    if (a.to !== '' && sceneAt(a.to) >= 0) { ti = sceneAt(a.to); tp = topicOf(ti)!; a = resolve(this.h, tp.id, tp.facts ?? [], q); }
    const c = own !== '' ? own : a.own;
    let have = c === '' || bare ? 0 : bits(ti, c);
    if (have !== 0 && !this.dir.can(ti, have, a.facts)) have = 0;
    if (have === 0 && !bare) have = this._state(b, ti, a.facts);
    const same = sameOf(b.e.displayName || b.e.id, tp.id, a.facts.x ?? '', this._text), k = this._of(b.e.id), told = same < 0 ? undefined : k.told.filter((_, i) => now - k.toldAt[i] < BCS.TOLD_FOR);
    if (!this._say(b, ti, have, a.facts, now, after, { same, not: NOT.test(r.plain), told })) {
      if (this.dir.why !== WHY.TOLD || S.toldYou < 0) return false;
      const plain = this.dir.said;
      this._on = true;
      if (!this._say(b, S.toldYou, 0, { said: plain }, now, after)) return false;
      this._stays(k, ti, have, a.facts, plain, plain, now);
    } else if (same >= 0) { k.told.push(this.dir.said); k.toldAt.push(now); if (k.told.length > 6) { k.told.shift(); k.toldAt.shift(); } }
    if (a.of !== '') { const m = this._of(b.e.id); m.he = a.of; m.heAt = now; }
    return true;
  }

  private _asks(L: BtBody[], now: number): BtBody | null {
    let best: BtBody | null = null, at = -1e9;
    for (const b of L) { const m = this._memo.get(b.e.id); if (m !== undefined && m.q >= 0 && now >= m.qAt && now < m.qUntil && m.qAt > at) { at = m.qAt; best = b; } }
    return best;
  }
  private _chatted(L: BtBody[], s: Said, now: number): boolean {
    const b = this._asks(L, now), r = s.r;
    if (b === null || (r.to.length > 0 && L[r.to[0]] !== b)) return false;
    const m = this._of(b.e.id), q = m.q, tp = topicOf(q)!, n = r.plain === '' ? 0 : r.plain.split(' ').length, said = s.ti < 0 ? '' : topicOf(s.ti)!.id;
    if (tp.id === 'fun.knock' || q === S.knock2) {
      const next = q === S.knock2 ? S.knock3 : S.knock2;
      m.q = -1;
      if ((next === S.knock2 && n > 6) || !this._tell(b, next, now, r, L)) return false;
      if (next === S.knock2) this.asks(b.e, next, now);
      return true;
    }
    if (s.ti < 0 && WISH.has(r.wish) && r.sure === 2) return false;
    if (tp.id === 'fun.guess') {
      const d = /\d+/.exec(this._text), c = r.wish === 'yes' ? 'yes' : r.wish === 'no' ? 'no' : d !== null ? (d[0] === m.facts?.n ? 'yes' : 'no') : n <= 4 && !(s.p >= BCS.CLEAR && !SHORT.has(said)) ? 'any' : '';
      if (c === '') return false;
      m.q = -1;
      return this._tell(b, S.guessed, now, r, L, 0, c);
    }
    const c = answerOf(tp.id, tp.cases ?? [], r.wish === 'yes', r.wish === 'no', said, s.p, r.plain, r.wish === 'question' || r.wish === 'why' || /\?\s*$/.test(this._text));
    if (c === '') return false;
    m.q = -1; m.his = q;
    return this._tell(b, q, now, r, L, 0, c);
  }
  private _goesOn(L: BtBody[], r: Reading, now: number): Said | null {
    if (r.to.length > 0) return null;
    const b = this._talker(L, now), m = b === null ? undefined : this._memo.get(b.e.id), id = m === undefined || m.ti < 0 || now - m.saidAt > MT.WHY ? '' : goesOn(topicOf(m.ti)!.id, r.plain) || andThat(topicOf(m.ti)!.id, this._text), ti = id === '' ? -1 : sceneAt(id);
    return ti < 0 ? null : { r, ti, p: 1 };
  }
  private _backed(L: BtBody[], s: Said, now: number): Said {
    const r = s.r;
    if (s.ti >= 0 && s.ti === S.choice) {
      const t = this._talker(L, now), o = t === null ? undefined : this._memo.get(t.e.id), was = o !== undefined && o.back === S.choice && now - o.saidAt <= MT.WHY;
      if (was) o.back = -1;
      return was ? s : { r, ti: -1, p: 0 };
    }
    if (s.ti >= 0 && s.ti === S.howMe && S.cool >= 0 && r.to.length === 0 && BARE.test(r.plain)) {
      const t = this._talker(L, now), o = t === null ? undefined : this._memo.get(t.e.id);
      if (o !== undefined && o.ti >= 0 && o.back !== S.howMe && now - o.saidAt <= MT.WHY && topicOf(o.ti)!.id !== 'howareyou') return { r, ti: S.cool, p: 1 };
    }
    if (r.to.length > 0 || r.wish === 'question' || r.wish === 'why' || (s.ti < 0 ? (WISH.has(r.wish) || (OWN.has(r.wish) && !(r.wish === 'howareyou' && WELL.test(r.plain)))) && r.sure === 2 : s.p >= BCS.CLEAR && !SHORT.has(topicOf(s.ti)!.id)) || r.plain.split(' ').length > 6) return s;
    const b = this._talker(L, now), m = b === null ? undefined : this._memo.get(b.e.id);
    if (m === undefined || m.back < 0 || now - m.saidAt > MT.WHY) return s;
    const ti = m.back;
    m.back = -1;
    return { r, ti, p: 1 };
  }

  private _afk(L: BtBody[], r: Reading, ti: number, id: string, now: number): void {
    const W = L.filter((b) => !b.foe && (r.to.length === 0 || r.to.some((i) => L[i] === b)));
    const M = W.filter((b) => !b.pal && b.tie === TIE.MATE && b.e.aiState !== 'fleeing').map((b) => ({ b, job: this._odds(b).job })).filter((x) => x.job < 2).sort((x, y) => x.job - y.job);
    const G = W.filter((b) => b.pal).concat(M.map((x) => x.b)).slice(0, BCS.GUARDS);
    this._callId = '';
    if (G.length > 0) {
      if (this._spam(G[0], r, now)) return;
      beginGuard(this.co, this, G.map((b) => b.e), now);
      for (const b of G) this.dir.mute(b.e, now + BCS.GUARD_FOR);
      const two = G.length > 1 && (r.all || hfHash(G[0].e.hf.seed, 0x0afc, now | 0) < 0.4);
      let after = 0;
      for (const b of two ? G.slice(0, 2) : G.slice(0, 1)) { this._tell(b, id === 'hi.brb' ? ti : b.pal ? S.afkPal : S.afkMate, now, r, L, after); after += BC.ALL_STEP_HI; }
      return;
    }
    const b = this._speaker(L, r, id, now);
    if (b === null || this._spam(b, r, now)) return;
    if (b.foe && !this._holds(b, now)) { this._tell(b, S.afkFoe, now, r, L); return; }
    if (id === 'hi.brb' || b.tie === TIE.MATE) { this._tell(b, ti, now, r, L, 0, '', true); return; }
    const a = b.tie === TIE.FREE ? this._peace(b, { ...r, please: true }, this._odds(b), now, S.afkCalm) : null;
    this._tell(b, a !== null && a.yes ? S.afkCalm : S.afkNo, now, r, L);
  }

  tells(e: EnemyTank, ti: number, have: number, facts: BcFacts | null, now: number, after: number): boolean { return this._out(e, ti, have, facts, now, after, 0, null); }
  deed(e: EnemyTank, what: number, until: number): void { this.h._btDo(e, what, until); }
  asks(e: EnemyTank, ti: number, now: number, own = false): void { const m = this._of(e.id); m.q = ti; m.qAt = this.dir.due; m.qUntil = m.qAt + BCS.Q_WAIT; m.own = own ? m.qAt : 0; void now; }
  still(now: number): number { return this.h._btStill(now); }
  bot(id: string): EnemyTank | null { return this.h._bcBot(id); }
  leader(e: EnemyTank): string {
    const a = resolve(this.h, 'now.leader', ['top'], { e, text: '', about: [], rude: () => false, roll: () => 0, killer: '', victim: '', foe: '', hp: 1, weak: '', prev: null });
    return a.own === '' ? a.facts.top ?? '' : '';
  }

  private _unclear(b: BtBody, now: number): void {
    const ti = this._lost(b, now);
    if (ti < 0) return;
    this._say(b, ti, ti === T.whatHelp ? easy(b) : 0, null, now, 0);
    if (ti !== T.whatStop) this.h._btDo(b.e, DO.STAY, now + BC.ASK_WAIT / 2);
  }
  private _lost(b: BtBody, now: number): number {
    const m = this._of(b.e.id);
    if (now < m.quiet) return -1;
    m.lost = now - m.lostAt < BC.LOST_ROW ? m.lost + 1 : 1; m.lostAt = now;
    if (m.lost === 1) return T.what;
    if (m.lost === 2 && (b.tie !== TIE.FREE || b.pal)) return this.dir.can(T.whatHelp, easy(b), null) ? T.whatHelp : T.what;
    if (mindReady() && m.lost === 2 && !b.foe) return T.what;
    if (m.lost === 2) { m.ask = 'either'; m.askAt = now; m.askUntil = now + BC.ASK_WAIT; return T.whatHelp; }
    m.lost = 0; m.quiet = now + BC.UNCLEAR_QUIET;
    return T.whatStop;
  }
  private _spam(b: BtBody, r: Reading, now: number): boolean {
    const m = this._of(b.e.id);
    m.lineN = r.plain !== '' && r.plain === m.line && now - m.lineAt < BC.SPAM_MS ? m.lineN + 1 : 1;
    m.line = r.plain; m.lineAt = now;
    if (m.lineN === BC.SPAM_N) this._say(b, T.spam, 0, null, now, 0);
    return m.lineN >= BC.SPAM_N;
  }

  private _say(b: BtBody, ti: number, have: number, facts: BcFacts | null, now: number, after: number, how: BcHow | null = null): boolean {
    if (ti < 0) return false;
    if (ti === T.spin || ti === T.dread || ti === T.howareyou || ti === T.doing) facts = { ...facts, tank: this.h._bcTankOf(b.e.id) };
    const o = this._of(b.e.id), talk = now - o.saidAt < BC.LAST_WITH;
    if (now < o.own) { o.own = 0; this.dir.hush(b.e.id); if (o.q >= 0) { unasked(this.co, b.e.id, o.q); o.q = -1; } }
    if (!this._out(b.e, ti, have, facts, now, after, this._named ? MT.NAMED : 0, how)) return false;
    if (this._stands(b, this._named, now)) this.h._btDo(b.e, DO.STAY, this.dir.due + (talk ? BCS.LINGER : 500));
    if (!STAYS_ON.has(topicOf(ti)!.id)) { o.gave = REFUSED.has(ti) || NOES.has(ti) || (have & bits(ti, 'no')) !== 0 ? 2 : YESES.has(ti) || (have & bits(ti, 'yes')) !== 0 ? 1 : 0; o.gaveAt = now; }
    o.hum = false;
    if (ti !== T.what && ti !== T.whatHelp && ti !== T.whatStop && ti !== T.spam) { const m = this._of(b.e.id); m.lost = 0; }
    if (ti === T.whatHelp) this._of(b.e.id).swap = SMALL_FIX.R1277PB !== 0 && teamFirst(this.dir.last);
    this._of(b.e.id).short = false;
    if (this.by.indexOf(b.e.id) < 0) this.by.push(b.e.id);
    wordTo(this.co, this, b.e, now);
    return true;
  }
  private _holds(b: BtBody, now: number): boolean { const gone = now - this._of(b.e.id).stopAt; return b.tie === TIE.FREE && now - Math.max(b.hitAt, b.hurtAt) >= BCS.NO_HITS && (gone < BCS.STOP_FOR || gone >= BCS.STOP_GAP); }
  private _stands(b: BtBody, named: boolean, now: number): boolean {
    if (b.pal || b.tie !== TIE.FREE) return !b.pal && b.tie === TIE.MATE && this._free(b);
    if (!b.foe || named) return true;
    const m = this._of(b.e.id), gone = now - m.stopAt;
    if (now - Math.max(b.hitAt, b.hurtAt) < BCS.NO_HITS || (gone >= BCS.STOP_FOR && gone < BCS.STOP_GAP)) return false;
    if (gone >= BCS.STOP_GAP) m.stopAt = now;
    return true;
  }
  private _out(e: EnemyTank, ti: number, have: number, facts: BcFacts | null, now: number, after: number, late: number, how: BcHow | null): boolean {
    if (ti < 0 || !this.dir.offer(ti, e, BC_PLAYER, have, facts, ASK.ANSWER, after + this._thought, late, how)) return false;
    const m = this._of(e.id), id = topicOf(ti)!.id, k = askedBack(id, this.dir.last), said = how === null ? '' : this._text, it = itOf(id, this.dir.last, facts, said);
    const was = m.ti >= 0 && now - m.saidAt < MT.WHY ? topicOf(m.ti)!.id : '', on = was !== '' && was !== id && (this._on || isNextOnly(id) || STAYS_ON.has(id) || AFTER.has(id) || ABOUT_THAT.has(id) || remark(id));
    m.up = on ? [...(STAYS_ON.has(was) || AFTER.has(was) || remark(was) ? [] : [was]), ...m.up.filter((u) => u !== was && u !== id)].slice(0, 5) : was === id ? m.up : [];
    if (isNextOnly(id) && was !== '') facts = { ...m.facts, ...facts };
    this._keep(m, ti, have, facts, now);
    m.said = said; m.words = this.dir.last; m.plain = this.dir.said; m.goes = 0;
    if (it !== null) { m.it = it; m.itAt = now; }
    m.back = k === '' ? -1 : sceneAt(k);
    this._withId = e.id; this._withAt = now;
    return true;
  }
  private _keep(m: BtMemo, ti: number, have: number, facts: BcFacts | null, now: number): void { m.ti = ti; m.have = have; m.facts = facts; m.saidAt = now; const id = topicOf(ti)?.id ?? '', g = GRAVE.exec(id); if (g !== null) { if (id === g[0] || m.grave === '' || now - m.graveAt >= BCS.GRAVE_FOR) m.grave = g[0]; m.graveAt = now; } if (REFUSED.has(ti) || (NOES.has(ti) && have !== bits(ti, 'why'))) { m.no = ti; m.noAt = now; } }
}

function alike(a: string, b: string): boolean {
  const A = a.split(' '), B = b.split(' ');
  if ((A.includes('my') && B.includes('your')) || (A.includes('your') && B.includes('my'))) return false;
  const [x, y] = [A, B].map((L) => L.filter((w) => !SMALL_WORDS.has(w)));
  return x.length > 0 && y.length > 0 && (x.every((w) => y.includes(w)) || y.every((w) => x.includes(w)));
}
const easy = (b: BtBody): number => (b.pal || b.tie === TIE.MATE ? bits(T.whatHelp, 'mate') : b.tie !== TIE.FREE ? bits(T.whatHelp, 'enemy') : 0);
function ans(ti: number, have = 0, facts: BcFacts | null = null, yes = false, ask: BtMemo['ask'] = ''): BtAns { return { ti, have, facts, yes, ask }; }
