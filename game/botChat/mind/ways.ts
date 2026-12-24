import type { Bank } from '../bags';
import { styleSeed, trait } from '../style';
import { wordsOf } from './features';
import { named } from './lexicon';

export const isNextOnly = (id: string): boolean => /\.[a-z0-9]*[A-Z]/.test(id);

const OPEN = /^(?:re\.|top\.|he\.(?!whattank$|nexttank$|strongq$|weakq$|rateme$|myname$|whereami$|afk$)|hi\.(?:weekday|joined|nvm|spooky|xmas|newyear|easter)$|safe\.swear$|war\.(?:close|news|spotted|unfair|whyme|theyteam|helow|gotaway|didihit|imissed|looka)$|bot\.(?:wish|update|link)$)/;
export const isOpen = (id: string): boolean => OPEN.test(id);

const set = (s: string): ReadonlySet<string> => new Set(s.split(/\s+/));
export const AFTER = set('re.wow re.really re.lie re.aww re.weird re.ew re.ok re.yes re.no re.maybe re.cool re.same re.true re.idc re.funny re.notfunny re.bruh re.smile re.dots re.sike re.toldyou re.shush re.sarcasm re.choice re.much re.nocap he.notsaying bot.wronganswer bot.nosense');
export const ABOUT_THAT = set('re.why re.how re.who re.where re.when re.which re.whatmean re.howknow re.more re.andyou');
export const NEXT: Readonly<Record<string, string>> = {
  'how.move': 'how.shoot', 'how.shoot': 'how.play', 'how.play': 'how.upgrade', 'how.starter': 'how.build', 'how.upgrade': 'how.build', 'how.gettank': 'how.build', 'how.skills': 'how.level', 'how.build': 'how.level', 'how.whyshapes': 'how.level', 'how.whylevel': 'how.level', 'how.level': 'how.survive', 'us.teach': 'how.survive',
  'how.survive': 'how.survive', 'how.kill': 'how.kill', 'how.escape': 'how.escape', 'how.heal': 'how.heal', 'how.ram': 'how.ram', 'how.drones': 'how.drones', 'how.traps': 'how.traps', 'how.leader': 'how.leader', 'how.boss': 'how.boss', 'how.fps': 'how.fps', 'how.secret': 'how.secret', 'fun.fact': 'fun.fact',
};
export const SHORT = set('re.ok re.yes re.no re.true re.same re.cool re.smile re.dots re.bruh re.boom hi.nvm');
export const SHORT_SHARE = 0.6;

export const SEES = set('now.whereboss now.whereleader now.rare now.coming now.whosthat now.wherefood now.whereportal now.wherehim now.whohits');
export const TO_FOE = set('us.enemyq us.dangerq us.followq us.hateyou us.trustme us.promise us.cankill us.killme us.stillmad war.yougood war.youstrongq war.whowins war.youlucky war.youmissed war.camper war.nexttime war.youram war.youslow war.youfast war.youbig war.yousmall war.traps war.drones war.bullets war.yourguns war.goodfight war.nicedodge war.yourmom war.iletyou war.howhe us.staring us.whatwant us.bet us.tally us.rude bot.cheat bot.report');

