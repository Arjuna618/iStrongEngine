import type { BcFacts } from '../botChat';
import { homeAsks, kindOfTank, petAsks } from './facts';
import { wordsOf } from './features';
import { kindOf, named } from './lexicon';
import { meansOf } from './mind';

export type ItKind = '' | 'tank' | 'boss' | 'shape' | 'skill' | 'mode' | 'pet' | 'home' | 'name';
export interface It { kind: ItKind; word: string; asked: boolean }
export interface Whole { id: string; text: string }

const set = (s: string): ReadonlySet<string> => new Set(s.split(/\s+/));
const LIST: Readonly<Record<string, ItKind>> = { tank: 'tank', shape: 'shape', stat: 'skill', mode: 'mode' };
const THINGS = new Set(Object.keys(LIST)), TANK = new Set(['tank']), SHAPE = new Set(['shape']);
const SOMEBODY = /^(?:us\.|now\.|war\.(?!op$|weaktank$)|tm\.|he\.name$|hang\.)/;
const WORD_TOO = set('single hunter fighter carrier fork commander'), OF_TANKS = /^(?:how|fav)\./;
const FARM = set('how.level how.shapes how.nest how.shapehurt now.wherefood');
const BOSS = set('now.boss now.whereboss now.bosshard how.boss tm.teamboss run.boss hang.boss'), PET = set('me.pet me.petname me.petmore'), HOME = set('me.home me.fromx me.homelike me.city me.lang'), NAME = set('me.name me.namewhy me.nick war.nicename fun.sayname');
const NAMES = ['fav', 'tank', 'next', 'his', 'mode'] as const;

export function itOf(id: string, line: string, f: BcFacts | null, text: string): It | null {
  const is = (kind: ItKind, word: string, asked = true): It => ({ kind, word, asked });
  if (BOSS.has(id)) return is('boss', 'the boss');
  if (PET.has(id)) return is('pet', 'your pet');
  if (HOME.has(id)) return is('home', f?.home ?? '');
  if (NAME.has(id) && !/\bpets?\b/.test(line)) return is('name', 'your name');
  const x = f?.x ?? '';
  if (x !== '' && id === 'how.skillx') return is('skill', x);
  if (x !== '' && !SOMEBODY.test(id)) { const k = LIST[kindOf(x)] ?? (id.startsWith('how.') ? 'tank' : ''); if (k !== '') return is(k, x); }
  if (id === 'how.modex' || id === 'now.mode') return f?.mode === undefined || f.mode === '' ? null : is('mode', f.mode);
  if (id === 'us.letsgo' && wordsOf(text).includes('asgard')) return is('mode', 'asgard');
  if (f !== null) for (const n of NAMES) { const w = f[n]; if (w !== undefined && w !== '' && line.includes(`{${n}}`)) { const k = LIST[kindOf(w)] ?? (n === 'fav' ? '' : n === 'mode' ? 'mode' : 'tank'); if (k !== '') return is(k, w, false); } }
  if (FARM.has(id)) { const L = named(wordsOf(text), SHAPE); return is('shape', L.length > 0 ? L[L.length - 1].word : 'food', L.length > 0); }
  for (const t of [line.replace(/\{\w+\}/g, ' '), text]) { const L = named(wordsOf(t), THINGS).filter((n) => t === text || OF_TANKS.test(id) || !WORD_TOO.has(n.word)); if (L.length > 0 && L.every((n) => n.kind === L[0].kind)) return is(LIST[L[L.length - 1].kind], L[L.length - 1].word, false); }
  return null;
}

const IT = '(?:it|that|this|those|these|one|(?:that|this|the) (?:one|tank|class|thing|boss|shape|skill|stat|mode|pet|animal))';
const VERY = '(?:(?:any|really|very|that|a|actually|even|still|pretty|so|too|also|more|much|kinda|super|like) )*';
const GOOD = '(?:good|strong|op|overpowered|worth(?: it)?|fun|nice|ok|okay|weak|bad|hard|easy|better|best|the best|useful|useless|trash|powerful|great|cool|decent|solid|boring|annoying|underrated|overrated|important|necessary|needed|(?:a )?(?:good|bad|strong|weak) (?:one|tank|class|pick|choice|skill|stat|mode))';
const FOR = '(?: (?:to (?:play|use|learn|get|pick|max)|for (?:me|beginners?|noobs?|farming|ffa|new players|fighting|pvp|solo|teams?|xp)|in (?:ffa|team modes?|this mode|teams?|general|here)|at all|or (?:not|bad|trash|nah|weak|good|boring|hard)|early|late|solo|alone|enough|here))*';
const XP = '(?:xp|exp|score|points?)';
type Form = readonly [id: string, text: string, form: RegExp];
const form = (id: string, text: string, s: string): Form => [id, text, new RegExp(`^(?:${s.replace(/\bIT\b/g, IT)})$`)];
const ASKS: Readonly<Record<Exclude<ItKind, ''>, readonly Form[]>> = {
  tank: [
    form('how.goodtank', 'is X good', `(?:do you think |you think |i think |i heard |so )?(?:is|was|are) (?:IT|you think IT is) ${VERY}${GOOD}${FOR}|(?:do you think |you think |i heard )IT is ${VERY}${GOOD}${FOR}|(?:should|would|could) (?:i|you) (?:(?:really|also|now|rather|even|ever) )?(?:get|pick|take|play|use|go(?: for| with)?|try|choose|be) IT(?: or not| first| now)?|(?:is IT |IT is )?worth (?:it|IT|a try|playing|trying|getting|picking)|how (?:good|strong|bad|fun|hard|easy|useful) is IT|any good|good or (?:bad|not)|(?:do|would) you recommend IT|(?:is IT )?hard to (?:play|use|learn)`),
    form('how.counter', 'what beats X', `what (?:beats?|counters?|kills?|stops?|wins against|works against|is (?:good|strong|best|better|the best) against|do i (?:do|use|pick|take|play) against|should i (?:do|use|pick|take|play) against) IT|(?:how|can) (?:(?:do|can|could|should|to) )?(?:(?:i|you|we) )?(?:beat|kill|counter|win against|fight|stop|dodge|destroy|defend against|survive|play against|deal with) (?:against )?IT|(?:what|which) (?:tank|class) (?:beats?|counters?|is (?:good|best|strong) against|should i (?:use|pick|take|play) against) IT|(?:what is |does IT have )?(?:the |a |its |it )?(?:counter|weakness|weak spot|weak point|weak against)(?: (?:of|to) IT)?`),
    form('how.gettank', 'how do i get X', `(?:how|when|where) (?:(?:do|can|could|would|should|did|to|does) )?(?:(?:i|you|we|one|somebody) )?(?:(?:even|actually|ever) )?(?:get|become|be|unlock|reach|have|pick|choose|find|take|make|turn into|change to|evolve (?:to|into)|upgrade to|go)(?: to)? IT(?: here| in (?:this mode|here|ffa))?|can (?:i|you|we) (?:(?:also|even|still) )?(?:get|become|be|unlock|have|pick|play|use|turn into) IT(?: here| in (?:this mode|here|ffa)| too| now| yet)*|is IT (?:in this mode|here|in the tree|available|possible)(?: here| in this mode)?|(?:from )?(?:which|what) (?:tank|class)(?: (?:do|must|should) i (?:get|need|pick|take|have|be)(?: IT)?(?: from| first| before)?| before(?: IT)?| first)|(?:at )?(?:which|what) level(?: (?:do|can) i (?:get|need|have|unlock)(?: IT)?(?: for IT| to get IT)?| is IT| for IT)?|what (?:do|must) i (?:need|pick|take|choose|click|upgrade)(?: first| for IT| to (?:get|have|be|become) IT)*|(?:(?:what|where) is |tell me |show me )?the (?:way|path|route|steps?)(?: to IT| there| for IT)?|how do i get there|where do i click`),
    form('how.aftertank', 'what comes after X', `(?:what|which(?: (?:tank|one))?) (?:comes|is|do i get|can i get|follows)(?: next| after(?: IT)?)+|what (?:does|can|will|do) IT (?:upgrade|turn|evolve|become|change|go|be|get)(?: in)?(?: ?to| into)?(?: next| later| after)?|(?:and )?(?:after IT|then)(?: what)?|what then|is there (?:something|anything|a tank|more) after IT|does (?:something|anything) come after IT|is IT the (?:last|final|end)(?: one| tank)?|what (?:are|is) (?:the |its |it )?next (?:upgrades?|tanks?|one)|can i upgrade IT(?: more| again| further)?`),
    form('how.play', 'how do i play X', `(?:(?:tell me|show me|teach me) )?how (?:(?:do|should|can|to) )?(?:(?:i|you) )?(?:play|use|fight with|attack with|control|aim with|move with)(?: with)? IT(?: right| well| good| best)?|(?:(?:any|some|got any|give me|do you have(?: any)?) )?(?:tips?|tricks?|advice)(?: (?:for|on|with) IT)?`),
    form('how.build', 'best build for X', `(?:(?:what|which) (?:is )?)?(?:(?:the|a|your) )?(?:(?:best|good) )?(?:build|stats?|skills?|upgrades?|points?)(?: (?:is|are) (?:best|good))?(?: (?:for|on|with|of) IT)?(?: should i (?:use|take|pick|max))?|(?:what|which(?: (?:one|stats?|skills?))?) (?:do|should|must|to) (?:i )?(?:upgrade|max|level|skill|put points in|take|pick)(?: first| on IT| with IT| for IT| then)*|how (?:do|should|to) (?:i )?(?:build|skill|upgrade) IT|where do i put (?:my|the) points(?: (?:on|with|for) IT)?`),
    form('how.tankdoes', 'what does X do', `what (?:does|can|did) IT (?:do|shoot|have|fire)(?: exactly)?|(?:what|which) (?:is|are|was) IT(?: exactly| even)?|how does IT (?:work|look(?: like)?|shoot|attack|play)|what (?:does|is) IT (?:look )?like|(?:how many|what|what kind of|which) (?:guns?|barrels?|weapons?|bullets?|drones?)(?: does IT (?:have|shoot|fire|get))?|(?:tell me (?:more )?about|describe|explain|what is (?:so )?special about) IT|(?:i )?(?:never|have not|havent) (?:heard (?:of|about)|seen|saw|played|tried) IT(?: before)?|(?:i )?(?:dont|do not) know (?:IT|what IT is)|(?:does|has) IT (?:(?:have|got|shoot|use) )?${VERY}(?:drones?|traps?|guns?|bullets?|minions?|turrets?|barrels?)`),
    form('fav.likex', 'do you like X', `(?:do|did|would) you (?:(?:really|even|also|often|still|ever) )*(?:like|love|hate|play|use|enjoy|pick|take) IT(?: (?:a lot|often|too|much|yourself|sometimes|or not))*|(?:have |did )?you (?:(?:ever|also) )?(?:played?|tried|try|used?|been|had|like|love|hate) IT(?: before| too)*|(?:are )?you (?:good|bad) (?:at|with) IT|what do you think (?:of|about) IT`),
  ],
  boss: [
    form('now.whereboss', 'where is the boss', `where(?: is| was| did)? IT(?: now| at| go)*|is IT (?:still )?(?:far(?: away)?|near(?: us)?|close|here|alive|dead|gone|there|on the map)|(?:do|can) you see IT|which (?:side|way|direction)|how far(?: away)? is IT`),
    form('now.bosshard', 'how much xp does the boss give', `how (?:much|many) ${XP} (?:does IT give(?: me| us)?|is IT(?: worth)?|for IT|do (?:i|we|you) get(?: for IT| from IT)?)|how much (?:does IT give|is IT worth)|(?:is IT |IT is )?worth (?:it|IT)|what (?:do|does|will) (?:i|we|you|IT) (?:get|give)(?: for (?:it|IT)| us| me)?|(?:does|do) (?:IT|i|we) (?:give|get)(?: any| good| much| a lot of)* ${XP}(?: for IT)?`),
    form('now.bosshard', 'is the boss strong', `is IT ${VERY}(?:strong|hard|dangerous|weak|easy|tough|op)(?: to (?:kill|beat))?|(?:can|could|should|will) (?:we|i|you) (?:kill|beat|do|solo|take|win against|fight|attack) IT(?: alone| solo| together| down)*|how (?:strong|hard|dangerous|fast|big|much (?:hp|health|life))(?: is| does| has)? IT(?: have| got)?|what does IT do|(?:does|do|can|will) IT (?:shoot|attack|hurt|ram|move|hit|kill|heal|chase|follow)(?: (?:me|us|you|back|people|tanks))?|is IT ${VERY}(?:fast|slow|big)`),
    form('how.boss', 'how do i kill a boss', `how (?:(?:do|can|to|should) )?(?:(?:i|we|you) )?(?:kill|beat|fight|win against|destroy|attack|defeat) IT(?: alone| solo)?|(?:any |some |got any )?(?:tips?|advice)`),
    form('now.boss', 'which boss is it', `(?:which|what)(?: (?:one|boss|kind))?(?: is IT)?|what is (?:it|its|the) name|who is IT|what is IT called`),
  ],
  shape: [
    form('how.shapes', 'how much xp does a X give', `how (?:much|many) ${XP} (?:does IT give(?: me)?|is IT(?: worth)?|for IT|do (?:i|you) get(?: for IT| from IT)?)|(?:how much|what) (?:does IT give|is IT worth)|(?:is IT |IT is )?(?:worth (?:it|IT|a lot)|good ${XP})|what (?:do|does) (?:i|you|IT) (?:get|give)(?: for IT| me)?`),
    form('how.shapehurt', 'does a X hurt', `(?:does|do|can|will) IT (?:hurt|kill|damage|attack|shoot|hit)(?: me| you| us)?(?: too)?|is IT ${VERY}(?:dangerous|safe|bad)(?: to (?:touch|ram))?`),
    form('how.shapehurt', 'is a X hard to break', `(?:is|are) IT ${VERY}(?:hard|easy|tough|strong|weak|fast|slow)(?: to (?:kill|break|destroy|farm|get))?(?: alone| solo)?|how (?:much|many) (?:hp|health|life|shots|bullets)(?: (?:does IT have|for IT|has IT|does IT need|do i need))?|how (?:long|hard|strong)(?: is IT| does (?:IT|it) take)?(?: to (?:kill|break) IT)?`),
    form('now.wherefood', 'where are the X', `where(?: (?:is|are|do i find|can i find|do i get|can i get|do you find|to find|does|do))?(?: IT)?(?: spawn| live| usually| now)*|how do i find IT`),
    form('how.shapex', 'what is a X', `(?:what|which) (?:is|are) IT|what does IT (?:look like|do)|(?:explain|describe|tell me (?:more )?about) IT|how (?:big|large) is IT`),
    form('fav.likex', 'do you like X', `(?:do|did) you (?:like|love|hate|farm|shoot) IT(?: too)?|you like IT`),
  ],
  skill: [
    form('how.skills', 'how do i upgrade X', `how (?:(?:do|can|to) )?(?:(?:i|you) )?(?:get(?: more)?|upgrade|raise|max|level(?: up)?|increase|add|use)(?: (?:of )?IT)?|where (?:is|do i find) IT`),
    form('how.skillx', 'is X good', `is IT ${VERY}${GOOD}${FOR}|(?:should|would|do) (?:i|you) (?:(?:really|also|always|even) )?(?:get|pick|take|max|upgrade|use|need|put points in(?:to)?|level) IT(?: first| too)?|(?:is IT )?worth (?:it|IT|points|the points)|how (?:good|important|useful) is IT|(?:is IT )?good for (?:my|this|any) tank`),
    form('how.skillx', 'what does X do', `what (?:does|did) IT (?:do|mean|change|give)(?: exactly)?|what (?:is|are) IT(?: for| exactly)?|how does IT work|(?:explain|tell me (?:more )?about) IT|(?:i )?(?:dont|do not) know what (?:it|IT) is`),
  ],
  mode: [
    form('how.modex', 'how does X work', `what (?:is|are) IT(?: about| like| exactly)?|how (?:does IT work|do (?:i|you|we) (?:play|win)(?: in)?(?: IT| there)?|is IT played)|(?:explain|describe|tell me (?:more )?about) IT|what (?:do|can|must) (?:i|you|we) do(?: there| in IT| in there)?|what (?:is|are) the (?:rules?|goal|point)(?: (?:there|of IT|in IT))?|what happens(?: there| in IT)?|(?:i )?(?:never|have not|havent) (?:played|tried|heard of|been in|seen) IT(?: before)?|(?:i )?(?:dont|do not) know IT`),
    form('how.modeIs', 'is X hard', `is IT ${VERY}(?:hard|easy|difficult|tough)${FOR}|how (?:hard|difficult|easy|tough) is IT`),
    form('fav.likex', 'do you like X', `is IT ${VERY}(?:fun|good|nice|cool|boring|better|bad|great)${FOR}|(?:do|did) you (?:(?:often|also|ever|really) )?(?:like|love|play|hate|enjoy) IT(?: often| a lot| too)?|(?:have |did )?you (?:ever )?(?:played?|tried|try|been(?: there| in)?|like) IT(?: before| too)?|(?:should i (?:play|try) IT)|worth (?:it|playing|trying)`),
    form('how.modes', 'how do i change the mode', `(?:how|where) (?:(?:do|can|to) )?(?:i |you )?(?:get|go|join|start|find|play|choose|pick|enter)(?: (?:to|in|into))?(?: IT| there)?|where is IT`),
  ],
  pet: [
    form('me.petname', '', `(?:what is )?(?:it|its|him|the|your) (?:pet )?name|what is (?:IT|him) called|(?:does|has) (?:IT|him) (?:have |got )?a name|(?:how|what) (?:do|did|does) (?:you|your family) (?:call|name) (?:IT|him)|(?:got |has it got )?a name(?: for (?:IT|him))?`),
    form('me.pet', '', `(?:what|which) (?:kind|animal|type|sort|breed|pet)(?: of (?:pet|animal|dog|cat|breed))?(?: (?:is (?:IT|him)|do you have))?|what is (?:IT|him)|is (?:IT|him) (?:a |an )?(?:dog|cat|hamster|rabbit|bird|parrot|fish|turtle|guinea pig)`),
    form('me.petmore', '', `(?:can|could|may) i (?:see|pet|hug|touch|have|meet) (?:IT|him)|i (?:want to|would love to|would like to) (?:see|pet|hug|touch|meet) (?:IT|him)|show (?:me |it )?(?:IT|him)|(?:do you have |got |send )?(?:me )?(?:a |any )?(?:pics?|pictures?|photos?)(?: of (?:IT|him))?|how (?:old|big)|(?:what|which) colou?r|(?:is it )?(?:a )?boy or (?:a )?girl|cute|(?:tell me (?:more )?about|describe) (?:IT|him)|how is (?:IT|him)(?: like)?|what is (?:IT|him) like|(?:do|does) (?:you|your family) love (?:IT|him)`),
  ],
  name: [
    form('me.namewhy', '', `(?:did|do|have) you (?:pick|picked|choose|chosen|make(?: up)?|come up with|invent|find|think of|take) (?:IT|the name|him)(?: up)?(?: yourself| by yourself| alone| on your own)?|(?:did|does|do) (?:IT|him) mean (?:something|anything)(?: special)?|what (?:does|did|is) (?:IT|the name) (?:mean|stand for)(?: exactly| anyway)?|why (?:(?:did you (?:pick|choose|take)|do you have|is it) )?(?:IT|(?:this|that) name)|who (?:gave|made|picked|chose|named|came up with)(?: (?:it to )?you)?(?: IT| (?:this|that) name)?(?: for you)?|where (?:does|did|is) (?:IT|the name) (?:come )?from(?: from)?|how did you (?:get|find|come up with|choose|pick) (?:IT|the name)|is IT (?:your|you are|a|the) real(?: name)?|is IT real(?: or fake)?|what is the (?:story|meaning)(?: (?:of|behind) (?:IT|the name))?|is there a story(?: (?:to|behind) IT)?`),
  ],
  home: [
    form('me.late', 'what time is it there', `(?:and )?what time is it (?:there|for you)(?: now| right now)?|is it (?:late|night|early|day|dark|evening|morning) there(?: now)?`),
    form('top.weatherq', 'how is the weather there', `(?:how|what) is the weather(?: like)?(?: there)?(?: now)?|is it ${VERY}(?:cold|hot|warm|sunny|raining|rainy|snowing|windy)(?: there)?(?: now)?|does it (?:snow|rain)(?: a lot| often)?(?: there)(?: a lot| often)?`),
    form('me.city', '', `(?:which|what) (?:city|town|part|state|region|village)(?: (?:do you live in|are you from|of IT|exactly|there))*|where (?:exactly|there|in there)`),
    form('me.homelike', '', `(?:what|how) is (?:IT|life|living|there)(?: like)?(?: (?:there|in there|over there))?|what is IT like(?: to live)?(?: there)?|is (?:IT|there) ${VERY}(?:nice|good|cool|fun|beautiful|pretty|big|small|safe|boring|expensive|cheap|far(?: away)?|dangerous|quiet|great|worth visiting)(?: (?:there|country|place|to live(?: there)?))*|(?:do|did) you (?:like|love|enjoy|hate) (?:IT|living|there)(?: there| here)?|you like it there|should i (?:visit|go|come|move)(?: there| IT)?`),
  ],
};
const KEYS = set('how.auto how.zoom how.settings how.pause how.chat how.fullscreen how.tree how.move how.shoot how.spin how.phone');
const KEY = new RegExp(`^(?:how (?:(?:do|can|could|to) )?(?:(?:i|you) )?(?:turn|switch|do|use|change|open|close|stop|start|get|make|put|find|press|disable|enable)(?: (?:on|off|out|in|back|up|away))?(?: ${IT})?(?: (?:on|off|out|in|back|up|away|again|then))*|(?:which|what)(?: (?:key|button|one))(?: (?:is|was|do i press|do i need|must i press))?(?: ${IT})?(?: again| for ${IT})?|where (?:is|do i find|can i find) ${IT}(?: button| key)?|${IT} (?:does not|doesnt|didnt|did not|dont|wont) work|(?:and )?(?:on|off)|(?:and )?how (?:do i |to )?(?:turn|switch|get) ${IT} (?:off|on|back))$`);
const FILLED: Readonly<Partial<Record<ItKind, readonly [ReadonlySet<string>, readonly string[]]>>> = {
  tank: [set('how.goodtank how.counter how.gettank how.aftertank how.build how.tankdoes fav.likex war.op war.weaktank'), ['overlord', 'sniper', 'octo tank', 'spike', 'twin']],
  boss: [set('now.whereboss now.bosshard how.boss now.boss tm.teamboss'), ['the boss']],
  shape: [set('how.shapes how.shapex how.shapehurt how.nest now.wherefood fav.likex how.shiny how.crashers'), ['pentagon', 'pentagons', 'a pentagon', 'hexagons']],
  skill: [set('how.skillx how.skills'), ['reload', 'regen', 'movement speed', 'penetration']],
  mode: [set('how.modex how.modes fav.likex now.mode'), ['siege', 'duos', 'manhunt', 'domination']],
  pet: [set('me.petname me.petmore me.pet'), ['your pet', 'your dog', 'your cat']],
};
const ASGARD = /^(?:(?:and|ok|but|so) )*(?:(?:what|which) (?:level|lvl|tank)|how (?:strong|many (?:rooms|waves|people|players|of us)|long|hard|difficult|do (?:we|i) (?:get|go|win))|(?:and )?(?:what|what happens|what will happen) (?:if|when) (?:we|i|you|one of us) (?:die|dies|lose|fail)|what (?:do|can|will) (?:we|i|you) (?:get|win|need|find)|whats? (?:is )?(?:in (?:there|it)|there|the (?:reward|prize))|(?:can|may|should) (?:we|i) (?:bring|take|leave|go (?:back|home|in|alone))|(?:is|are|do) (?:it|there|we|i) (?:hard|dangerous|difficult|enough|strong enough|bosses|a boss|loot|a way back|need)|where (?:is|do we find) (?:it|the portal|the door))\b/;
const THIS = /\b(?:(?:that|this) (?:one|tank|class|boss|shape|skill|stat|mode)|it|that|this|those|these|them|him|he|she)\b(?!.*\b(?:it|that|this|those|these|them|him|he|she)\b)/i;
const BEFORE = /^(?:ok|okay|and|but|so|lol|bro|oh|nice|cool|wait|hey|yo|h+m+|well|then|also|btw|haha|wow|yeah|yes|hi|um|uh|like|now|sorry|thanks|thank you|ty|good|great|interesting|man|dude|pls|please|just|actually|honestly|(?:do )?you know|any idea|can you tell me|tell me|idk|i see|got it) (?=\S)/;
const BEHIND = /(\S) (?:bro|man|lol|tho|though|then|pls|please|dude|again|btw|haha|exactly|anyway|actually|really|buddy|mate|guys|right|rn|ngl|tbh|in your opinion|you think|do you think)$/;
function tidy(p: string): string {
  let s = p.replace(/\bit is (?=(?:name|level|age|color|colour|counter|weakness|build|stats)\b)/g, 'it ').replace(/\bhis\b/g, 'him');
  for (let n = 0; n < 4; n++) { const t = s.replace(BEFORE, ''); if (t === s) break; s = t; }
  for (let n = 0; n < 3; n++) { const t = s.replace(BEHIND, '$1'); if (t === s) break; s = t; }
  return s;
}