export const YOU_TOO: Readonly<Record<string, string>> = {
  'he.from': 'me.home', 'hi.howme': 'hi.how', 'he.name': 'me.name', 'he.level': 'now.yourlevel', 'he.score': 'now.yourscore', 'he.tank': 'now.yourtank', 'he.bored': 'me.bored', 'he.tired': 'me.sleep',
  'he.hungry': 'me.eaten', 'he.eating': 'me.eaten', 'top.pet': 'me.pet', 'top.food': 'fav.food', 'he.doing': 'hi.doing', 'he.likes': 'fav.like', 'top.music': 'fav.listen', 'top.movie': 'fav.movie', 'top.sport': 'fav.sport', 'he.device': 'me.device',
  'he.atschool': 'me.school', 'top.school': 'me.school', 'he.atwork': 'me.job', 'he.family': 'me.family', 'he.happy': 'me.happy', 'he.sad': 'me.sad', 'he.scared': 'me.afraid', 'he.kills': 'now.yourkills', 'he.age': 'me.age', 'he.busy': 'hi.doing', 'he.goal': 'now.yournext',
  'he.veteran': 'me.since', 'he.new': 'me.since', 'he.sick': 'me.sick', 'he.alone': 'me.friends', 'top.weather': 'top.weatherq', 'top.trip': 'fav.holiday', 'top.late': 'me.late', 'top.dream': 'me.sleep', 'top.money': 'me.rich', 'he.likegame': 'fav.thisgame', 'he.plan': 'hi.going',
  'now.mylevel': 'now.yourlevel', 'now.myscore': 'now.yourscore', 'now.mykills': 'now.yourkills', 'he.whattank': 'now.yourtank', 'he.nexttank': 'now.yournext', 'he.strongq': 'war.youstrongq', 'he.myname': 'me.name',
  'he.big': 'war.youbig', 'top.want': 'me.wish', 'he.onboard': 'now.yourscore', 'us.whatwant': 'he.goal', 'he.job': 'me.job', 'he.strong': 'me.goodat', 'he.hates': 'fav.hate', 'he.hobby': 'me.hobby', 'he.dream': 'me.future', 'he.love': 'me.single', 'he.day': 'me.today', 'he.gender': 'me.gender', 'he.build': 'now.yourstats',
  'hang.tank': 'fav.tank', 'hang.today': 'me.playtoday', 'hang.goal': 'now.yournext', 'hang.mode': 'fav.mode', 'hang.weather': 'top.weatherq', 'hang.pet': 'me.pet', 'hang.music': 'fav.listen', 'hang.day': 'me.today', 'hang.shape': 'fav.shape',
};
const ON = /^(?:(?:ok|oh|cool|nice|and|also|but|so) )*(?:and|what about|how about|hows|whats)(?: for)? (.+)$/;
const lists = (o: Readonly<Record<string, string>>): ReadonlyMap<string, string> => { const M = new Map<string, string>(); for (const id of Object.keys(o)) for (const w of o[id].split(' ')) M.set(w, id); return M; };
const FAV = lists({
  'fav.color': 'color colour colors', 'fav.food': 'food foods meal dish', 'fav.drink': 'drink drinks', 'fav.sweet': 'sweets candy chocolate dessert', 'fav.fruit': 'fruit fruits vegetable vegetables', 'fav.animal': 'animal animals', 'fav.music': 'music song songs band',
  'fav.movie': 'movie movies film films series show shows', 'fav.book': 'book books', 'fav.games': 'games', 'fav.sport': 'sport sports', 'fav.season': 'season', 'fav.day': 'day', 'fav.number': 'number', 'fav.subject': 'subject', 'fav.holiday': 'holiday holidays', 'fav.travel': 'country place city',
  'fav.car': 'car cars', 'fav.hero': 'hero superhero character', 'fav.power': 'power superpower', 'fav.tank': 'tank tanks', 'fav.shape': 'shape shapes', 'fav.mode': 'mode modes', 'fav.stat': 'stat stats skill skills upgrade',
});
const YOURS = lists({
  'now.yourlevel': 'level lvl', 'now.yourscore': 'score xp points', 'now.yourtank': 'tank', 'now.yourkills': 'kills', 'now.yourhp': 'hp health', 'now.yourstats': 'stats build skills', 'now.yournext': 'next', 'me.name': 'name', 'me.age': 'age', 'me.home': 'home country', 'me.pet': 'pet pets dog cat',
  'me.job': 'job work', 'me.school': 'school', 'me.friends': 'friends', 'me.hobby': 'hobby hobbies', 'me.family': 'family brothers sisters', 'me.device': 'pc phone',
});
const MINE: Readonly<Record<string, string>> = {
  'now.yourlevel': 'now.mylevel', 'now.yourscore': 'now.myscore', 'now.yourkills': 'now.mykills', 'now.yourtank': 'he.whattank', 'now.yournext': 'he.nexttank', 'now.yourstats': 'how.build', 'now.leader': 'now.myrank', 'now.second': 'now.myrank', 'war.youstrongq': 'he.strongq', 'me.name': 'he.myname',
};
export function goesOn(last: string, p: string): string {
  const m = ON.exec(p);
  if (m === null) return '';
  const w = m[1].replace(/^(?:(?:your|ur|the|a|an) )?(?:(?:favorite|favourite|fav) )?/, '').replace(/ (?:then|tho|though|bro|man)$/, '');
  if (/^(?:me|mine|my \w+)$/.test(w)) return MINE[last] ?? '';
  return (last.startsWith('fav.') ? FAV.get(w) : undefined) ?? (/^(?:now\.your|me\.|fav\.)/.test(last) ? YOURS.get(w) : undefined) ?? '';
}
const BACK: Readonly<Record<string, string>> = {
  howareyou: 'hi.howme', 'hi.whatsup': 'he.doing', doing: 'he.doing', 'hi.going': 'he.plan', 'me.name': 'he.name', 'me.home': 'he.from', 'me.age': 'he.age', 'me.device': 'he.device', 'me.pet': 'top.pet', 'me.sick': 'hi.howme', 'me.hobby': 'he.hobby', 'me.job': 'he.job', 'me.future': 'he.dream', 'me.single': 'he.love', 'me.today': 'he.day', 'me.gender': 'he.gender', 'now.yourstats': 'he.build',
  'top.weatherq': 'top.weather', 'now.yourlevel': 'he.level', 'now.yourscore': 'he.score', 'now.yourtank': 'he.tank', 'now.yourkills': 'he.kills', 'tm.ready': 'tm.gonow',
};
export const askedBack = (id: string, line: string): string => (id === 'fun.rather' && line.startsWith('would you rather ') ? 're.choice' : /\b(?:wbu|hbu|and (?:u|you)|what about (?:u|you)|how about (?:u|you))$/.test(line) ? BACK[id] ?? (id.startsWith('fav.') ? 'he.likes' : '') : '');