const BOAST = set('war.youstrongq war.whowins war.yougood us.cankill us.cocky us.killme war.nexttime war.prove war.youlucky us.revenge us.dangerq war.op us.goodjob now.strongest now.leader us.bet');
const PROVE = /^(?:prove (?:it|that)|show me|we will see(?: about that)?|i (?:dont|do not) (?:believe|think)(?: (?:it|that|you|so))?|(?:yeah |oh )?(?:sure|really)|i want to see (?:it|that)|lets see(?: it| then)?)$/;
const MY: Readonly<Record<string, string>> = {
  'me.today': 'day', 'hi.how': 'day', howareyou: 'day', 'hang.day': 'day', 'me.pet': 'pet', 'me.petname': 'pet', 'me.petmore': 'pet', 'hang.pet': 'pet', 'me.name': 'name', 'me.home': 'country', 'me.homelike': 'country', 'me.city': 'city', 'now.yourlevel': 'level', 'now.yourscore': 'score', 'now.yourtank': 'tank',
  'now.yourkills': 'kills', 'me.family': 'family', 'me.mom': 'mom', 'me.school': 'school', 'me.job': 'job', 'me.hobby': 'hobby', 'me.device': 'pc', 'me.setup': 'pc', 'me.ping': 'ping', 'me.bday': 'birthday', 'me.homework': 'homework', 'me.best': 'best friend',
};
const AGAIN: Readonly<Record<string, readonly [kind: string, text: string]>> = {
  'how.goodtank': ['tank', 'is X good'], 'how.gettank': ['tank', 'how do i get X'], 'how.counter': ['tank', 'what beats X'], 'how.build': ['tank', 'best build for X'], 'how.tankdoes': ['tank', 'what does X do'], 'how.aftertank': ['tank', 'what comes after X'],
  'war.op': ['tank', 'is X op'], 'how.skillx': ['stat', 'what does X do'], 'how.modex': ['mode', 'how does X work'], 'how.modeIs': ['mode', 'is X hard'], 'fav.likex': ['', 'do you like X'], 'how.shapes': ['shape', 'how much xp does a X give'], 'how.shapex': ['shape', 'what is a X'], 'how.shapehurt': ['shape', 'do X hurt'], 'now.wherefood': ['shape', 'where are the X'],
};
const ON = /^(?:and|what about|how about|or|hows|same for|also)(?: (?:for|the|a|an))* (.+)$/;
export const ON_HIM = set('us.goodhim us.knowhim us.withhim now.hisstats now.wherehim us.likehim now.hisdoing war.hestrong');
export const moreOfHim = (p: string): boolean => /^(?:(?:and|ok|so|but) )*(?:(?:what|which|how (?:much|many|high)|what is) )?(?:(?:the|him|his) )?(?:level|lvl|score|points|tank|class)$/.test(p);
export const onAbout = (p: string): boolean => /^(?:(?:ok|and|what about|how about|also|hows) )+\S+(?: \S+)?$/.test(p);

export const POINTS = /\b(?:it|that|this|those|these|one|there|him)\b/;
export function whole(p: string, raw: string, last: string, it: It | null, he: boolean): Whole | null {
  const q = tidy(p);
  if (q === '') return null;
  if (BOAST.has(last) && PROVE.test(q)) return { id: 'war.prove', text: '' };
  if (last === 'bot.math' && /^(?:(?:and|ok|now|then) )*(?:plus|minus|times|divided by|[-+*/])\s*\d+(?: again)?$/i.test(raw.trim())) return { id: 'bot.math', text: '' };
  if (KEYS.has(last) && KEY.test(q)) return { id: last, text: '' };
  const mine = /^mine (is|was|are|were|has) (.+)$/.exec(q), my = MY[last];
  if (mine !== null && my !== undefined) return { id: '', text: `my ${my} ${mine[1]} ${mine[2]}` };
  const next = ON.exec(p.replace(/^(?:ok|oh|cool|nice|lol|thanks|but|so) /, '')), again = AGAIN[last];
  if (next !== null && again !== undefined) {
    const W = wordsOf(tidy(next[1])), L = named(W).filter((n) => again[0] === '' || n.kind === again[0]);
    if (L.length === 1 && W.length <= L[0].word.split(' ').length + 1) return p.startsWith('or ') && it !== null && it.kind === 'tank' ? { id: 'fav.or', text: `${it.word} or ${L[0].word}` } : { id: last, text: again[1].replace('X', L[0].word) };
  }
  if (it !== null && it.kind === 'boss' && /^(?:where|where at|from where|which (?:side|way|direction)|how far)$/.test(q)) return { id: 'now.whereboss', text: '' };
  if (it !== null && it.kind === 'mode' && it.word === 'asgard' && ASGARD.test(q)) return { id: 'how.asgard', text: '' };
  if (it === null || it.kind === '' || (!it.asked && !POINTS.test(q))) return null;
  const s = he || it.kind === 'pet' ? q : q.replace(/\bhim\b/g, 'it').replace(/\bare it\b/g, 'is it').replace(/\b(xp|exp|score|points|what|how|why|where|when|hp|health|shots|guns|drones) do it\b/g, '$1 does it').replace(/^do it (?=\w)/, 'does it ');
  if (it.kind === 'tank') {
    const vs = new RegExp(`^(?:is )?${IT} (?:better|stronger|worse|weaker|faster|easier|more fun) (?:than|then|or) (.+)$`).exec(s), L = vs === null ? [] : named(wordsOf(vs[1]), TANK);
    if (L.length === 1) return { id: 'fav.or', text: `${it.word} or ${L[0].word}` };
  }
  if ((it.kind === 'pet' && /\b(?:it|him)\b/.test(s) && !/\b(?:i|we|this game|the game)\b/.test(s) && petAsks(s)) || (it.kind === 'home' && /\bthere\b/.test(s) && homeAsks(s))) return { id: it.kind === 'pet' ? 'me.petmore' : 'me.homelike', text: '' };
  for (const [id, text, re] of ASKS[it.kind]) if (re.test(s)) {
    const t = text.replace('X', it.word);
    if (id !== 'how.play') return { id, text: t };
    const k = kindOfTank(it.word);
    return { id: k === 'ram' ? 'how.ram' : k === 'trap' ? 'how.traps' : k === 'drone' ? 'how.drones' : 'how.build', text: k === 'ram' || k === 'trap' || k === 'drone' ? t : `best build for ${it.word}` };
  }
  const F = FILLED[it.kind], at = F === undefined ? null : THIS.exec(raw);
  if (F === undefined || at === null || meansOf(raw).some((c) => !F[0].has(c))) return null;
  for (const w of F[1]) {
    const a = raw.slice(0, at.index) + w + raw.slice(at.index + at[0].length), M = meansOf(a);
    if (M.length > 0 && F[0].has(M[0])) return { id: M[0], text: raw.slice(0, at.index) + it.word + raw.slice(at.index + at[0].length) };
  }
  return null;
}