interface Asked { kinds: ReadonlySet<string>; fits: RegExp | null; ids: ReadonlySet<string>; open: boolean }
const asked = (kinds: string, fits: RegExp | null, ids: string, open: boolean): Asked => ({ kinds: set(kinds), fits, ids: set(ids), open });
const ASKED: Readonly<Record<string, Asked>> = {
  'hang.tank': asked('tank', null, 'he.likes he.tank he.whattank he.goal fav.tank re.same', false),
  'hang.shape': asked('shape', null, 'he.likes fav.shape re.same', false),
  'hang.mode': asked('mode', /\b(?:this one|all of them|every mode|any)\b/, 'he.likes he.likegame fav.mode re.same', true),
  'hang.today': asked('', /\b(?:hours?|hrs?|h|mins?|minutes?|long|short|just (?:now|started|joined)|started|all day|morning|since|first game|a bit|a while|\d+)\b/, 'me.playtoday re.number he.new hi.joined he.veteran he.quit', true),
  'hang.goal': asked('tank', null, 'he.goal he.plan he.level he.score he.doing he.almost he.leader', true),
  'hang.weather': asked('', /\b(?:rain\w*|sun\w*|hot|cold|warm|snow\w*|wind\w*|storm\w*|cloud\w*|dark|fog\w*|freezing|nice|good|bad|ok|degrees)\b/, 'top.weather he.coldhot re.cool', true),
  'hang.day': asked('', /\b(?:good|great|nice|fine|ok|okay|bad|boring|bored|tired|tiring|long|normal|awful|school|work|chill|busy|amazing|fun)\b/, 'hi.howme he.happy he.sad he.bored he.tired he.sick he.doing he.atschool he.atwork he.busy top.school re.cool', true),
  'hang.pet': asked('animal', null, 'top.pet re.same', false),
  'hang.music': asked('music', /\b(?:music|songs?|playlist|radio|beats?)\b/, 'top.music he.likes re.same', false),
  'hang.leader': asked('', /\b(?:together|we could|we can|lets|easy|probably|try|could|definitely|of course|chance)\b/, 'he.strong us.duo', false),
  'hang.boss': asked('', /\b(?:once|twice|many|few|times|did|have|yesterday|some|all|\d+)\b/, 'he.kills', false),
};
const NOTHING = /^(?:(?:um|uh|hm+|well|lol|bro|nah|no|honestly|tbh|i|really) )*(?:idk|dunno|dont (?:really )?know|do not know|no idea|no clue|none|nothing|nobody|no one|not (?:sure|really|yet|much)|never|dont have|havent|whatever|dont care|cant)\b/;
export function answerOf(id: string, cases: readonly string[], yes: boolean, no: boolean, said: string, p: number, line: string, ask: boolean): string {
  const a = ASKED[id], good = cases.includes('any') ? 'any' : 'yes';
  if (a === undefined) return '';
  const W = wordsOf(line), other = said !== '' && p >= 0.75 && !SHORT.has(said) && !AFTER.has(said) && !a.ids.has(said);
  if (yes) return good;
  if (no || NOTHING.test(line)) return 'no';
  if (other) return '';
  if (a.kinds.size > 0 && named(W, a.kinds).length > 0) return good;
  if (ask) return '';
  if ((a.fits !== null && a.fits.test(line)) || a.ids.has(said)) return good;
  return a.open && W.length <= 7 ? good : '';
}