const about = (id: string, s: string): readonly [string, RegExp] => [id, new RegExp(`^(?:${s})$`)];
const HE: readonly (readonly [string, RegExp])[] = [
  about('now.hisstats', `(?:what is |how (?:high|big|much) is )?him (?:level|lvl|score|points|xp|tank|class)|(?:what|which) (?:level|lvl|score|tank|class) (?:is|does|has) him(?: (?:on|have|play|playing|driving|using|got))?|how (?:much|many) (?:score|xp|points) (?:does|has|did) him(?: (?:have|got|get))?|what (?:is|does) him (?:playing|play|driving|drive|using|use|on)|(?:is )?him (?:a )?high level`),
  about('us.withhim', `(?:is|are) him (?:your|you are|on your|in your|with) (?:friends?|mates?|buddy|teammates?|team|side|clan|squad|you|us)|is him (?:a )?(?:friend|mate|teammate)(?: of yours)?|are you (?:friends |teamed |together |teaming |in a team )?with him|(?:you|are you two) (?:friends|a team|together)`),
  about('us.goodhim', `is him ${VERY}(?:good|strong|op|dangerous|weak|bad|pro|a pro|noob|a noob|better|stronger|easy|hard|a threat|a good player|a tryhard|scary)(?: (?:than|then|to|for|or|at|in) .*)?|how (?:good|strong|dangerous|bad) is him|(?:can|could|would|will) (?:you|we|i) (?:beat|win against|handle|solo|win) him(?: alone| solo)?|is him (?:better|stronger|bigger|weaker|smaller) (?:than|then) (?:you|me|us|i)`),
  about('now.wherehim', `where(?: is| was| did| are| has)? him(?: (?:go|at|now|hiding|gone|going|went))*|(?:in )?which (?:side|way|direction)(?: is him| did him go)?|is him (?:still )?(?:far(?: away)?|near(?: (?:us|me|you|here))?|close(?: to (?:us|me|you))?|here|around|alive|dead|gone|there|in the game|on the map|on your screen|nearby|playing)(?: now)?|(?:do|can|did|could) you (?:still )?(?:see|find) him(?: now| anywhere)?|did him (?:die|leave|run|run away|go|quit)(?: already)?|how far(?: away)? is him`),
  about('now.whosthat', `(?:what is )?him name|what is him called|who(?: is| was)?(?: (?:it|that|him|this))?|which (?:one|tank|guy|player)(?: is (?:it|that|him))?`),
  about('us.knowhim', `(?:do|did) you know him|you know him|who (?:is|was) him(?: anyway| even| again)?|tell me (?:more )?about him`),
  about('now.hisdoing', `what (?:is|was) him (?:doing|up to|at)|what does him (?:do|want)`),
  about('us.likehim', `(?:do|did) you (?:like|hate) him|you like him`),
];
export function asksHim(p: string): string { const q = tidy(p); for (const [id, re] of HE) if (re.test(q)) return id; return ''; }
export const asksWho = (p: string): string => { const q = tidy(p); return /^(?:who|who is (?:it|that|him|this)|which (?:one|tank|guy))$/.test(q) ? 'now.whosthat' : /^(?:where|where is (?:it|that|him|this)|from where|where from|which (?:side|way|direction)|i (?:dont|do not) see (?:it|him|anyone|anything|that|nothing))$/.test(q) ? 'now.wherehim' : ''; };
export const ofFolk = (p: string): boolean => /\bmy (?:\w+ )?(?:brother|sister|mom|mum|mother|dad|father|parents?|friend|friends|family|cousin|uncle|aunt|grandma|grandpa|teacher|boss at work|boyfriend|girlfriend|wife|husband|son|daughter|kid|kids|baby|dog|cat|pet)\b/.test(p);