const ALWAYS = set('me.namewhy me.nick me.age me.bday me.gender me.family me.mom me.best me.single me.school me.homework me.job me.rich me.device me.setup me.ping me.shy me.drive me.tall me.looks me.future me.wish me.since me.often me.hobby me.secret me.smart fav.hero fav.hate fav.games me.athome me.pet me.petname me.petmore me.lang me.city me.homelike me.instrument me.firsttank me.asgard fav.word');
const ALWAYS_WORD = set('me.can me.haveyou fav.or bot.othergame');
const ASKS_IT = /\?|^(?:(?:and|so|ok|but|then|oh|btw|wait|lol|bro|no|yes) )*(?:whats?|which|who|whos|whose|where|wheres|when|whens|why|whys|how|hows|is|are|r|am|was|were|do|does|did|can|could|will|would|have|has|had|should|any|got|(?:u|you) (?:got|have|ever|like)|ever|tell|show|yes or no|really|same|(?:and )?(?:u|you)$|wbu|hbu)\b/;
export function sameOf(name: string, id: string, named: string, line = ''): number {
  if (line !== '' && (isNextOnly(id) || id === 'me.smart') && !ASKS_IT.test(line.toLowerCase().trim())) return -1;
  if (ALWAYS.has(id) || (isNextOnly(id) && /^(?:me|fav)\./.test(id))) return trait(styleSeed(name), styleSeed(id));
  return ALWAYS_WORD.has(id) && named !== '' ? trait(styleSeed(name), styleSeed(id + ' ' + named)) : -1;
}

const FIRST: Readonly<Record<string, string>> = {
  'now.whereleader': 'dir', 'now.whereboss': 'dir', 'now.rare': 'dir', 'how.gettank': 'path', 'how.build': 'stat', 'he.nexttank': 'next', 'me.fromx': 'home', 'now.yournext': 'tank', 'fun.coin': 'x', 'fun.guess': 'n', 'fun.dice': 'n',
  'tm.lead': 'top', 'fun.sayname': 'name', 'he.myname': 'name', 'me.name': 'me', 'now.hisstats': 'x tank score lv', 'now.leader': 'top topscore', 'how.modex': 'rule', 'how.whichtank': 'x path', 'fun.count': 'said', 'fun.sound': 'said', 'now.whytank': 'tank', 'now.second': 'x', 'now.wherehim': 'dir x', 'how.tankdoes': 'means', 'how.skillx': 'means x', 'how.aftertank': 'next x', 'me.petname': 'fav', 'war.cantsee': 'dir', 'now.whohits': 'x', 'now.mostkills': 'top', 'us.youfirst': 'top', 'he.theirname': 'x', 'fun.sayhi': 'x', 'he.onboard': 'n', 'now.myhp': 'n', 'he.speaks': 'x', 'he.likes': 'x', 'fun.rps': 'fav', 'now.bosshp': 'n', 'tm.isours': 'x', 'tm.theirbest': 'x', 'tm.best': 'x', 'tm.against': 'side', 'now.middle': 'dir', 'he.killedby': 'x', 'tm.matepraise': 'x',
};
export function firstLines(bank: Bank, facts: readonly string[] | undefined, id: string): Uint8Array {
  const n = bank.lines.length, out = new Uint8Array(n), own = FIRST[id] === undefined ? null : FIRST[id].split(' ');
  if (facts === undefined) return out;
  let key = 0;
  for (let i = 0; i < facts.length; i++) if (own !== null ? own.indexOf(facts[i]) >= 0 : facts[i] !== 'name' && facts[i] !== 'me' && facts[i] !== 'game') key |= 1 << i;
  const all = new Map<number, number>(), has = new Map<number, number>();
  for (let l = 0; l < n; l++) { const c = bank.need[l]; all.set(c, (all.get(c) ?? 0) + 1); if ((bank.uses[l] & key) !== 0) has.set(c, (has.get(c) ?? 0) + 1); }
  for (let l = 0; l < n; l++) if ((bank.uses[l] & key) !== 0 && (own !== null || 2 * has.get(bank.need[l])! >= all.get(bank.need[l])!)) out[l] = 1;
  return out;
}
