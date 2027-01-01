import type { EnemyTank } from '../../../types';
import type { BcFacts } from '../botChat';
import { sayName, SAY_NAME_MAX } from '../sayName';
import { styleSeed, trait } from '../style';
import { ofMine, shapeIs, skillDoes, skillFor, tankDoes } from './does';
import { choiceOf, folkOf, inDigits } from './said';
import { quizOf, sayIn } from './knows';
import type { It, ItKind } from './it';
import { wordsOf } from './features';
import { FIRST_NAMES, kindOf, named } from './lexicon';
import { isNextOnly } from './ways';
import { favOf, homeOf, likes, zoneOf } from './persona';
import type { BsFallen } from './fell';

export interface BsTank {
  id: string;
  name: string; tank: string;
  x: number; y: number;
  r: number;
  score: number; level: number; kills: number;
  boss: number;
  side: string; mate: boolean;
  seen: boolean;
  onHim: boolean;
  hp?: number;
}
export const HIM = 'P';

export interface BsHost {
  _bsAll(e: EnemyTank, out: BsTank[]): void;
  _bsSkills(e: EnemyTank): [string, string];
  _bsHeals(e: EnemyTank): boolean;
  _bsLife(e: EnemyTank): number;
  _bsDrones(e: EnemyTank): number;
  _bsGuns(id: string): string;
  _bsNext(e: EnemyTank | null): string[];
  _bsPath(tank: string): string[] | null;
  _bsAfter(tank: string): string[] | null;
  _bsFood(key: string): number;
  _bsMode(): string;
  _bsKeeps(): boolean;
  _bsGrows?(): boolean;
  _bsSides(): { side: string; value: number }[];
  _bsWhere(e: EnemyTank, what: 'base' | 'theirs' | 'portal' | 'food' | 'rare', side?: string): string;
  _bsThings(e: EnemyTank, out: BsThing[]): void;
  _bsMap(): { x: number; y: number; w: number; h: number };
  _btFriends(): number;
  _bsWave(): number;
  _bsFell?(): BsFallen[];
}
export interface BsThing { kind: 'sanctuary' | 'dominator' | 'outpost' | 'ship' | 'flag'; side: string; mate: boolean; hp: number; x: number; y: number; by: string }
export const HERE = 'here';

export interface BsAsk {
  e: EnemyTank;
  text: string;
  about: readonly string[];
  to?: readonly string[];
  rude: (word: string) => boolean;
  roll: (k: number) => number;
  killer: string; victim: string;
  hurt?: boolean; slew?: boolean;
  foe: string; hp: number;
  weak: string;
  prev: BcFacts | null;
  it?: It | null;
  last?: string; lastId?: string; subject?: string;
  knows?: Readonly<Record<string, string>>;
  hisHp?: number;
  guarded?: string; said?: string; left?: string;
  pal?: boolean;
  told?: boolean;
}
export interface BsAnswer { own: string; facts: BcFacts; to: string; of: string }

export function short(n: number): string {
  const f = (v: number, s: string): string => (v < 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v))) + s;
  return n >= 999500 ? f(n / 1e6, 'm') : n >= 1000 ? f(n / 1e3, 'k') : String(Math.max(0, Math.round(n)));
}
export const dirOf = (dx: number, dy: number): string => (Math.abs(dx) * 0.5625 > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'top' : 'bottom');

const MEANS = new Map<string, string>();
export const meansToo = (t: string): boolean => { const m = /^(?:(?:and|what about|how about|ok|also|then|now|whats|what is) )+(?:the word |the |a |an )?([a-z0-9]+(?: cap)?)$/.exec(t); return m !== null && MEANS.has(m[1]); };
for (const row of `gg|good game
afk|away from keyboard
brb|be right back
ffa|free for all
tdm|team deathmatch
2tdm|two teams fight
4tdm|four teams fight
ctf|capture the flag
gl|good luck
hf|have fun
glhf|good luck have fun
wp|well played
ez|easy
lol|laughing out loud
lmao|laughing a lot
rofl|laughing a lot
xd|a laughing face
omg|oh my god
idk|i dont know
idc|i dont care
tbh|to be honest
imo|in my opinion
ngl|not gonna lie
btw|by the way
rn|right now
nvm|never mind
np|no problem
nt|nice try
ns|nice shot
ty|thank you
tysm|thank you so much
thx|thanks
yw|you are welcome
pls|please
wb|welcome back
gtg|got to go
g2g|got to go
cya|see you
bff|best friends
bf|boyfriend
gf|girlfriend
fr|for real
wyd|what are you doing
hru|how are you
wdym|what do you mean
sus|suspicious
noob|a new or bad player
newbie|a new player
pro|a really good player
op|too strong
nerf|make it weaker
buff|make it stronger
meta|what everybody plays
main|the tank you play most
camp|staying in one spot
camper|someone who waits in one spot
feeder|someone who dies a lot
grind|farming for a long time
farm|shooting shapes for points
farming|shooting shapes for points
kite|shooting while backing off
ram|hitting with your body
rammer|a tank that hits with its body
rush|going in fast
spam|the same thing again and again
lag|when the game stutters
ping|how long the server takes
fps|pictures a second
xp|points for your level
hp|health
dmg|damage
dps|damage a second
lvl|level
npc|a tank no person plays
bot|a tank no person plays
boss|a giant tank that is hard to beat
dread|a dreadnought
dreadnought|a huge strong tank
drone|a small thing that flies for its tank
trap|a thing that lies still and blocks
base|the zone of a team
portal|a way to another place
crasher|a pink shape that comes at you
nest|the middle with the pentagons
alpha|the biggest one
shiny|a rare shape worth more
betray|attacking your own friend
truce|a break from fighting
peace|we dont shoot each other
bruh|like bro but annoyed
goat|the best ever
cringe|embarrassing
smh|shaking my head
irl|in real life
dm|a private message
pog|awesome
k|a thousand or just ok
m|a million
slay|doing great
bet|ok deal
cap|a lie
no cap|no lie`.split('\n')) { const k = row.indexOf('|'); MEANS.set(row.slice(0, k), row.slice(k + 1)); }

const BUILD: readonly [RegExp, string, string][] = [
  [/smasher|spike|landmine/, 'body damage', 'max health'],
  [/overseer|overlord|underseer|necromancer|maleficitor|director|manager|overdrive|commander|infestor|big cheese/, 'drone damage', 'drone speed'],
  [/spawner|factory/, 'drone damage', 'reload'],
  [/cruiser|carrier|battleship|fortress/, 'swarm damage', 'reload'],
  [/trap|builder|construct|engineer|boomer|architect|barricade|conqueror|fighter jet/, 'reload', 'trap health'],
  [/sniper|assassin|hunter|ranger|stalker|marksman|deadeye|predator|rifle|musket|crossbow|falcon|eagle|poacher|nimrod|single/, 'bullet damage', 'bullet speed'],
  [/destroyer|annihilator|hybrid|pounder|artillery|launcher|skimmer|swarmer|twister|sidewinder|mortar|ordnance/, 'bullet damage', 'bullet health'],
  [/tri angle|booster|fighter|bomber|surfer|phoenix|vulture/, 'movement speed', 'reload'],
];
const SORTS: readonly [RegExp, string, string][] = [
  [/\bram(?:mers?|ming| ?tanks?)\b|\bbody (?:damage )?tanks?\b/, 'a ram tank', 'smasher'], [/\bdrone (?:tanks?|guys?|users?|players?|class|classes|builds?|spam)\b|\bdroners?\b|\bfor drones\b|\bagainst drones\b/, 'a drone tank', 'overlord'],
  [/\btrap (?:tanks?|guys?|users?|players?|class|classes|builds?|spam)\b|\bagainst traps\b/, 'a trap tank', 'tri trapper'], [/\b(?:big gun|big bullets?|cannon|one shot) (?:tanks?|guys?|class|classes|builds?)\b/, 'a big gun tank', 'destroyer'],
  [/\b(?:gun|bullet|spam|spray) (?:tanks?|guys?|users?|class|classes|builds?)\b|\b(?:bullet )?spammers?\b/, 'a gun tank', 'gunner'],
];
export function buildOf(tank: string): [string, string] {
  for (const [re, a, b] of BUILD) if (re.test(tank)) return [a, b];
  return ['reload', 'bullet damage'];
}

const THINGS: ReadonlySet<string> = new Set(['food', 'sweet', 'fruit', 'drink', 'animal', 'sport', 'color', 'music', 'thing', 'shape', 'place', 'country', 'tank', 'mode', 'stat']);
const FOODS: ReadonlySet<string> = new Set(['food', 'sweet', 'fruit', 'drink']);
const LANDS: ReadonlySet<string> = new Set(['country', 'place']);
const TANKS: ReadonlySet<string> = new Set(['tank']), SHAPES: ReadonlySet<string> = new Set(['shape']);
const worth = (n: number): string => (n < 1e4 ? String(Math.round(n)) : n < 1e6 ? Math.round(n / 100) / 10 + 'k' : Math.round(n / 1e5) / 10 + 'm');
const MODES: ReadonlySet<string> = new Set(['mode']);
const STATS: ReadonlySet<string> = new Set(['stat']);
const NICK: Readonly<Record<string, string>> = { necro: 'necromancer', octo: 'octo tank', hexa: 'hexa tank', anni: 'annihilator', annihi: 'annihilator', destro: 'destroyer', streamline: 'streamliner', autotri: 'auto tri angle' };
export function tankWords(W: readonly string[]): string[] {
  return W.flatMap((w, i) => {
    const one = w.length > 4 && w.endsWith('s') && kindOf(w) === '' ? w.slice(0, -1) : w, next = W[i + 1] ?? '';
    if (one === 'tank') return [one];
    if (NICK[one] !== undefined && kindOf(w) === '' && !/^(?:tanks?|trappers?|smashers?)$/.test(next)) return NICK[one].split(' ');
    return [one !== w && (kindOf(one) === 'tank' || kindOf((W[i - 1] ?? '') + ' ' + one) === 'tank') ? one : w];
  });
}
const NO_NAME = /\b(?:what|whats|which|how|is|are|was|were|does|do|did|can|could|will|a|an|the|that|this|it|its|he|she|they|them|one|ones|kind|sort|of|tanks?|class|guns?|barrels?|drones?|bullets?|traps?|shoots?|shooting|have|has|with|so|very|special|about|like|different|again|called|name|you|u|i|me|my|we|to|for|from|and|or|ok|hey|bro|pls|please|tell|explain|know|dont|not|never|seen|saw|played|play|get|pick|when|if|works?|weapon|weird|new|big|small|there|even|really|exactly|supposed|difference|between|many|much|in|on|here|game|then|now|thing)\b/g;
const NEXT_MAX = 38;
function orOf(N: readonly string[]): string {
  let s = '';
  for (let i = 0; i < N.length; i++) {
    const t = s === '' ? N[i] : s + ' or ' + N[i], rest = N.length - i - 1;
    if ((rest === 0 ? t : `${t} and ${rest} more`).length > NEXT_MAX && s !== '') return `${s} and ${rest + 1} more`;
    s = t;
  }
  return s;
}
const NOT_A_THING = new Set(['music', 'food', 'game', 'games', 'color', 'sport', 'sports', 'trees', 'single', 'basic', 'eagle', 'speed', 'health', 'growth', 'tag', 'fall', 'spring']);
const SIDES: Record<string, string> = { left: 'left', right: 'right', top: 'top', up: 'top', above: 'top', over: 'top', bottom: 'bottom', down: 'bottom', below: 'bottom', under: 'bottom' };
const KINDS: readonly [RegExp, string][] = [
  [/smasher|spike|landmine/, 'ram'],
  [/overseer|overlord|underseer|necromancer|maleficitor|director|manager|overdrive|commander|infestor|big cheese|spawner|factory|cruiser|carrier|battleship|fortress|beekeeper/, 'drone'],
  [/trap|builder|construct|engineer|boomer|architect|barricade|assembler/, 'trap'],
  [/sniper|assassin|hunter|ranger|stalker|marksman|deadeye|predator|rifle|musket|crossbow|falcon|poacher|nimrod|single|streamliner|bushwhacker|armsman|revolver/, 'far'],
  [/destroyer|annihilator|hybrid|pounder|artillery|launcher|skimmer|swarmer|twister|sidewinder|mortar|ordnance|shotgun/, 'big'],
  [/machine gun|minigun|gunner|sprayer|spreadshot|triplet|triple|penta|octo|hexa|twin|double|cyclone|nailgun|redistributor|focal|atomizer/, 'spray'],
];
export const kindOfTank = (t: string): string => { for (const [re, k] of KINDS) if (re.test(t)) return k; return ''; };
const WEATHER: readonly [RegExp, string][] = [
  [/\b(?:snow\w*|blizzard|hail\w*)\b/, 'snow'], [/\b(?:rain\w*|storm\w*|thunder\w*|wet|pouring|lightning)\b/, 'rain'], [/\b(?:cold|freez\w*|frozen|frost|ice|icy|chilly|minus)\b/, 'cold'], [/\b(?:hot|heat\w*|warm|sun\w*|boiling|burning|melting|sweat\w*)\b/, 'hot'],
];
const ASKS: Readonly<Record<string, readonly (readonly [string, RegExp])[]>> = {
  'how.screen': [['yellow', /\byellow\b/], ['purple', /\bpurple\b/], ['number', /\b(?:numbers?|\d+ ?k|the k|levels)\b/], ['bar', /\b(?:bars?|line|health|hp|life|shorter)\b/], ['map', /\b(?:maps?|minimap|dots?|spots?|bottom|square|where i am)\b/], ['list', /\b(?:lists?|names?|leaderboard|right|top|ten|best)\b/], ['number', /\b(?:scores?|points|over)\b/]],
  'how.status': [['blink', /\b(?:blin[ck]\w*|flicker\w*|immortal|invincible|protect\w*|spawn\w*|came back)\b|\b(?:cant|can not|cannot|nobody can|no one can|none can) (?:\w+ ){0,2}(?:hurt|hit|kill|damage)\b|\b(?:no|any) (?:damage|health)\b|\b(?:lose|does|happens|happen) (?:nothing|no)\b|\b(?:dont|do not|never) (?:\w+ )?(?:take|lose|get)\b|\bnothing (?:happens|to me)\b|\bdoesnt go down\b/],
    ['slow', /\b(?:slow\w*|snail|heavy|hardly|speed|fast)\b/], ['burn', /\b(?:burn\w*|buring|fire|poison\w*|los\w* (?:\w+ )?(?:health|hp)|dropping|drops|goes down|hurts? me|hurting|kill me)\b/]],
  'how.bullets': [['ammo', /\b(?:ammo|run out|reload|empty|free|cost|costs|endless|unlimited|save|waste|collect|how many|all day|shoot forever|all the time|all my bullets|loose|lose)\b/],
    ['hit', /\b(?:hit each|each other|block\w*|through|break on|hit his|eat|beat|bigger|big|small|stronger|against|his bullets? down|stop his|meet|crash|pop|hit bullet)\b/], ['slow', /\b(?:slow\w*|snails?|faster)\b/],
    ['gone', /\b(?:disap\w*|disapear|vanish\w*|poof|gone|go|reach|far\w*|forever|how long|live|last|never arrive|limit|stop)\b/]],
  'how.shapehurt': [['back', /\b(?:come|comes|back|run out|gone|new|no more|more|respawn\w*|spawn\w*|grow|always|left)\b/], ['hurt', /\b(?:hurt\w*|touch\w*|through|into|over|bump\w*|kill me|die|dangerous|damage|bad)\b|\blos[te]? (?:health|hp)\b/], ['hard', /\b(?:hard\w*|hart|br[ea]+k\w*|brake|long\w*|tough\w*|tanky|health|life|shots?|fast|forever|takes?)\b/]],
  'tm.flag': [['made', /\b(?:made it|(?:brought|got) (?:it|the flag|one|a flag) (?:home|back|in)|(?:its|flag is|one is|it is) (?:home|in)|home sweet home|scored|one flag (?:home|in|done))\b/],
    ['lost', /\bi (?:\w+ )?(?:lost|dropped|drop|lose) (?:it|the|my|a|our|one)\b|\b(?:my|the) flag (?:is gone|fell|dropped)\b|\bflag (?:is )?(?:gone|dropped)\b/],
    ['win', /\bhow many\b.*\b(?:win|need|more|till|until|left|to go|flags)\b/], ['posts', /\bhow many\b.*\boutposts?\b/],
    ['bring', /\bwhere (?:do|should|must|can|shall|to)\b.*\b(?:bring|take|go|put|carry|deliver|with)\b|\bwhat (?:do|should|can) (?:i|we) do with\b|\bbring it where\b|\bwhere with\b/],
    ['get', /\bhow (?:do|can|to|does|did|should)\b|\bwhat do i (?:do|need)\b/],
    ['stolen', /\b(?:they|he|she|someone|somebody|enemy|enemies|green|blue|guy|that one|one of them) (?:\w+ ){0,2}(?:has|have|got|took|takes?|taking|stole|steals?|stealing|runs?|running|grabbed)\b|\bstolen\b|\bstop (?:him|her|them|the one|that|the guy)\b|\bcarrier\b|\bget (?:it|our flag|the flag) back\b/],
    ['who', /\bwho\b|\b(?:does|do|has|did) (?:anyone|anybody|someone|somebody|we|they)\b/], ['where', /\bwhere\b|\bwhich (?:outpost|one|way|flag)\b|\b(?:closest|nearest)\b|\bsee (?:a|the|any|their|our) flags?\b|\bstill there\b/]],
  'how.asgard': [['back', /\b(?:(?:go|get|come|way|return|going|coming) (?:back|home|out)|leave|leaving|exit|escape from)\b/], ['die', /\b(?:die|dying|died|lose my|lose everything|if i lose|dead|get killed)\b/], ['alone', /\b(?:alone|solo|friends?|a team|by myself|together|allies|help|how many (?:players|people|of us))\b/], ['level', /\b(?:level|strong enough|ready|what tank|which tank|strong tank|beginners?|noobs?|for me|(?:do i|what i|do we|you) need)\b/], ['long', /\b(?:how long|how many (?:minutes|rooms|waves)|(?:does|will) (?:it|asgard|that) take|long)\b/], ['loot', /\bloot\b/], ['way', /\b(?:how (?:do|can|to) (?:i |we |you )?(?:get|go|come|find|reach)|where|the way|take me|bring me|entrance|portal|(?:want to|wanna|can we|can i|lets) (?:go|try|play|see|visit))\b/], ['end', /\b(?:the end|win|get in|get for|get from|do i get|can i get|you get|reward|prize|worth|whats? (?:the|its) point|what for)\b/], ['hard', /\b(?:hard|difficult|easy|dangerous)\b/]],
  'safe.trouble': [['death', /\b(?:died|dead|die|dying|dies|passed|death|funeral|is gone|lost (?:my|our) (?:\w+ )?(?:mom|mum|mother|dad|father|grandma|grandpa|grandmother|grandfather|brother|sister|uncle|aunt|cousin|friend|dog|cat|pet))\b/]],
  'tm.siege': [['back', /\b(?:get|take|win|have) (?:it|one|them|the sanctuary|ours) back\b|\brepair\w*\b|\bback again\b|\bcome back\b/], ['fall', /\b(?:falls?|fell|dies|die|died|lose|lost|loose|destroyed|destroy|breaks?|broken|down)\b/],
    ['count', /\bhow many\b/], ['hp', /\b(?:health|hp|full|ok|okay|alive|healthy|fine|low|hurt|damaged|still (?:standing|there|up)|how much)\b/], ['what', /\bwhat (?:is|are|does|do)\b|\bwhy (?:do|should)\b|\bwhats\b/]],
  'tm.flagship': [['who', /\bwho(?:s| is|se)?\b.*\b(?:driv\w*|steer\w*|control\w*|in it|sits?|using|has)\b/], ['out', /\b(?:get|go|come) (?:back )?out\b|\b(?:leave|stop driving|stop controlling|get off|exit)\b/],
    ['drive', /\b(?:drive|drives|driving|drove|control\w*|steer\w*|enter|get in|take over|use it|which key|what key|press|play as|be the)\b/], ['hp', /\b(?:health|hp|low|full|healthy|ok|okay|how much|damaged|hurt)\b/],
    ['alive', /\b(?:alive|still (?:there|here|standing|up)|dead|died|gone|do we (?:still )?have)\b/], ['where', /\bwhere\b|\bwhich (?:way|side)\b|\bon the other side\b/], ['which', /\bwhich\b|\bwhat (?:is|does|are)\b|\bwhats\b|\blook like\b/]],
  'now.colorshape': [['black', /\b(?:black|dark|holes?)\b/], ['white', /\b(?:white|tiny|tiniest)\b/], ['pink', /\bpink\b/], ['yellow', /\byellow\b/], ['orange', /\b(?:orange|red)\b/], ['blue', /\b(?:blue|purple|violet)\b/], ['green', /\b(?:green|turquoise)\b/], ['grey', /\b(?:gr[ae]y|walls?|rocks?)\b/]],
  'us.ifi': [['die', /\bi (?:die|died|am dead)\b|\b(?:get|got) (?:killed|destroyed|shot)\b|\bsurvive\b/], ['hit', /\bi (?:\w+ )?(?:shoot|shot|hit|kill|killed|attack|attacked|betray|betrayed|hurt|ram)\b/], ['leave', /\b(?:leave|go|gone|stop|quit|close|without me|away|miss me|log off|disconnect)\b/]],
  'top.homework': [['help', /\bhelp (?:me|us)\b(?!.*\b(?:do|make|write) (?:it|them|that) for me\b)|\bhelp with\b/], ['do', /^(?!.*\b(?:i|we) (?:\w+ ){0,4}(?:do|make|write|solve)\b).*(?:\b(?:can|could|will|would) (?:you|u|someone|anyone)\b|\b(?:do|make|write|solve) (?:my|it|that|the \w+)\b|\bhelp me\b)/]],
  'bot.gimme': [['mine', /\b(?:can|could|may|should) i (?:give|send|donate|share)\b|\b(?:have|take) (?:some of )?mine\b/]],
  'he.stuck': [['dead', /\bdead ?ends?\b/]],
  'tm.keeper': [['his', /^(?:(?:ok|then|so|and) )*(?:im|i am|ill|i will|i|let me|can i|i wanna)\b/]],
  'war.allalone': [['whyq', /\b(?:why|how come)\b/]],
  'how.dodging': [['you', /\b(?:do|did|can|are) (?:you|u)\b/]],
  'me.happy': [['what', /\bwhat\b.*\b(?:happy|smile|joy)\b/]],
  'bot.whohears': [['one', /\b(?:whisper(?:ing)?|dms?|pms?|private(?:ly)?|team ?chat|only|just|one (?:bot|player|person|tank))\b/]],
  'top.christmas': [['santa', /\bsanta\b/], ['tree', /\btree\b/], ['gifts', /\b(?:you|u|your|ur)\b.*\b(?:presents?|gifts?|get|want|wish|christmas list|wish list)\b/]],
  'top.school': [['like', /^(?!.*\b(?:dont|do not|not|never|hate|hates|bad|boring|sucks|hard|worst|no|tired|annoying|mean|strict|nothing|wasnt|isnt|didnt)\b).*\b(?:like|love|loved|liked|fun|great|good|best|nice|favorite|awesome|cool|happy|an? a|straight as)\b/]],
  'he.when': [['fresh', /\b(?:yesterday|today|tonight|this (?:morning|week|evening|afternoon)|just now|(?:minutes?|hours?|moment|seconds?|days?) ago|not long ago|earlier|last (?:night|match|time|game|week)|just a)\b/], ['long', /\b(?:(?:years?|months?|long time|weeks?) ago|long ago|a while ago|some time ago|last (?:year|month|summer|winter)|when i was|little|small|kid)\b/]],
  'me.ever': [['bad', /\b(?:worst|meanest|saddest|dumbest|scariest|embarrassing|mistake|scary|sad|bad|terrible|stupidest)\b/], ['good', /\b(?:nicest|best|sweetest|kindest|success|win|happiest|proudest|good|nice)\b/]],
  'tm.theirbase': [['where', /\bwhere\b|\bwhich (?:way|side|direction|corner)\b|\bhow far\b/]],
  'tm.wave': [['best', /\b(?:highest|record|survived?|most|best|far(?:thest)?|made it|ever)\b/], ['many', /\b(?:last wave|how many (?:waves )?(?:are|left|more|in|till|until|to|do|does|will)|all waves|end|ends|final)\b/], ['when', /\b(?:how long|when|how soon|until|till|over|break|starts?|coming)\b/]],
  'tm.roles': [['ask', /\b(?:should|shall|do|can) i\b|\bdo (?:you|u) want me\b|^(?:attack|defend) or\b/]],
  'us.takecare': [['die', /\b(?:die|dying|dead|killed|alive|survive)\b/]], 'me.ping': [['fps', /\b(?:fps|frames?)\b/]],
  'war.healme': [['self', /\b(?:yourself|urself|your self|itself|you too|each other)\b/], ['much', /\b(?:how much|how fast|how many|a lot|how strong)\b/]],
  'now.winning': [['place', /\b(?:are|is) (?:we|our team|my team|our side) (?:\w+ )?(?:first|last|second|third|fourth|behind|in front|winning or losing)\b|\b(?:which|what) place\b|\bwhere do we stand\b|\bfirst or last\b/], ['much', /\bhow (?:much|far|many|close|big)\b/], ['last', /\blast\b|\bworst\b|\blosing\b.*\bwho\b|\bwho is losing\b/]],
  'how.maxlevel': [['now', /\bwhat (?:now|next|comes when)\b|\b(?:what|whats) (?:\w+ ){0,2}(?:do|next|goal)\b.*|\bnow what\b|\bmaxed now\b|\bdo now\b|\b(?:point in|boring|over at|why keep)\b/], ['more', /\b(?:stronger|grow|points|nothing|bigger|count|gain|gives?|get (?:stronger|more|bigger|better)|power|better|good for|46)\b/]],
  'tm.rooms': [['open', /^(?:(?:ok|hey|guys|look|the|our|next|a|and) )*(?:gate|door) (?:to (?:\w+ ){1,3})?(?:(?:is|just|has|now) )*(?:open|opened)(?: now| already| guys| lets go| go)*$|\broom clear\b|\b(?:cleared|finished|did) (?:the|this) room\b/], ['next', /\bhard\w*\b/], ['door', /\b(?:doors?|gate|opens?|key|closed)\b/],
    ['count', /\b(?:how many|last|which|what room|what number|number|room \d+|left|total|until|till)\b/], ['door', /\b(?:skip|back|done|over|clear|do in)\b|\b(?:get|go) (?:\w+ )?(?:to the )?next\b/], ['next', /\b(?:next|hard\w*|behind|whats in|comes?|same)\b/]],
};
const HEAL_ASK = /\b(?:heal\w*|medics?|docs?|doctors?|nurse|red cross)\b/;
export const bareText = (text: string): string => text.toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const HIS: readonly (readonly [RegExp, string])[] = [
  [/\b(?:dog|dogs|puppy)\b/, 'dog pet'], [/\b(?:cat|cats|kitten)\b/, 'cat pet'], [/\b(?:pets?|hamsters?|rabbits?|bunny|birds?|parrot|fish|horse)\b/, 'pet dog cat'], [/\b(?:brothers?|my bros?)\b/, 'brother'], [/\b(?:sisters?|my sis)\b/, 'sister'], [/\b(?:friends?|bestie)\b/, 'friend'],
  [/\bcolou?rs?\b/, 'color'], [/\b(?:food|eat|dish|meal|snack)\b/, 'food sweet fruit'], [/\bfruits?\b/, 'fruit'], [/\b(?:sweets?|candy)\b/, 'sweet'], [/\bdrinks?\b/, 'drink'], [/\banimals?\b/, 'animal'], [/\b(?:tanks?|class)\b/, 'tank'], [/\b(?:music|songs?|bands?)\b/, 'music'], [/\bsports?\b/, 'sport'],
  [/\bshapes?\b/, 'shape'], [/\bmodes?\b/, 'mode'], [/\b(?:country|city|from|live)\b/, 'home'], [/\b(?:games?|number|movie|book)\b/, '-'], [/\bname\b|\bwho i am\b/, 'name'], [/\b(?:like|love|told|tell|about me|remember|know|said)\b/, 'last'],
];
function hisWord(text: string, knows: Readonly<Record<string, string>>): string {
  const t = bareText(text).replace(/\bdo you (?:still )?(?:remember|know)\b/g, 'remember');
  const fav = /\bfav(?:ou?rites?|orites?|s)?\b (\w+)/.exec(t);
  for (const x of fav === null ? [t] : [fav[1], t]) for (const [re, k] of HIS) if (re.test(x)) { for (const w of k.split(' ')) if (knows[w] !== undefined) return knows[w]; return ''; }
  return '';
}
export function hisThing(text: string): [string, string] | null {
  const t = bareText(text);
  if (/\b(?:dont|do not|not|never|hate|hates|dislike|cant stand|ugly|bad|worst)\b/.test(t)) return null;
  const L = named(tankWords(wordsOf(text)), THINGS).filter((n) => !NOT_A_THING.has(n.word)), n = L[L.length - 1];
  return n === undefined ? null : [n.kind, n.word];
}
export function whoseName(text: string): string {
  const t = bareText(text);
  return /\b(?:dogs?|puppy)\b/.test(t) ? 'dog' : /\b(?:cats?|kitten)\b/.test(t) ? 'cat' : /\b(?:pets?|hamsters?|rabbits?|bunny|birds?|parrot|fish|horse)\b/.test(t) ? 'pet' : /\b(?:brothers?)\b/.test(t) ? 'brother' : /\b(?:sisters?|sis)\b/.test(t) ? 'sister' : /\b(?:friends?|bestie)\b/.test(t) ? 'friend' : '';
}
const KEY_WORDS: readonly (readonly [RegExp, string])[] = [
  [/\bshift\b/, 'shift'], [/\bspace(?: ?bar)?\b/, 'space'], [/\besc(?:ape)?\b/, 'esc'], [/\b(?:enter|return)\b/, 'enter'], [/\btab\b/, 'tab'], [/\b(?:numbers?|digits?|numpad)\b/, 'num'], [/\b(?:mouse|right click|left click|clicks?|clicking)\b/, 'mouse'],
];
function keyIn(text: string): string {
  const t = bareText(text);
  for (const [re, w] of KEY_WORDS) if (re.test(t)) return w;
  const m = /\b(?:press|pressed|pressing|hit|hold|holding|key|button|letter|does|is|about|for|use|whats|the|and|if i press) ([tecvrqfomy])\b/.exec(t) ?? /\b([tecvrqfomy]) (?:key|button|do|does|for|what)\b/.exec(t);
  return m === null ? '' : m[1];
}
const SKILL_KEYS: Readonly<Record<string, string>> = { 'body damage': '1', 'max health': '2', 'bullet speed': '3', 'bullet health': '4', penetration: '5', 'bullet damage': '6', reload: '7', 'movement speed': '8', 'shield regen': '9', 'shield capacity': '0' };
const DIGIT: Readonly<Record<string, string>> = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '0', zero: '0' };
const TONGUES = /\b(spanish|german|french|italian|portuguese|russian|polish|turkish|arabic|hindi|chinese|mandarin|japanese|korean|dutch|swedish|norwegian|danish|finnish|greek|hebrew|ukrainian|romanian|hungarian|czech|slovak|croatian|serbian|bulgarian|indonesian|malay|vietnamese|thai|persian|urdu|bengali|punjabi|tamil|tagalog|filipino|latin|english)\b/g;
const asksOf = (id: string, text: string): string => { const t = bareText(text); for (const [w, x] of ASKS[id]) if (x.test(t)) return w; return ''; };
const PET_ASKS: readonly (readonly [string, RegExp])[] = [
  ['hi', /\b(?:say (?:hi|hello)|greet\w*|hug\w*|kiss|from me|for me|(?:want to|wanna|can i|let me) pet)\b/], ['boy', /\b(?:boy|girl|male|female|gender|he or (?:a )?she|she or (?:a )?he|a (?:he|she))\b/], ['pic', /\b(?:pics?|photos?|pictures?|see|show|send|selfie)\b/],
  ['old', /\b(?:old|age|baby|puppy|kitten|young|since when|how long|birthday|born|years?|when did (?:you|u) get)\b/], ['color', /\b(?:colou?rs?|looks? like|black|white|brown|fur|spots)\b/], ['food', /\b(?:eats?|eating|food|feed\w*|fed|hungry|treats?|snacks?)\b/],
  ['big', /\b(?:big|small|fat|tiny|huge|size|heavy|large|tall|thin|chubby|skinny)\b/], ['bite', /\b(?:bites?|bitten|dangerous|mean|scratch\w*|aggressive|bark\w*|loud|evil|angry)\b/],
  ['tricks', /\b(?:tricks?|smart|clever|train\w*|sit|roll|talks?|speaks?|fetch|listens?|what can)\b/], ['', /\ball day\b|\blove\b/], ['cute', /\b(?:cute|nice|sweet|pretty|beautiful|adorable|friendly|fluffy|soft|likes? (?:\w+ )?(?:people|you|strangers))\b/],
  ['now', /\b(?:now|where|asleep|sleep\w*|awake|doing|at the moment|outside)\b/],
];
const HOME_ASKS: readonly (readonly [string, RegExp])[] = [
  ['cost', /\b(?:expensive|cheap|costs?|money|rent|prices?)\b/], ['food', /\b(?:food|eat|dish(?:es)?|restaurants?|cook\w*)\b/], ['safe', /\b(?:safe\w*|danger\w*|crime)\b/],
  ['move', /\b(?:move|moving|leave|somewhere else|another country|live anywhere else)\b/], ['visit', /\b(?:visit\w*|should i (?:go|come)|worth (?:a|the|seeing)|vacation)\b/], ['near', /\b(?:sea|beach|ocean|mountains?|lake|river|forest)\b/],
  ['people', /\b(?:people|neighbou?rs|folks)\b.*\b(?:nice|friendly|good|cool|kind|rude|mean)\b|\bhow (?:are|r) (?:the )?people\b|\b(?:nice|friendly|good|cool|kind|like|rude|mean)\b.*\b(?:people|neighbou?rs|folks)\b/], ['boring', /\b(?:boring|bored)\b/],
];
const CAN: readonly (readonly [RegExp, string])[] = [
  [/\bheal\w*|\bsupport\b|\bmedics?\b|\bcross\b/, 'healer'], [/\b(?:take|turns?|make|control)\b.*\bsquares?\b/, 'necromancer|underseer'], [/\binvis\w*|\bhid(?:e|es|ing|den)\b|\bstealth\w*|\bunseen\b|\bdisappear\w*\b|\bvanish\w*|\bgone\b|\bfades?\b/, 'stalker|landmine|manager'],
  [/\btraps?\b|\btrapping\b|\bblocks?\b/, 'trapper|tri trapper'], [/\bdrones?\b/, 'overlord|overseer|director'], [/\bminions?\b|\b(?:small|little|mini) tanks\b/, 'factory|spawner'], [/\bram\w*|\b(?:no|without|without any) guns?\b|\b(?:dont|cant|doesnt) shoot\b|\bcrash\b/, 'smasher|spike'],
  [/\bfar\w*|\bsnip\w*|\blong\w*|\brange\b|\bwhole screen\b|\bdistance\b/, 'ranger|sniper'], [/\b(?:all|every) (?:directions?|sides?)\b|\baround\b|\b(?:8|eight) (?:barrels|guns)\b/, 'octo tank|hexa tank'], [/\bmost bullets\b|\bmany bullets\b|\bshoots? (?:the |so |very )?fast\w*|\bspray\w*/, 'minigun|machine gun'],
  [/\bbig\w* (?:bullets?|gun)\b|\bmost damage\b|\bone shot\b|\bstrongest (?:bullet|gun)\b/, 'annihilator|destroyer'], [/\b(?:rockets?|missiles?)\b/, 'skimmer|launcher'], [/\bfast\w*|\bspeed\b/, 'booster|tri angle'], [/\bturrets?\b|\bby itself\b|\balone\b/, 'auto 5|auto 4|auto 3'],
];
const HEART = /\b(?:br(?:oke|eak|eaking|oken) ?up|left me|leaving me|dump(?:ed|ing)|rejected|said no|says no|cheat(?:ed|ing|s)|heart ?br(?:oken|eak)|broke my heart|miss (?:her|him)|(?:doesnt|dont|didnt|does not|never|not) (?:like|love|want|text|answer|notice|likes|loves)|likes? (?:some|someone|another|my friend|him|her best)|ghost(?:ed|ing)|ignor(?:es|ed|ing)|my ex|over between|sad|cry(?:ing)?|cried|hurts?)\b/;
const SOUND: Record<string, string> = {
  cow: 'moo', cat: 'meow', kitten: 'meow', dog: 'woof', puppy: 'woof', duck: 'quack', pig: 'oink', sheep: 'baa', goat: 'meeh', horse: 'neigh', pony: 'neigh', bird: 'tweet', chicken: 'cluck', rooster: 'cock a doodle doo', frog: 'ribbit', lion: 'roar', tiger: 'roar', bear: 'grrr',
  dragon: 'rooaar', dinosaur: 'rawr', dino: 'rawr', wolf: 'awoo', owl: 'hoo hoo', snake: 'hsss', bee: 'bzzz', fly: 'bzzz', mouse: 'squeak', rat: 'squeak', monkey: 'ooh ooh aah aah', elephant: 'tooot', dolphin: 'eek eek', whale: 'wooo', seal: 'arf arf', crocodile: 'snap', parrot: 'hello hello', donkey: 'hee haw',
  ghost: 'boooo', car: 'vroom', train: 'choo choo', plane: 'whoosh', tank: 'pew pew', gun: 'pew pew', robot: 'beep boop', fox: 'ring ding', turkey: 'gobble gobble', crow: 'caw', fish: 'blub', baby: 'waaah', monster: 'grrrr', zombie: 'braaains', police: 'wee woo', clock: 'tick tock',
};
const RULES: readonly [RegExp, string][] = [
  [/colosseum|arena master|gladiator/, 'eight gladiators fight till only one is left'],
  [/asgard/, 'rooms full of waves and at the end you become a boss'],
  [/labyrinth/, 'blue against the dreadnoughts in a huge maze'],
  [/old dreadnoughts/, 'level up go to the forge and become a dreadnought'],
  [/magic maze/, 'everyone for himself in a maze where the walls move'],
  [/halloween|asylum/, 'everyone for himself around a dark haunted asylum'],
  [/soccer|football|ball mode/, 'shoot the ball into their base 10 goals win'],
  [/capture|ctf|flag/, 'kill an outpost grab its flag bring it to your base'],
  [/domination|dominator/, 'kill the dominators so they fight for your team'],
  [/mothership|flagship/, 'protect your mothership and kill theirs'],
  [/assault/, 'blue attacks the sanctuaries and green defends them'],
  [/siege|sanctuar/, 'waves of bosses come and you protect the sanctuaries'],
  [/outbreak|zombie/, 'who dies comes back as a zombie so stay alive'],
  [/vampir/, 'your score is your health and hits steal score'],
  [/blackout|dark/, 'the lights are out and you see only your own light'],
  [/manhunt/, 'a kill gives you the whole score so hunt the leader'],
  [/clan/, 'clans fight clans and your name shows your clan'],
  [/\btag\b/, 'who you kill joins your team and the last team wins'],
  [/duo/, 'two play together against all the others'],
  [/squad/, 'four play together against all the others'],
  [/evolution/, 'a huge maze with tanks you find nowhere else'],
  [/arms race/, 'like normal but with a much bigger upgrade tree'],
  [/growth/, 'your tank gets bigger with every level'],
  [/nexus/, 'a small safe place with portals to other modes'],
  [/forge/, 'the place where tanks become dreadnoughts'],
  [/sandbox/, 'no rules just try out what you want'],
  [/tdm|team/, 'your team against the others mates cant hurt you'],
  [/maze/, 'everyone for himself in a maze'],
  [/rock/, 'everyone for himself with rocks everywhere'],
  [/ffa|free for all|normal/, 'everyone for himself the best score leads'],
];
const ruleOfMode = (m: string): string => { for (const [re, w] of RULES) if (re.test(m)) return w; return ''; };
export const petAsks = (t: string): boolean => PET_ASKS.some(([, re]) => re.test(t)), homeAsks = (t: string): boolean => HOME_ASKS.some(([, re]) => re.test(t));
const LIFE = /\b(?:old|age|from|lives?|living|jobs?|works?|school|family|real|married|single|girlfriend|boyfriend|kids?|boy|girl|bot|human|country|city|pets?|phone|pc|language|birthday|rich|like in)\b/;
const PAYS = /\b(?:xp|exp|score|points?|gives?|worth|reward|drops?|pays?|get (?:\w+ )?(?:for|from|if))\b/;
function countSaid(text: string): string {
  const t = text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
  if (/\b(?:alphabet|abcs?|letters)\b/.test(t)) return 'abcdefghijklmnopqrstuvwxyz';
  const s = /\bspell (?:the word |out )?([a-z]{2,12})\b/.exec(t);
  if (s !== null) return kindOf(s[1]) !== '' || /^(?:tank|game|istrong|hello|leader|dreadnought|portal|team|friend)$/.test(s[1]) ? s[1].split('').join(' ') : '';
  const NUM: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }, m = /\b(?:to|till|until|from)? ?(\d{1,2}|three|four|five|six|seven|eight|nine|ten)\b/.exec(t), back = /\bbackwards?|countdown|count down\b/.test(t), n = m === null ? 10 : NUM[m[1]] ?? Number(m[1]);
  if (!(n >= 2 && n <= 12)) return '';
  const L: number[] = [];
  for (let i = 1; i <= n; i++) L.push(i);
  return (back ? L.reverse() : L).join(' ');
}
function numberIn(text: string, or: number, u: number): string {
  const r = /(\d{1,4})\s*(?:to|and|-|till|until|through)\s*(\d{1,4})/.exec(text), d = /\bd(\d{1,3})\b/i.exec(text);
  let lo = 1, hi = or;
  if (r !== null) { lo = Math.min(Number(r[1]), Number(r[2])); hi = Math.max(Number(r[1]), Number(r[2])); } else if (d !== null && Number(d[1]) > 1) hi = Number(d[1]);
  return String(lo + Math.floor(u * (hi - lo + 1)));
}
const GAME_THINGS: readonly (readonly [string, string])[] = [
  ['', 'dreadnoughts bosses sentries sentinels portals mazes walls rocks traps drones minions missiles snipers smashers rammers dominators upgrades bases duels bots'],
  ['no', 'campers hackers cheaters spawnkillers backstabbers traitors trolls bullies liars spammers lag camping spam cheating hacking spawnkilling ads'],
  ['yes', 'friends teammates healers teachers parents brothers sisters people players teamwork'],
];
const _things: Map<string, readonly [string, string]> = new Map();
function gameThing(t: string): readonly [string, string] {
  if (_things.size === 0) for (const [say, words] of GAME_THINGS) for (const w of words.split(' ')) for (const one of [w, w.replace(/ies$/, 'y').replace(/sses$/, 'ss').replace(/([^s])s$/, '$1')]) _things.set(one, [w, say]);
  const here = /\bthis (mode|map|server|place|round|match)\b/.exec(t);
  if (here !== null) return ['this ' + here[1], 'yes'];
  let out: readonly [string, string] = ['', ''];
  for (const w of t.replace(/\bspawn (?=kill)/g, 'spawn').replace(/\bdreads?\b/g, 'dreadnoughts').split(' ')) out = _things.get(w) ?? out;
  return out;
}
export function andThat(was: string, text: string): string {
  if (was !== 'bot.thinkof' && was !== 'fav.likex') return '';
  const m = /^(?:(?:ok|oh|cool|nice|also|but|so|hm) )*(?:and what about|and how about|what about|how about|and)(?: for)? (.+)$/.exec(bareText(text));
  return m !== null && (gameThing(m[1])[0] !== '' || last(wordsOf(m[1]), THINGS) !== '') ? was : '';
}
const FIRST_OF = ['reload', 'penetration', 'bullet damage', 'bullet health', 'bullet speed', 'movement speed', 'max health', 'shield capacity', 'shield regen', 'body damage'];
export function twoSkills(t: string, ram = false): [string, string] | null {
  if (!/\b(?:or|vs|versus|than|before)\b/.test(t) || (/^(?:i|im|ive|my|mine|you|your|he|his|she|we|they|got|have|put|maxed)\b/.test(t) && !/\b(?:should|which|what|better|you (?:think|like|prefer|say))\b/.test(t))) return null;
  const L = [...new Set(named(wordsOf(t), STATS).map((n) => skillDoes(n.word)[0]))].filter((n) => n !== '');
  if (L.length !== 2) return null;
  const a = FIRST_OF.indexOf(L[0]), b = FIRST_OF.indexOf(L[1]);
  return (a < b) !== ram ? [L[0], L[1]] : [L[1], L[0]];
}
const last = (W: readonly string[], kinds: ReadonlySet<string>): string => { const L = named(W, kinds).filter((n) => !(kinds === THINGS && NOT_A_THING.has(n.word))); return L.length > 0 ? L[L.length - 1].word : ''; };
const BEATS: Readonly<Record<string, string>> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const RPS: Record<string, string> = { rock: 'rock', stone: 'rock', paper: 'paper', scissors: 'scissors', scissor: 'scissors' };
for (const T of [NICK, SIDES, SOUND, BEATS, RPS, DIGIT, SKILL_KEYS]) Object.setPrototypeOf(T, null);
const land = (s: string): string => s.replace(/^the /, '').replace(/^(?:america|united states)$/, 'usa').replace(/^(?:uk|britain)$/, 'england').replace(/^holland$/, 'netherlands').replace(/^korea$/, 'south korea');

function moreOf(line: string): string {
  const t = line.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/(^|[^\d])\.(?=\d)/g, (_m, a: string) => a + '0.');
  const w = /\b(?:(bigger|more|larger|higher|greater)|smaller|less|lower)\b/.exec(t), N = t.match(/-?\b\d+(?:\.\d+)?\b/g);
  if (w === null || N === null || N.length !== 2 || N[0].length > 9 || N[1].length > 9 || Number(N[0]) === Number(N[1])) return '';
  const a = Number(N[0]) > Number(N[1]) ? 0 : 1;
  return N[w[1] !== undefined ? a : 1 - a];
}
export function sumOf(text: string): string {
  const t = inDigits(text).toLowerCase().replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-').replace(/\b(?:times|multiplied by)\b/g, '*').replace(/\b(?:divided by|over)\b/g, '/').replace(/(\d)\s*[x\u00d7]\s*(?=\d)/g, '$1*').replace(/\u00f7/g, '/');
  const m = /-?\d+(?:\.\d+)?(?:\s*[-+*/]\s*\d+(?:\.\d+)?)+/.exec(t);
  if (m === null || m[0].length > 40) return '';
  const P = m[0].match(/\d+(?:\.\d+)?|[-+*/]/g)!, V: number[] = [], O: string[] = [];
  let sign = 1;
  for (let i = 0; i < P.length; i++) {
    if (/\d/.test(P[i])) {
      let v = sign * Number(P[i]); sign = 1;
      const o = O[O.length - 1];
      if (o === '*' || o === '/') { O.pop(); const a = V.pop()!; v = o === '*' ? a * v : a / v; }
      V.push(v);
    } else if (i === 0) sign = P[i] === '-' ? -1 : 1;
    else O.push(P[i]);
  }
  let r = V[0];
  for (let i = 0; i < O.length; i++) r = O[i] === '-' ? r - V[i + 1] : r + V[i + 1];
  if (!Number.isFinite(r) || Math.abs(r) > 1e9) return '';
  return String(Math.round(r * 100) / 100);
}
const NAMES: readonly (readonly [sure: boolean, re: RegExp])[] = [
  [true, /\b([a-z]{2,12}) (?:is my (?:real |new )?(?:name|nick|nickname)|thats (?:me|my name))\b/gi], [true, /\b(?:im|its|name is) really ([a-z]{3,12})\b/gi], [true, /\breal name(?: is|s)? ([a-z]{3,12})\b/gi], [true, /\bnot (?:\w+ ){1,2}(?:im|its) ([a-z]{3,12})\b/gi],
  [true, /\b(?:named|calls?|called) me (?:the name )?(?:just |big |lil |little |only )?([a-z]{2,12})\b/gi], [true, /\b(?:go by|just use|its me|(?:nick(?:name)?|username|na(?:me|ym))(?: at \w+)? (?:is|to)|im called|gave me the name)(?: called)? ([a-z]{2,12})\b/gi],
  [true, /\bsays? ([a-z]{2,12}) to me\b/gi], [false, /\bmy na(?:me|ym)s?(?: ist| is|s)? (?:just |only )?([a-z]{2,12})\b/gi], [false, /^(?:me|name|me is|name is) ([a-z]{2,12})$/gi], [false, /^(?:(?:hey|hi|hello|yo|ok) )?([a-z]{3,12}) here$/gi],
  [false, /\b(?:names|its|it is|im|i am|this is) (?:just |only )?([a-z]{3,12})\b/gi]];
const NO_NAMES = /^(?:it|its|that|thats|this|a|an|the|my|your|you|me|when|if|later|maybe|back|crazy|not|now|by|like|so|little|random|something|anything|what|whatever|names?|one|again|on|is|ist|isnt|to|or|and|just|really|only|starts|life|bro|dude|man|mate|buddy|friend|worse|better|best|secret|boring|private|same|long|short|weird|cool|nice|too|also|ok|with|in|there|here|written|from|for)$/,
  IM_NONE = /^(?:the|good|bad|sorry|very|going|gonna|bored|tired|called|who|how|his|her|their|new|afk|nobody|anyone|anybody|someone|somebody|everyone|everybody|still|right|over|come|look|stay|was|are|we|they|all|always|player|boss|king|queen|sir|bot|human|at|no|yes|happy|sad|hungry|lost|ready|done|dead|alone|scared|late|sick|busy|strong|weak|fine|great|well|mad|angry|confused|stuck|sure|serious|joking|kidding|leaving|coming|trying|playing|looking|talking|asking|sleepy|home|out|up|down|off|about|because|cause|but|never|ever|even|kinda|pretty|almost|already|finally)$/;
export function nameSaid(text: string, rude: (w: string) => boolean): string {
  const t = text.replace(/['\u2019]/g, '').replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/ +/g, ' ').trim();
  for (const [sure, re] of NAMES) for (const m of t.matchAll(re)) { const w = m[1].toLowerCase(); if (!NO_NAMES.test(w) && !rude(w) && (sure || (kindOf(w) === '' && !IM_NONE.test(w)))) return w; }
  return '';
}

const CALLED: readonly RegExp[] = [/\bname(?: is|s)? (?:just |also )?([a-z]{2,12})\b/g, /\b(?:called|named|call (?:him|her|it|them)|nicknamed?(?: is)?) (?:just |also )?([a-z]{2,12})\b/g, /\b([a-z]{2,12}) is (?:his|her|its|the|their) (?:\w+ )?name\b/g];
export function theirName(text: string, rude: (w: string) => boolean): string {
  const t = bareText(text);
  for (const re of CALLED) for (const m of t.matchAll(re)) if (!NO_NAMES.test(m[1]) && !IM_NONE.test(m[1]) && !rude(m[1])) return m[1];
  return '';
}
const oneOf = (two: readonly string[], seed: number): string => { const p = [...two].sort(); let k = 0; for (const ch of p.join('|')) k = (Math.imul(k, 31) + ch.charCodeAt(0)) | 0; return p[trait(seed, 200 + ((k >>> 0) % 9000)) < 0.5 ? 0 : 1]; };
const twoOf = (text: string, seed: number): string => { const two = choiceOf(bareText(text)); return two !== null && (kindOf(two[0]) !== '' || kindOf(two[1]) !== '') ? oneOf(two, seed) : ''; };
export const ofMyName = (text: string): boolean => /\bmy (?:nick ?)?name\b|\bwhat (?:im|i am) called\b|\bwho i am\b/.test(bareText(text));
export const nameLike = (w: string): boolean => w.length > 2 && kindOf(w) === '' && !NO_NAMES.test(w) && !IM_NONE.test(w);
const POINTED = /^(?:him|hers?|them|(?:your|ur|my|him|her|it)self|themselves|these|those|some|any|every|each|people|there|then|today|yet|around|everything|nothing|stuff|things?|guys?|men|girls?|boys?|kids?|others?|both|next|first|last|left|worst|winning|losing|leading|online|afk|away|alive|safe|near|close|far|english|spanish|math|jokes?|music|food|love|god|santa|noob|pro|bots|players|enemies|friends|mates|everybodys?|yours|mine|ours|theirs|(?:old|young|bigg|small|fast|slow|strong|weak|tall|smart|cool|nic|funni|hard|easi|clos|near|high|low|rich|brav|cut)(?:er|est)|better|best|worse|hungry|tired|ready|right|wrong|new|old|young|strong|weak|fast|slow|smart|cool|nice|mean|bad|good|funny|real|human|second|third|typing|laughing|coming|leaving|hiding|going|playing|talking|shooting|attacking|chasing|following|hunting|killing|fighting)$/;
const ONE = '([a-z][a-z0-9]{2,13})', END = '(?: (?:now|rn|at|here|btw|bro|is|hiding|again|anywhere|around|in here|right now|today|anyway|please|pls|lol|though|tho))*$';
const ASKS_FOR: readonly RegExp[] = [
  new RegExp(`^(?:(?:so|and|but|hey|yo|bro|ok|btw|wait) )*(?:who is|whos|who was|who the \\w+ is|where is|wheres|whers|where the \\w+ is|(?:do |did |does )?(?:you|u|anyone|someone|anybody) (?:even )?(?:know|see)(?: (?:who|where))?|(?:have )?(?:you|u|anyone|anybody) seen|seen|can (?:you|u) see|tell me about|never heard of|where can i find|where do i find) ${ONE}${END}`),
  new RegExp(`^(?:where|which way) did ${ONE} (?:go|run|hide|disappear)\\b`),
  new RegExp(`^is ${ONE} (?:here|online|around|still|in (?:this|the|our) (?:match|game|room|team)|alive|your friend|a friend|friendly)\\b`),
];
const GIVES = /\b(?:names?|called|call|named|nick|nickname|im|i am|its|it is|this is|say|hi|hello|hey|yo|bye|my|dear)\b/;
export function ghostOf(text: string): string {
  const t = bareText(text).trim();
  for (const re of ASKS_FOR) { const m = re.exec(t); if (m !== null && nameLike(m[1]) && !POINTED.test(m[1])) return m[1]; }
  return GIVES.test(t) ? '' : t.split(' ').find((w) => FIRST_NAMES.has(w)) ?? '';
}
const GREETS = /^(?:oh |wait |omg |ah )?(?:hey|hi|hello|yo|sup|hiya|heya|howdy)(?: (?:there|its|it is|is that you|are you))? ([a-z]{3,14})$/;
export function greetsWhom(text: string): string { const m = GREETS.exec(bareText(text).trim()); return m !== null && (FIRST_NAMES.has(m[1]) || m[1] === 'max') ? m[1] : ''; }
const OF_ONE: ReadonlySet<string> = new Set('us.knowhim us.goodhim us.withhim us.likehim now.wherehim now.hisstats now.hisdoing war.howhe war.hestrong war.leavehim war.helow war.heannoys war.heisnice war.donttrust war.makepeace'.split(' '));
const FOLKS = /\b(brother|bro|sister|sis|siblings|mom|mum|mommy|mother|dad|daddy|father|parents|family|friends?|bestie|cousins?|uncle|aunt|grandma|grandpa|teacher|class|boyfriend|girlfriend|wife|husband|son|daughter|kids?|baby|dog|puppy|cat|kitten|chat|stream|viewers|everyone|team|guys|world)\b/g;
export function whomToGreet(text: string): string {
  const t = bareText(text).replace(/^.*?\b(?:hi|hello|hey|greet|greetings|wave)\b/, ''), A = [...t.matchAll(FOLKS)].map((m) => m[1]).filter((w) => w !== 'bro');
  return A.length > 0 ? A[A.length - 1] : t.split(' ').find((w) => FIRST_NAMES.has(w)) ?? '';
}
const LITTLE = /\b(?:not (?:a lot|much|many|that much|that many|enough|so much|very much)|isnt (?:a lot|much|many)|only|just|low|few|less|little|nothing|thats it|thats all|bad|poor|weak)\b/;
const BOARD = 10;
const D1 = 1.6, SOME = 500;
export function resolve(h: BsHost, id: string, want: readonly string[], q: BsAsk): BsAnswer {
  const e = q.e, f: BcFacts = {}, W = tankWords(wordsOf(q.text)), all: BsTank[] = [];
  h._bsAll(e, all);
  const him = all.find((t) => t.id === HIM), own = all.find((t) => t.id === e.id), seed = styleSeed(e.displayName || e.id);
  const his = him?.score ?? 0, mine = own?.score ?? 0, byScore = (a: number, b: number): string => (Math.max(a, b) < SOME ? '' : a >= D1 * b ? 'big' : b >= D1 * a ? 'small' : '');
  const say = (t: BsTank | undefined): string => (t === undefined ? '' : sayName(t.name)), kind = (t: BsTank | undefined): string => { const w = t === undefined ? '' : sayName(t.tank); return w.length <= SAY_NAME_MAX ? w : ''; };
  const byId = (i: string): BsTank | undefined => (i === '' ? undefined : all.find((t) => t.id === i)), about = q.about.length > 0 ? byId(q.about[0]) : undefined;
  const things = (): BsThing[] => { const L: BsThing[] = []; h._bsThings(e, L); return L; };
  const wayTo = (t: { x: number; y: number }): string => (him === undefined ? '' : dirOf(t.x - him.x, t.y - him.y));
  const best = (L: readonly BsTank[]): BsTank | undefined => L.reduce<BsTank | undefined>((a, t) => (a === undefined || t.score > a.score ? t : a), undefined);
  const others = all.filter((t) => t.id !== HIM && t.id !== e.id), near = (L: readonly BsTank[]): BsTank | undefined => (him === undefined ? undefined : L.reduce<BsTank | undefined>((a, t) => (a === undefined || dist(t, him) < dist(a, him) ? t : a), undefined));
  const players = all.filter((t) => t.boss !== 1), top = best(players), boss = others.filter((t) => t.boss === 1);
  const bossBest = boss.find((t) => t.seen) ?? boss[0];
  let c = '', to = '', of = '';
  const healers = (): void => {
    const t = nearestOf(others.filter((o) => HEALS.test(sayName(o.tank)) && (o.mate || (him?.side ?? '') === '')), him);
    if (/^(?:im|i am|am i)\b/.test(bareText(q.text)) && t === undefined) c = 'him'; else if (t !== undefined) { who(t); c = 'yes'; } else if (h._bsHeals(e)) c = 'me';
  };
  const out = (): BsAnswer => ({ own: c, facts: f, to, of: of === HIM || of === e.id ? '' : of });
  const its = (k: ItKind): string => (q.it !== null && q.it !== undefined && q.it.kind === k ? q.it.word : ''), called = (name: string): string => others.find((o) => say(o) === name)?.id ?? '';
  for (const w of want) {
    if (w === 'me') f.me = sayName(e.displayName);
    else if (w === 'tank') f.tank = kind(own);
    else if (w === 'his') f.his = kind(him);
    else if (w === 'home') f.home = homeOf(seed);
    else if (w === 'fav') f.fav = (id.startsWith('fav.') ? twoOf(q.text, seed) : '') || favOf(id, seed);
    else if (w === 'lv') f.lv = own === undefined ? '' : String(own.level);
    else if (w === 'hislv') f.hislv = him === undefined ? '' : String(him.level);
    else if (w === 'score') f.score = own === undefined ? '' : short(mine);
    else if (w === 'hisscore') f.hisscore = him === undefined ? '' : short(his);
    else if (w === 'side') f.side = own?.side ?? '';
    else if (w === 'game') f.game = 'istrongengine';
    else if (w === 'top') f.top = say(top);
    else if (w === 'topscore') f.topscore = top === undefined ? '' : short(top.score);
    else if (w === 'boss') f.boss = say(bossBest);
  }
  const ally = (t: BsTank): boolean => him !== undefined && (t.side !== '' ? t.side === him.side : him.mate && t.mate);
  const who = (t: BsTank | undefined): void => { if (t !== undefined) { f.x = say(t); of = t.id; } };
  if (about === undefined && OF_ONE.has(id)) {
    const g = ghostOf(q.text);
    if (g !== '') { if (id !== 'us.knowhim') to = 'us.knowhim'; else { c = 'none'; if (!q.rude(g)) f.x = sayName(g); } return out(); }
  }
  switch (id) {
    case 'me.fromx': { const x = last(W, LANDS) || folkOf(W); if (x === '') break; f.x = x; c = land(x) === land(f.home ?? '') ? 'yes' : 'no'; break; }
    case 'me.about': case 'me.goodat': f.fav = favOf('me.hobby', seed); break;
    case 'me.everfirst': if (top !== undefined && top.id === e.id) c = 'yes'; break;
    case 'me.late': f.time = clockIn(f.home ?? homeOf(seed)); break;
    case 'fav.likex': case 'bot.thinkof': {
      if (about !== undefined && !about.mate) { to = about.id === HIM ? 'he.strongq' : about.id === e.id ? 'war.youstrongq' : 'us.goodhim'; break; }
      const g = gameThing(bareText(q.text)), x = about !== undefined ? say(about) : last(W, THINGS) || g[0] || (/\btanks\b/.test(bareText(q.text)) ? 'tanks' : q.it?.word ?? '');
      if (x === '') { if (id === 'bot.thinkof' && /\b(?:this|the|your|dis) (?:tank )?game\b/.test(bareText(q.text))) to = 'fav.thisgame'; break; }
      if (about !== undefined) of = about.id;
      f.x = x; c = about !== undefined || x === 'tanks' ? 'yes' : x === g[0] && g[1] !== '' ? g[1] : x === 'dreadnoughts' && own?.boss === 2 ? 'yes' : likes(x, seed) ? 'yes' : 'no'; break;
    }
    case 'he.hates': { const x = last(W, THINGS); if (x !== '') { f.x = x; if (kindOf(x) === 'tank') c = kind(own) === x ? 'me' : 'tank'; } break; }
    case 'top.food': { const x = last(W, FOODS); if (x !== '') f.x = x; break; }
    case 'fav.or': case 'fun.rather': {
      const t = bareText(q.text), L = named(W, THINGS);
      if (id === 'fun.rather' && !/ or /.test(t)) {
        c = /\bnever\b/.test(t) ? (/\bnever have i ever$|\b(?:play|lets|wanna)\b/.test(t) ? 'ask' : 'never') : /\b(?:give|ask|tell) me\b|^(?:another|next|one more)\b|\byou (?:ask|start|first|go)\b|\byour turn\b/.test(t) ? 'give' : 'ask'; break;
      }
      const two = choiceOf(t) ?? (L.length < 2 ? null : [L[L.length - 2].word, L[L.length - 1].word]); if (two === null) break;
      f.x = oneOf(two, seed); break;
    }
    case 'bot.means': {
      const t = q.text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), m = /(?:what does|whats|what is|what s|define|meaning of|what do|what)\s+(?:the word |the |a |an )?([a-z0-9]+(?: cap)?)\s*(?:mean|stand|$)/.exec(t);
      let w = m === null ? '' : m[1];
      if (!MEANS.has(w)) for (const x of t.split(' ')) if (MEANS.has(x) && !/^(?:bot|main|base|boss|bet|cap|op|farm|trap|pro|ns|nt)$/.test(x)) w = x;
      const is = MEANS.get(w);
      if (is === undefined) c = 'none'; else { f.x = w; f.means = is; }
      break;
    }
    case 'bot.quiz': { const k = quizOf(bareText(q.text), q.prev?.means); if (k !== '') { c = 'yes'; f.means = k; } break; }
    case 'bot.translate': { const k = sayIn(bareText(q.text), q.prev?.means); if (k !== '') { c = 'yes'; f.means = k; } break; }
    case 'now.wheremaze': if (/maze|evolution|labyrinth/.test(h._bsMode())) c = 'here'; break;
    case 'bot.math': {
      const on = /^(?:(?:and|ok|now|then) )*(plus|minus|times|divided by|[-+*/])\s*(\d+)(?: again)?$/.exec(q.text.toLowerCase().trim()), s = on !== null && q.prev?.sum !== undefined ? sumOf(`${q.prev.sum} ${on[1]} ${on[2]}`) : sumOf(q.text);
      const more = s === '' ? moreOf(q.text) : '';
      if (more !== '') { c = 'more'; f.sum = more; } else if (s !== '') f.sum = s; break;
    }
    case 'bot.clock': f.time = clock(new Date()); break;
    case 'bot.date': f.day = day(new Date(), false); if (/\b(?:date|month|year)\b/.test(q.text.toLowerCase())) { c = 'yes'; f.date = day(new Date(), true); } break;
    case 'top.weather': { const t = q.text.toLowerCase(); for (const [re, k] of WEATHER) if (re.test(t)) { c = k; break; } break; }
    case 'he.name': { const x = nameSaid(q.text, q.rude); if (x !== '') f.x = x; if (x === 'arjuna') c = 'maker'; break; }
    case 'he.from': { const x = last(W, LANDS) || folkOf(W); if (x === '') { delete f.home; break; } f.x = x; if (land(x) === land(f.home ?? '')) c = 'yes'; break; }
    case 'he.level': { const n = /\b(\d{1,3})\b/.exec(bareText(q.text)); if (n !== null && him !== undefined && Math.abs(Number(n[1]) - him.level) > 1) { delete f.hislv; break; } }
      if (him !== undefined && /asgard|portal/.test((q.subject ?? '') + ' ' + q.last) && /evolution/.test(h._bsMode())) { c = him.level >= 25 ? 'door' : 'doornot'; break; }
      c = him === undefined || own === undefined ? '' : him.level >= own.level + 8 ? 'big' : him.level <= own.level - 8 ? 'small' : ''; break;
    case 'he.score': case 'he.strongq': case 'he.weakq': case 'he.strong': case 'he.weak': case 'war.youstrongq': case 'war.whowins': case 'war.youbig': case 'war.yousmall': case 'now.compare': c = byScore(his, mine); if (his < SOME && id !== 'he.score') delete f.hisscore; if (mine < SOME) delete f.score; break;
    case 'he.nexttank': { const L = h._bsNext(null).filter((n) => n.length <= SAY_NAME_MAX); if (L.length > 0) f.next = L[Math.floor(trait(seed, 71) * L.length)]; break; }
    case 'now.yournext': { const L = h._bsNext(e).filter((n) => n.length <= SAY_NAME_MAX); if (L.length > 0) f.tank = L[Math.floor(trait(seed, 72) * L.length)]; else { f.tank = ''; c = 'none'; } break; }
    case 'he.onboard': { const n = him === undefined ? 0 : 1 + players.filter((t) => t.id !== HIM && t.score > his).length; if (n > 0) { f.n = String(n); c = n <= BOARD ? 'yes' : 'no'; } break; }
    case 'he.theirname': { const x = theirName(q.text, q.rude); if (x !== '') f.x = x; break; }
    case 'he.big': if (/\b(?:tiny|smol|small|smaller|smallest|little|mini|baby)\b/.test(bareText(q.text))) c = 'small'; break;
    case 'he.fast': if (/\b(?:slow|slower|slowest|snail|turtle|faster|more speed|cant move|barely move)\b/.test(bareText(q.text))) c = 'slow'; break;
    case 'he.leader': c = top !== undefined && top.id === HIM ? 'yes' : 'no'; break;
    case 'he.whereami': { const m = h._bsMap(), x = m.w > 0 ? m.x / m.w : 0, y = m.h > 0 ? m.y / m.h : 0; if (Math.max(Math.abs(x), Math.abs(y)) > 0.22) f.dir = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'top' : 'bottom'; break; }
    case 'us.youfirst': c = top === undefined ? '' : top.id === HIM ? 'yes' : top.id === e.id ? 'me' : ''; of = top?.id ?? ''; break;
    case 'war.nicename': if (its('pet') !== '') c = 'pet'; break;
    case 'us.howmany': f.n = String(h._btFriends()); break;
    case 'us.withhim': { const t = about ?? near(others.filter((o) => o.seen)); if (t !== undefined && t.id !== HIM && t.id !== e.id) { who(t); c = t.mate ? 'yes' : 'no'; } break; }
    case 'us.knowhim': case 'us.goodhim':
      if (about === undefined) { if (id === 'us.knowhim') c = 'none'; else { const t = near(others.filter((o) => o.seen)); if (t !== undefined) { who(t); c = byScore(t.score, mine); } } break; }
      if (about.id === HIM || about.id === e.id) { const it = about.id === e.id; to = id === 'us.goodhim' ? (it ? 'war.youstrongq' : 'he.strongq') : it ? 'me.name' : 'he.myname'; break; }
      who(about); c = id === 'us.knowhim' && LIFE.test(bareText(q.text)) ? 'life' : byScore(about.score, mine); break;
    case 'now.mostkills': case 'now.leader': c = top === undefined ? '' : top.id === HIM ? 'yes' : top.id === e.id ? 'me' : ''; of = top?.id ?? ''; break;
    case 'now.whereleader':
      if (top === undefined) break;
      if (top.id === HIM || top.id === e.id) { to = 'now.leader'; break; }
      of = top.id;
      if (top.seen) { c = 'yes'; f.dir = wayTo(top); } else c = 'no';
      break;
    case 'now.boss': c = boss.length > 0 ? 'yes' : 'no'; break;
    case 'now.second': {
      if (/\b(?:number|nr|place|rank) (?:1|one)\b|\b(?:1st|first)\b/.test(q.text.toLowerCase()) && !/\b(?:second|2|two|2nd)\b/.test(q.text.toLowerCase())) { to = 'now.leader'; break; }
      const t = /\b(?:third|3rd|fourth|4th|fifth|5th)\b/.test(q.text.toLowerCase()) ? undefined : best(players.filter((o) => o !== top));
      if (t !== undefined) { if (t.id === HIM) c = 'yes'; else if (t.id === e.id) c = 'me'; else who(t); }
      break;
    }
    case 'now.wherehim': {
      const t = about ?? (q.prev !== null && (q.prev.x ?? '') !== '' ? others.find((o) => say(o) === q.prev!.x) : undefined) ?? byId(q.foe);
      if (t === undefined) break;
      if (t.id === HIM || t.id === e.id) { to = t.id === HIM ? 'he.whereami' : 'war.cantsee'; break; }
      who(t); if (t.seen) { c = 'yes'; f.dir = wayTo(t); } else c = 'no'; break;
    }
    case 'now.whereboss': if (boss.length === 0) c = 'none'; else if (bossBest.seen) { c = 'yes'; f.dir = wayTo(bossBest); } else c = 'no'; break;
    case 'now.bosshard': c = PAYS.test(bareText(q.text)) ? 'xp' : boss.length === 0 ? 'none' : ''; break;
    case 'now.players': f.n = String(players.length); break;
    case 'now.mode': f.mode = h._bsMode(); break;
    case 'now.yourkills': { const n = own?.kills ?? 0; if (n > 0) f.n = String(n); else c = 'none'; break; }
    case 'now.yourhp': f.n = String(Math.max(1, Math.round(100 * q.hp))); break;
    case 'now.yourstats': { const [a, b] = h._bsSkills(e); f.stat = a; f.stat2 = b; break; }
    case 'now.myrank': f.n = him === undefined ? '' : String(1 + players.filter((t) => t.id !== HIM && t.score > his).length); break;
    case 'now.whobetter': {
      const A = [...new Set([...q.about, ...(q.to ?? [])])].map((i) => all.find((t) => t.id === i)).filter((t): t is BsTank => t !== undefined);
      if (A.length === 1) { const t = bareText(q.text); if (own !== undefined && A[0].id !== e.id && /\b(?:you|u)\b/.test(t)) A.push(own); else if (him !== undefined && /\b(?:me|i)\b/.test(t)) A.push(him); }
      if (A.length < 2) { c = 'none'; break; }
      A.sort((x, y) => y.score - x.score);
      if (A[0].score < A[1].score * 1.1) { c = 'same'; break; }
      if (A[0].id === e.id) c = 'me'; else if (A[0].id === HIM) c = 'you'; else who(A[0]);
      break;
    }
    case 'us.meet': if (about === undefined || about.id === e.id || about.id === HIM) c = ''; else { who(about); c = 'yes'; } break;
    case 'how.asgardGo': case 'how.dread': case 'how.dreadForge': {
      const mode = h._bsMode(), forge = id !== 'how.asgardGo';
      if (!forge && /asgard/.test(mode)) { to = 'how.asgard'; c = 'here'; break; }
      if (!/evolution/.test(mode)) { if (id === 'how.dread' && /asgard|dreadnoughts forge/.test(mode)) c = 'evo'; break; }
      const w = forge && !/\b(?:where|way|open|see|saw|find)\b/.test(bareText(q.text)) ? '' : h._bsWhere(e, 'portal', forge ? 'dread' : 'asgard');
      if (forge && w === '') { c = 'evo'; break; }
      to = 'now.whereportal'; if (w === '') c = 'no'; else { c = 'yes'; if (w !== HERE) f.dir = w; }
      break;
    }
    case 'now.whokilled': if (q.killer === '' || about !== undefined || /\bkilled (?:the|him|her|them|that|this|those|these|our|your|my|his)\b/.test(bareText(q.text))) c = 'none'; else if (q.slew === true) c = 'me'; else { f.x = q.killer; of = called(q.killer); } break;
    case 'he.killedby': {
      const g = about === undefined ? ghostOf(q.text) : '';
      if (about !== undefined ? about.id === e.id : q.slew === true && !/\b(?:boss|dreadnought|crashers?|square|wall|smasher|sniper|rammer|drones?)\b/.test(bareText(q.text))) { c = 'me'; break; }
      if (about !== undefined && about.id !== HIM) who(about); else if (g !== '' && !q.rude(g)) f.x = sayName(g); else if (q.killer !== '') { f.x = q.killer; of = called(q.killer); }
      if (him?.mate === true) c = 'mate';
      break;
    }
    case 'now.myhp': { const p = q.hisHp ?? 1, n = Math.round(100 * p); f.n = String(Math.max(1, n)); if (n >= 97) c = 'full'; else if (n < 25) c = 'low'; break; }
    case 'now.wheresafe': { const w = h._bsWhere(e, 'base'); if (him?.mate === true && w !== '') { c = 'base'; if (w !== HERE) f.dir = w; } break; }
    case 'now.middle': { const m = h._bsMap(); if (him === undefined || m.w <= 0) break; if (Math.abs(m.x) < 0.1 * m.w && Math.abs(m.y) < 0.1 * m.h) c = 'none'; else f.dir = dirOf(-m.x, -m.y); break; }
    case 'now.bosshp': {
      if (bossBest === undefined) { if (/mothership/.test(h._bsMode())) to = 'tm.flagship'; else c = 'none'; break; }
      who(bossBest);
      if (!bossBest.seen) { c = 'far'; break; }
      const n = Math.round(100 * (bossBest.hp ?? 1)); f.n = String(Math.max(1, n)); if (n < 25) c = 'low'; else if (n >= 97) c = 'full'; break;
    }
    case 'now.strongest': c = top === undefined ? '' : top.id === HIM ? 'yes' : top.id === e.id ? 'me' : ''; of = top?.id ?? ''; break;
    case 'now.weakest': {
      const hurt = /\b(?:low|hp|health|hurt|dying|dead|damaged|injured)\b/.test(q.text.toLowerCase()) ? byId(q.weak) : undefined;
      if (hurt !== undefined && hurt.id !== e.id && !ally(hurt)) { who(hurt); break; }
      const L = others.filter((t) => t.seen && t.boss === 0 && !ally(t) && t.score < 0.9 * his); if (L.length === 0) c = 'none'; else who(L.reduce((a, t) => (t.score < a.score ? t : a))); break;
    }
    case 'now.whosthat': {
      const S = others.filter((o) => o.seen), t0 = q.text.toLowerCase(), at = W.map((w) => SIDES[w]).find((w) => w !== undefined), way = at === undefined ? [] : S.filter((o) => wayTo(o) === at);
      const L = way.length > 0 ? way : S, gun = /\btraps?\b/.test(t0) ? 'trap' : /\bdrones?|minions?\b/.test(t0) ? 'drone' : '', K = gun === '' ? [] : L.filter((o) => kindOfTank(sayName(o.tank)) === gun);
      const t = about ?? (/\b(?:big|huge|giant|large|fat)\w*\b/.test(t0) ? L.reduce<BsTank | undefined>((a, o) => (a === undefined || o.r > a.r ? o : a), undefined) : near(K.length > 0 ? K : L));
      if (t === undefined || t.id === HIM) c = 'none'; else { who(t); f.tank = kind(t); }
      break;
    }
    case 'now.hisstats': {
      const t0 = q.text.toLowerCase(), t = about ?? (/\bleader|first\b/.test(t0) ? top : near(others.filter((o) => o.seen)));
      delete f.tank; delete f.score; delete f.lv;
      if (t !== undefined && t.id !== HIM && t.id !== e.id && !t.seen && all.filter((o) => o.score > t.score).length >= BOARD) { who(t); c = 'no'; break; }
      if (t === undefined) { c = 'none'; break; }
      if (t.id === HIM || t.id === e.id) { const it = t.id === e.id; to = /\b(?:level|lvl|lv)\b/.test(t0) ? (it ? 'now.yourlevel' : 'now.mylevel') : /\b(?:tank|class|playing)\b/.test(t0) ? (it ? 'now.yourtank' : 'he.whattank') : it ? 'now.yourscore' : 'now.myscore'; break; }
      who(t);
      f.lv = String(t.level); f.tank = kind(t); f.score = short(t.score);
      c = /\b(?:level|lvl|lv)\b/.test(t0) ? 'lv' : /\b(?:tank|class|play|plays|playing|drive|drives|driving|using|use|uses)\b/.test(t0) ? 'tank' : /\b(?:score|points?|xp|exp|big)\b/.test(t0) ? 'score' : '';
      break;
    }
    case 'now.sametank': if (f.his !== undefined && f.his !== '' && f.his !== f.tank) c = 'no'; else delete f.his; break;
    case 're.cool': if (/\b(?:i|it|thing|stuff|like|love|loved|idea|really|super|best|sounds?|looks?|hear)\b/.test(bareText(q.text))) c = 'like'; break;
    case 'us.healoffer': c = (q.hp ?? 1) < 0.6 ? 'low' : (q.hp ?? 1) > 0.95 ? 'full' : ''; break;
    case 'tm.hiteam': { const t = bareText(q.text); c = /\b(?:hi|hey|hello|yo|sup|whats up|what is up|heya|hiya|morning|greetings)\b/.test(t) && !/\b(?:win|winning|lets|beat|destroy|luck|got this|can do|fun|spirit|against|do it|do this)\b/.test(t) ? '' : him?.mate === true && !/\b(?:luck|gl|glhf|hf|fun|hi|hey|hello|yo|match|game|round)\b/.test(t) ? 'cheer' : 'go'; break; }
    case 'tm.nicegoal': if (him?.mate === true && /\b(?:they|the enemy|enemies|the others|other team|blue|green|red|purple)(?: team)? (?:just |already |have |has )*(?:scored|score|got one|made one|shot one)\b|\bgoal (?:against|for them)\b|\blet one in\b/.test(bareText(q.text))) c = 'theirs'; break;
    case 'tm.rooms': c = /asgard/.test(h._bsMode()) ? asksOf(id, q.text) : 'none'; break;
    case 'he.love': if (HEART.test(q.text.toLowerCase().replace(/['\u2019]/g, ''))) c = 'sad'; break;
    case 'tm.wave': { const n = h._bsWave(); if (n > 0) f.n = String(n); else { c = 'none'; break; } c = asksOf(id, q.text); if (c === 'many' && !/siege/.test(h._bsMode())) c = ''; break; }
    case 'tm.flag': case 'tm.ihaveflag': {
      const L = things(), F = L.filter((t) => t.kind === 'flag'), posts = L.filter((t) => t.kind === 'outpost');
      if (F.length + posts.length === 0) { c = 'none'; break; }
      if (him === undefined || !him.mate) break;
      const k = asksOf('tm.flag', q.text), his0 = F.some((t) => t.by === HIM), taken = F.find((t) => t.side === him.side && t.by !== ''), ours = F.find((t) => t.side !== him.side && t.by !== '' && t.by !== HIM), free = nearestOf(F.filter((t) => t.side !== him.side && t.by === ''), him), post = nearestOf(posts.filter((t) => t.side !== him.side), him);
      const by = (t: BsThing | undefined, w: string): string => { const o = t === undefined ? undefined : byId(t.by); if (o === undefined || say(o) === '') return ''; who(o); return w; };
      if (id === 'tm.ihaveflag' && k !== 'lost' && k !== 'bring' && k !== 'made') break;
      if (id === 'tm.ihaveflag') to = 'tm.flag';
      if (k === 'where') { const t = free ?? post; if (t === undefined) break; f.dir = wayTo(t); c = free !== undefined ? 'loose' : 'where'; }
      else if (k === 'who') c = his0 ? 'you' : ours?.by === e.id ? 'me' : by(ours, 'who') || by(taken, 'thief') || 'nobody';
      else if (k === 'stolen') c = by(taken, 'thief') || 'stolen';
      else if (k === 'posts') f.n = String(posts.filter((t) => t.side !== him.side).length), c = 'posts';
      else c = k;
      if (id === 'tm.ihaveflag') return { own: c, facts: f, to, of: '' };
      break;
    }
    case 'tm.siege': {
      const S = things().filter((t) => t.kind === 'sanctuary'), M = S.filter((t) => him !== undefined && (t.side === '' ? t.mate : t.side === him.side));
      if (S.length === 0 && !/siege|assault/.test(h._bsMode())) { c = 'none'; break; }
      c = asksOf(id, q.text);
      if (c === 'hp') { const t = M.reduce<BsThing | undefined>((a, o) => (a === undefined || o.hp < a.hp ? o : a), undefined); c = t === undefined ? 'gone' : healthOf(t, f); }
      else if (c === 'count') f.n = String(M.length);
      break;
    }
    case 'tm.flagship': {
      const S = things().filter((t) => t.kind === 'ship'), our = S.find((t) => him !== undefined && t.side === him.side), other = nearestOf(S.filter((t) => him !== undefined && t.side !== him.side), him);
      if (S.length === 0 && !/mothership/.test(h._bsMode())) { c = 'none'; break; }
      const k = asksOf(id, q.text), theirs = /\b(?:their|theirs|the other|enemy|enemys)\b/.test(bareText(q.text));
      if (k === 'where' && theirs) { if (other !== undefined) { c = 'theirs'; f.dir = wayTo(other); } }
      else if (k === 'where' || k === 'hp' || k === 'alive') { if (our === undefined) c = 'dead'; else if (k === 'hp') c = healthOf(our, f); else { c = k; f.dir = wayTo(our); } }
      else c = k;
      break;
    }
    case 'tm.need': {
      if (!HEAL_ASK.test(bareText(q.text))) break;
      if (him === undefined || !him.mate) { if (/\b(?:is|are|any|who|whos|where|wheres|have|only)\b/.test(bareText(q.text))) { to = 'now.healers'; healers(); } break; }
      const t = nearestOf(others.filter((o) => ally(o) && HEALS.test(sayName(o.tank))), him);
      if (h._bsHeals(e)) c = 'me'; else if (HEALS.test(kind(him))) c = 'you'; else if (t !== undefined) { who(t); c = 'yes'; f.dir = wayTo(t); } else c = 'no';
      break;
    }
    case 'tm.theirbase': {
      if (asksOf(id, q.text) !== 'where') break;
      const col = /\b(blue|red|green|purple)\b/.exec(bareText(q.text))?.[1] ?? '';
      if (col !== '' && him?.side === col) { to = 'now.wherebase'; break; }
      const w = h._bsWhere(e, 'theirs', col); if (w === '') c = 'nobase'; else { c = 'where'; if (w !== HERE) f.dir = w; } break; }
    case 'tm.defend': if (/\bwhat\b.*\b(?:defend|protect|guard)\w*/.test(bareText(q.text))) { to = 'how.modex'; f.mode = h._bsMode(); f.rule = ruleOfMode(f.mode); } break;
    case 'tm.bossfrom': { const m = h._bsMode(); c = !/siege/.test(m) ? 'none' : /citadel/.test(m) ? 'corners' : /fortress/.test(m) ? 'gaps' : /blitz/.test(m) ? 'row' : ''; break; }
    case 'tm.redfloor': if (!/siege/.test(h._bsMode())) c = 'none'; break;
    case 'tm.whoweare': {
      const M = players.filter((o) => o.id !== HIM && o.id !== e.id && ally(o)).map(say).filter((w) => w !== '');
      if (him?.mate !== true) c = 'none'; else if (him.side !== '') break; else if (M.length === 0) c = 'two'; else { c = 'yes'; f.x = M.length === 1 ? M[0] : `${M.slice(0, 2).join(' and ')}`; }
      break;
    }
    case 'now.coming': { const t = near(others.filter((o) => o.seen && !o.mate && o.onHim)); if (t === undefined) c = 'no'; else { c = 'yes'; who(t); f.dir = wayTo(t); } break; }
    case 'how.shapes': case 'how.shapex': {
      const t = bareText(q.text), N = new Set(named(W, SHAPES).map((n) => shapeIs(n.word)[0])), L = [...N].filter((n) => n !== ''), one = id === 'how.shapex' ? L[0] ?? (/\balphas?\b/.test(t) ? 'alpha pentagon' : '') : N.size === 1 && !/\b(?:which|most|best|better|more|than|every|each|all)\b/.test(t) ? L[0] ?? '' : '';
      if (one === '') { c = id === 'how.shapex' ? 'lost' : ''; break; }
      const [x, key, d] = shapeIs(one), n = h._bsFood(key);
      if (n > 0) { f.x = x; f.n = worth(n); if (id === 'how.shapes') c = 'x'; }
      if (id === 'how.shapex') { f.x = x; f.means = d; }
      break;
    }
    case 'now.wherefood': case 'now.wherebase': case 'now.whereportal': case 'now.rare': {
      if (id === 'now.wherefood' && /\b(?:pentagons?|hexagons?|alphas?|betas?)\b/.test(bareText(q.text))) break;
      if (id === 'now.wherebase' && /mothership/.test(h._bsMode()) && /\b(?:ours?|theirs?|it)\b/.test(bareText(q.text)) && !/\b(?:base|home|spawn|zone)\b/.test(bareText(q.text))) { to = 'tm.flagship'; break; }
      const w = h._bsWhere(e, id === 'now.wherefood' ? 'food' : id === 'now.wherebase' ? 'base' : id === 'now.rare' ? 'rare' : 'portal', id !== 'now.whereportal' || !/evolution/.test(h._bsMode()) ? '' : /\basgard\b/.test(bareText(q.text)) ? 'asgard' : /\b(?:dread\w*|forge)\b/.test(bareText(q.text)) ? 'dread' : '');
      if (w === '') c = 'no'; else { c = 'yes'; if (w !== HERE) f.dir = w; }
      break;
    }
    case 'now.winning': {
      const L = h._bsSides();
      f.side = '';
      if (L.length < 2 && (him === undefined || him.side === '')) { if (/\b(?:how )?are we doing\b/.test(bareText(q.text))) to = 'howareyou'; else c = 'none'; break; }
      if (L.length < 2 || !(L[0].value > L[1].value)) break;
      const k = asksOf(id, q.text), low = L[L.length - 1], at = him === undefined || him.side === '' ? -1 : L.findIndex((s) => s.side === him.side);
      if (k === 'place' && at > 0 && at < L.length - 1) { c = 'place'; f.side = him!.side; f.n = String(at + 1); break; }
      if (k === 'place' && at > 1) { c = 'lastyes'; f.side = low.side; break; }
      if (k === 'much') { c = 'much'; f.side = L[0].side; f.n = short(L[0].value - L[1].value); break; }
      if (k === 'last') { c = him !== undefined && him.side === low.side ? 'lastyes' : 'last'; f.side = low.side; break; }
      f.side = L[0].side; c = him !== undefined && him.side === L[0].side ? 'yes' : 'no'; break;
    }
    case 'war.drones': case 'war.dronesMany': {
      const has = h._bsDrones(e), n = /\bhow many\b/.test(bareText(q.text)) ? has : 0, d = has > 0 ? '' : tankDoes(kind(own)) || h._bsGuns(e.id);
      if (n > 0) { c = 'many'; f.n = String(n); } else if (id === 'war.drones' && d !== '' && kindOfTank(kind(own)) !== 'drone' && !/drone|minion|squares|little tank/.test(d)) c = 'none';
      break;
    }
    case 'tm.roles': if (him?.mate === true) c = asksOf(id, q.text); break;
    case 'me.asgard': if (/asgard/.test(h._bsMode())) c = 'here'; break;
    case 'now.alive': f.n = String(Math.max(1, Math.round(h._bsLife(e)))); break;
    case 'now.hugetank': { const t = about ?? others.filter((o) => o.seen).reduce<BsTank | undefined>((a, o) => (a === undefined || o.r > a.r ? o : a), undefined); if (t !== undefined && t.id !== HIM && t.id !== e.id) { if (t.boss === 1) { to = 'now.boss'; break; } who(t); c = t.boss === 2 ? 'yes' : 'no'; } break; }
    case 'now.whohits': {
      if (q.foe === HIM || own?.onHim === true) { c = 'me'; break; }
      const t = near(others.filter((o) => o.seen && !ally(o) && o.onHim));
      if (t === undefined) c = 'none'; else { c = 'yes'; who(t); f.dir = wayTo(t); }
      break;
    }
    case 'how.build': case 'how.gettank': case 'how.counter': case 'how.goodtank': case 'how.hardtank': case 'war.op': case 'war.weaktank': {
      const t0 = q.text.toLowerCase(), ofIts = /\b(?:your|ur|yours|urs|you have|u have|youre|you are|u are|ur|did (?:you|u) (?:get|become|make))\b/.test(t0) || id === 'how.gettank' && /\b(?:guns? like (?:that|you)|(?:that|those) guns?)\b/.test(t0), sort = last(W, TANKS) === '' && about === undefined ? SORTS.find(([re]) => re.test(t0)) : undefined;
      if (sort !== undefined && id !== 'how.gettank') { f.x = sort[1]; if (id === 'how.build') { const [a, b] = buildOf(sort[2]); f.stat = a; f.stat2 = b; } else if (id === 'how.counter') c = kindOfTank(sort[2]); break; }
      const x = last(W, TANKS) || sort?.[2] || (about !== undefined && about.id !== HIM ? kind(about) : ofIts ? kind(own) : /\b(?:my|mine|i have|im)\b/.test(t0) ? kind(him) : its('tank'));
      if (id === 'war.op' && ofIts && last(W, TANKS) === '' && about === undefined) c = 'me';
      if (id === 'how.gettank' && /\blevel\b/.test(t0)) { to = 'how.upgradeLevel'; break; }
      if (id === 'how.gettank') { const p = x === '' ? null : h._bsPath(x); if (p === null) c = 'none'; else { f.x = x; const w = p.join(' then '); if (p.length === 1) c = 'first'; else if (w.length <= 44) f.path = w; } break; }
      if (id === 'how.goodtank') { const L = named(W, TANKS); if (L.length > 1 && L[0].word !== x) { to = 'fav.or'; break; } }
      const t = x !== '' ? x : id === 'how.build' ? kind(him) : '';
      if (t === '') { if (id === 'how.build' || id === 'how.counter' || id === 'how.hardtank') c = 'none'; break; }
      f.x = t; if (id === 'how.build') { const [a, b] = buildOf(t); f.stat = a; f.stat2 = b; } else if (id === 'how.counter') c = kindOfTank(t);
      break;
    }
    case 'how.tankdoes': case 'how.aftertank': {
      const t0 = bareText(q.text), x = last(W, TANKS) || (about !== undefined && about.id !== HIM ? kind(about) : /\b(?:your|ur|yours)\b/.test(t0) ? kind(own) : /\b(?:my|mine)\b/.test(t0) ? kind(him) : its('tank'));
      if (id === 'how.tankdoes') { const live = x === '' ? undefined : [own, him, ...others].find((o) => o !== undefined && kind(o) === x), d = x === '' ? '' : tankDoes(x) || (live === undefined ? '' : h._bsGuns(live.id)); if (d === '') c = x === '' && t0.replace(NO_NAME, '').trim() === '' ? 'none' : 'lost'; else { f.x = x; f.means = d; } break; }
      const A = x === '' ? null : h._bsAfter(x), n = A === null ? '' : orOf(A.filter((w) => w.length <= SAY_NAME_MAX));
      if (A === null || (A.length > 0 && n === '')) { c = 'lost'; break; }
      f.x = x; if (n === '') c = 'none'; else f.next = n;
      break;
    }
    case 'how.skillx': {
      const t = bareText(q.text), it = /\b(?:which|what) (?:\w+ )?(?:skills?|stats?|upgrades?|bars?|one|points?)\b|\bwhat (?:do i|should i|to|can i) (?:upgrade|max|pick|take|put)\b|\bwhat makes my\b/.test(t) ? skillFor(t) : '';
      const two = twoSkills(t, him !== undefined && kindOfTank(kind(him)) === 'ram');
      if (two !== null) { c = 'two'; f.x = two[0]; f.means = skillDoes(two[0])[1]; break; }
      if (it !== '') { c = 'which'; f.x = it; break; }
      const [n, d] = skillDoes(last(W, STATS) || its('skill'));
      if (n === '') { const s = skillFor(t); if (s === '') c = 'none'; else { c = 'which'; f.x = s; } break; }
      f.x = n; f.means = d;
      if (/\b(?:good|worth|important|useful|need|should|smart|helps?|better|best|waste)\b/.test(t)) c = 'good';
      break;
    }
    case 'me.petmore': { const t = bareText(q.text); c = PET_ASKS.find(([, re]) => re.test(t))?.[0] ?? ''; break; }
    case 'me.homelike': { const t = bareText(q.text); c = HOME_ASKS.find(([, re]) => re.test(t))?.[0] ?? ''; break; }
    case 'us.takecare': case 'me.ping': case 'how.screen': case 'how.status': case 'how.bullets': case 'how.shapehurt': case 'how.maxlevel': case 'now.colorshape': case 'us.ifi': case 'top.homework': case 'bot.gimme': case 'he.stuck': case 'tm.keeper': case 'war.allalone': case 'how.dodging': case 'me.happy': case 'bot.whohears': case 'top.christmas': case 'top.school': case 'he.when': case 'me.ever': c = asksOf(id, q.text); break;
    case 'how.keys': c = keyIn(q.text); break;
    case 'how.skillnum': {
      const t = bareText(q.text), s = skillDoes(last(W, STATS))[0] || skillFor(t), d = /\b(\d)\b/.exec(t)?.[1] ?? DIGIT[/\b(one|two|three|four|five|six|seven|eight|nine|ten|zero)\b(?! (?:is|for|of))/.exec(t)?.[1] ?? ''] ?? '';
      const x = s !== '' && SKILL_KEYS[s] !== undefined ? s : Object.keys(SKILL_KEYS).find((k) => SKILL_KEYS[k] === d) ?? '';
      if (x === '') { to = 'how.keys'; break; }
      f.x = x; f.n = SKILL_KEYS[x]; break;
    }
    case 'how.die': if (h._bsKeeps()) c = 'keep'; break;
    case 'how.cards': if (/istrong|asgard/.test(h._bsMode())) c = 'is'; break;
    case 'how.healothers': {
      const t = bareText(q.text);
      if (/\b(?:can|do|does|did|am|will|could) (?:i|my \w+|that)\b/.test(t) && !/\b(?:how|which|what|where|healers?|become)\b/.test(t)) c = HEALS.test(kind(him)) ? 'yes' : 'no';
      break;
    }
    case 'how.whichtank': {
      const t = q.text.toLowerCase(), k = CAN.find(([x]) => x.test(t));
      if (k === undefined) break;
      let way: string[] | null = null;
      for (const w of k[1].split('|')) if ((way = h._bsPath(w)) !== null) { f.x = w; break; }
      if (way === null) c = k[1] === 'healer' ? 'siege' : 'none'; else { const w = way.join(' then '); if (w.length <= 44) f.path = w; }
      break;
    }
    case 'how.modeIs': {
      const m = last(W, MODES) || its('mode') || h._bsMode();
      if (/\basgard\b/.test(m)) { to = 'how.asgard'; break; }
      f.mode = m; c = /\bsiege\b/.test(m) ? 'siege' : /\bmanhunt\b/.test(m) ? 'hunt' : /\bsandbox\b/.test(m) ? 'soft' : /\b(?:domination|mothership|tag|flag|ctf|assault|soccer|tdm|teams?|squads?|duos?|clan)\b/.test(m) ? 'team' : '';
      break;
    }
    case 'how.modex': { if (/\bflag\b/.test(h._bsMode()) && /\bhow many\b/.test(q.text.toLowerCase())) { to = 'tm.flag'; c = 'win'; break; } const x = last(W, MODES) || its('mode'), t = q.text.toLowerCase(), here = h._bsMode(); f.mode = x !== '' ? x : here; f.rule = ruleOfMode(f.mode); if (x === '' && ruleOfMode(t) !== '') { f.rule = ruleOfMode(t); delete f.mode; } break; }
    case 'war.cantsee': if (own !== undefined && him !== undefined) f.dir = wayTo(own); break;
    case 'war.iletyou': if (q.slew === true) c = 'yes'; break;
    case 'war.youhitme': if (him?.mate === true) c = 'mate'; else if (q.hurt === false) c = 'no'; break;
    case 'war.youkilledme': if (him?.mate === true) c = 'mate'; else if (q.slew === false) c = 'no'; break;
    case 'safe.trouble': c = asksOf(id, q.text); break;
    case 'us.letsgo': {
      if (!/\basgard\b/.test(bareText(q.text))) break;
      const mode = h._bsMode();
      if (/asgard/.test(mode)) { to = 'how.asgard'; c = 'here'; } else if (!/evolution/.test(mode)) c = 'elsewhere'; else if (q.pal === true) c = 'asgard';
      break;
    }
    case 'us.likes': {
      if (about === undefined) break;
      if (about.id === HIM || about.id === e.id) { to = about.id === HIM ? 'us.likeme' : 'war.youstrongq'; break; }
      who(about); c = q.foe === about.id ? 'foe' : ally(about) ? 'mate' : likes(say(about), seed) ? 'yes' : 'no'; break;
    }
    case 'tm.teams': {
      const m = h._bsMode(), L = h._bsSides().map((s) => s.side);
      if (/siege/.test(m)) c = 'one'; else if (L.length > 1) { c = 'yes'; f.n = String(L.length); f.means = L.slice(0, -1).join(' ') + ' and ' + L[L.length - 1]; } else c = /\b(?:duos?|squads?|clan)\b/.test(m) ? 'group' : '';
      break;
    }
    case 'how.bosscome': { const m = h._bsMode(); c = /siege/.test(m) ? 'siege' : /\b(?:sandbox|dreadnoughts|duos|squads|nexus|forge|asgard)\b|magic maze/.test(m) ? 'none' : ''; break; }
    case 'how.asgard': {
      const mode = h._bsMode(), inside = /asgard/.test(mode);
      c = asksOf(id, q.text); if (c === 'way' && inside) c = 'here'; else if (c === 'way' && /evolution/.test(mode)) { const w = h._bsWhere(e, 'portal', 'asgard'); to = 'now.whereportal'; if (w === '') c = 'no'; else { c = 'yes'; if (w !== HERE) f.dir = w; } }
      break;
    }
    case 'he.died': if (q.killer === '' && /\bi ?a?m (?:so |literally |actually |already )?dead\b/.test(q.text.toLowerCase().replace(/['’]/g, ''))) c = 'laugh'; break;
    case 'how.asgardLevel': if (him !== undefined) c = him.level >= 25 ? 'big' : 'small'; break;
    case 'how.portalGoes': case 'how.portalSafe': if (/evolution/.test(h._bsMode())) to = id === 'how.portalGoes' ? 'how.asgardIn' : 'how.asgardAlone'; break;
    case 'how.growmodes': if (/\bhow (?:big|large|huge)\b|\b(?:limit|max|maximum|biggest) ?(?:size|for size|to how)?\b|\bsize limit\b|\b(?:growing|grow|bigger and bigger)\b/.test(bareText(q.text)) && !/\b(?:which|what|where) (?:mode|modes)\b/.test(bareText(q.text))) c = h._bsGrows?.() === true ? 'here' : 'cap'; break;
    case 'how.upgrade': if (/\b(?:when|how long|how many levels|how much longer|(?:what|which) level)\b/.test(bareText(q.text))) c = /evolution|asgard/.test(h._bsMode()) ? 'evo' : 'when'; break;
    case 'us.didhurt': if (q.hurt) c = 'hit'; break;
    case 'hi.thankshelp': if (q.told === true) c = 'told'; break;
    case 'war.bosscomes': if (boss.length === 0) c = 'none'; break;
    case 'war.dreadcomes': if (!all.some((t) => t.boss === 2)) c = 'none'; break;
    case 'he.isdread': if (him !== undefined && him.boss !== 2) c = 'no'; break;
    case 'how.dreadpals': if (him !== undefined && him.boss === 2) c = 'big'; break;
    case 'ans.notmyname': { const g = greetsWhom(q.text); if (g !== '' && !q.rude(g)) f.x = sayName(g); break; }
    case 'he.mynext': { const x = last(W, TANKS); if (x !== '') { f.x = x; const d = tankDoes(x); if (d !== '') f.means = d; if (kind(own) === x) c = 'me'; } break; }
    case 'war.stillbasic': if (kind(own) !== 'basic') c = 'other'; break;
    case 'war.yourguns': { const d = ofMine(tankDoes(kind(own)) || h._bsGuns(e.id)); if (d !== '') { c = 'is'; f.means = d; } break; }
    case 'war.abouttank': { const x = last(W, TANKS); if (x !== '') { f.x = x; if (kind(own) === x) c = 'me'; } break; }
    case 'tm.losing': { const L = h._bsSides(); if (him !== undefined && him.side !== '' && L.length > 1 && L[0].side === him.side && L[0].value > L[1].value) c = 'no'; break; }
    case 'war.howmanyme': if (q.slew !== true) c = 'none'; break;
    case 'war.whiletyping': if (q.slew !== true && q.hurt !== true) c = 'none'; break;
    case 'war.whodidyoukill': if (q.victim === '') c = 'none'; else { f.x = q.victim; of = called(q.victim); } break;
    case 'now.healers': healers(); break;
    case 'war.healme': c = h._bsHeals(e) ? asksOf(id, q.text) || 'yes' : 'no'; break;
    case 'war.chasing': case 'war.target': who(byId(q.foe)); break;
    case 'war.shouldrun': if ((q.hisHp ?? 1) < 0.35) c = 'hurt'; break;
    case 'war.makepeace': {
      const t = about !== undefined && about.id !== HIM && about.id !== e.id ? about : q.foe !== '' && q.foe !== HIM ? byId(q.foe) : undefined;
      if (t !== undefined && t.id === q.foe) c = 'fight'; who(t); break;
    }
    case 'he.needstat': {
      const t = bareText(q.text), s = skillDoes(last(W, STATS))[0] || skillFor(t) || (/\bspeed\b/.test(t) ? 'bullet speed' : /\bshield\b/.test(t) ? 'shield capacity' : /\b(?:damage|weak)\b/.test(t) ? 'bullet damage' : '');
      if (s === '' || SKILL_KEYS[s] === undefined) c = 'none'; else { f.x = s; f.n = SKILL_KEYS[s]; } break;
    }
    case 'war.heannoys': case 'war.donttrust': case 'war.hestrong': case 'war.leavehim': case 'tm.theystrong': case 'tm.focus': case 'war.letme':
      who(about !== undefined && about.id !== HIM && about.id !== e.id ? about : id === 'war.leavehim' && q.foe !== '' && q.foe !== HIM ? byId(q.foe) : near(others.filter((o) => o.seen && !ally(o)))); break;
    case 'tm.lead': { const t = best(players.filter((o) => o.id === HIM || ally(o))); f.top = say(t); of = t?.id ?? ''; if (t !== undefined && t.id === HIM) c = 'yes'; break; }
    case 'tm.bestthing': if ((him?.side ?? '') === '' && him?.mate !== true) c = 'none'; break;
    case 'tm.color': case 'us.teamq': f.side = him?.side ?? ''; if (id === 'tm.color' && f.side === '') c = 'none'; break;
    case 'tm.teamboss': if (boss.length === 0) c = 'none'; break;
    case 'he.myname': case 'fun.sayname': if (id === 'he.myname' && q.knows?.name !== undefined) { c = 'told'; f.x = q.knows.name; } else if (him !== undefined && him.name === '') c = 'none'; break;
    case 'he.likes': { const t = hisThing(q.text); if (t !== null) f.x = t[1]; break; }
    case 'he.remember': { const x = hisWord(q.text, q.knows ?? {}); if (x === '') c = 'none'; else f.x = x; break; }
    case 'he.speaks': { const L = [...bareText(q.text).matchAll(TONGUES)].map((m) => m[1]).filter((w) => w !== 'english'); if (L.length > 0 && !/\b(?:dont|cant|not|never|no)\b/.test(bareText(q.text))) f.x = L[0]; break; }
    case 'tm.isours': {
      if (him?.mate !== true) { c = 'none'; break; }
      if (/\bhow (?:do|can|to|would)\b/.test(bareText(q.text))) break;
      const t = about ?? near(others.filter((o) => o.seen && o.boss !== 1));
      if (t !== undefined && t.id !== HIM && t.id !== e.id) { who(t); c = ally(t) ? 'yes' : 'no'; f.side = t.side; } else if (t !== undefined) c = 'yes';
      break;
    }
    case 'tm.theirbest': {
      if (him?.mate !== true && (him?.side ?? '') === '') { c = 'none'; break; }
      const t = best(him?.mate === true ? players.filter((o) => o.id !== HIM && o.id !== e.id && !ally(o)) : players.filter((o) => o.id !== HIM && own !== undefined && o.side === own.side));
      if (t === undefined) c = 'unseen'; else if (t.id === e.id) c = 'me'; else { who(t); f.side = t.side; }
      break;
    }
    case 'tm.best': { const t = him?.mate === true ? best(players.filter((o) => o.id === HIM || ally(o))) : undefined; if (t === undefined) c = 'none'; else if (t.id === HIM) c = 'you'; else if (t.id === e.id) c = 'me'; else who(t); break; }
    case 'tm.against': {
      const L = new Set([...h._bsSides().map((s) => s.side), ...players.map((t) => t.side)].filter((s) => s !== '' && s !== him?.side));
      f.side = '';
      if (/siege/.test(h._bsMode())) c = 'boss'; else if (him === undefined || (him.side === '' && !him.mate)) c = 'none'; else if (him.side === '') c = 'group'; else if (L.size === 1) f.side = [...L][0]; else c = 'many';
      break;
    }
    case 'tm.matepraise':
      if (about === undefined ? !/\b(?:he|she|they|him|her|them|our|that (?:guy|one)|this (?:guy|one)|somebody|someone)\b/.test(bareText(q.text)) : about.id === e.id) c = 'me'; else if (about !== undefined && about.id !== HIM) who(about);
      break;
    case 'us.whileafk': c = q.guarded ?? ''; break;
    case 'us.whyleave': c = q.left ?? ''; break;
    case 'tm.howmany': {
      if (him !== undefined && him.side === '' && him.mate && /\b(?:we|us|our|squad|group)\b/.test(q.text.toLowerCase())) { f.n = String(players.filter((t) => t.id === HIM || t.id === e.id || ally(t)).length); break; }
      const s = W.map((w) => w.replace(/s$/, '')).find((w) => w !== '' && players.some((t) => t.side === w)) ?? (/\b(?:they|them|enemy|enemies|other team|opponents)\b/.test(q.text.toLowerCase()) ? '-' : him?.side ?? '');
      f.n = String(s === '' ? players.length : players.filter((t) => (s === '-' ? t.side !== him?.side : t.side === s)).length); break;
    }
    case 're.yesorno': c = q.said ?? ''; break;
    case 're.whome': if ((q.last ?? '') === '') c = 'none'; break;
    case 're.wherewewe': if ((q.subject ?? '') !== '') f.x = q.subject; else to = 'ans.saidnothing'; break;
    case 're.howknow': if (ofMyName(q.text)) c = 'name'; break;
    case 're.much': if (LITTLE.test(bareText(q.text))) c = 'little'; break;
    case 're.who': if (q.prev !== null) { const k = q.prev.killer ?? '', x = k !== '' && (q.last ?? '').includes(k) ? k : q.prev.x ?? q.prev.top ?? q.prev.boss ?? ''; if (x !== '') { f.x = x; c = 'yes'; } } break;
    case 're.where': if (q.prev !== null && (q.prev.dir ?? '') !== '') { f.dir = q.prev.dir; c = 'yes'; } break;
    case 'fun.dad': if (/\b(?:adopt|be my|(?:you|u|ur|youre|you are)(?: like)? (?:my|a) (?:new )?(?:dad|daddy|papa|father|mom|mum|mother)|are (?:you|u) my|im (?:your|ur) (?:\w+ )?(?:son|kid|child|daughter)|(?:hi|hello|thanks|ok|yes|bye) (?:dad|daddy|papa|mom))\b/.test(bareText(q.text))) c = 'kid'; break;
    case 'fun.sayhi': { const x = whomToGreet(q.text); if (x !== '') f.x = x; break; }
    case 'fun.five': if (/\b(?:hugs?|cuddles?|hugging)\b/.test(bareText(q.text))) c = 'hug'; break;
    case 'fun.rps': {
      const his = new Set<string>(); for (const w of bareText(q.text).split(' ')) if (RPS[w] !== undefined) his.add(RPS[w]);
      delete f.fav;
      if (his.size !== 1) break;
      const x = [...his][0], was = q.lastId === 'fun.rps' ? /\b(rock|paper|scissors)\b/.exec(q.last ?? '')?.[1] : undefined, its0 = was ?? ['rock', 'paper', 'scissors'][Math.min(2, Math.floor(q.roll(5) * 3))];
      f.x = x; f.fav = its0; c = x === its0 ? 'tie' : BEATS[x] === its0 ? 'win' : 'lose'; break;
    }
    case 'fun.coin': f.x = q.roll(1) < 0.5 ? 'heads' : 'tails'; break;
    case 'fun.dice': f.n = numberIn(q.text, 6, q.roll(2)); break;
    case 'fun.guess': f.n = numberIn(q.text, 10, q.roll(3)); break;
    case 'fun.guessed': if (q.prev !== null && q.prev.n !== undefined) f.n = q.prev.n; break;
    case 'fun.knock2': { const L = q.text.toLowerCase().replace(/['\u2019]/g, '').split(/[^a-z]+/).filter((w) => w !== '' && !/^(?:its|it|is|a|an|the|me|im|i|bro|lol)$/.test(w)); if (L.length > 0 && L.length <= 2 && L.every((w) => w.length <= 12 && !q.rude(w)) && !q.rude(L.join(''))) f.x = L.join(' '); break; }
    case 'fun.count': { const s = countSaid(q.text); if (s !== '') { f.said = s; c = 'yes'; } break; }
    case 'fun.sound': { let s = ''; for (const w of W) { const v = SOUND[w] ?? SOUND[w.replace(/s$/, '')]; if (v !== undefined) s = v; } if (s !== '') { f.said = s; c = 'yes'; } break; }
    case 'fun.rate': f.n = String(6 + Math.floor(q.roll(4) * 5)); break;
  }
  if (isNextOnly(id) && q.prev !== null) for (const w of want) if ((f[w] ?? '') === '' && q.prev[w] !== undefined) f[w] = q.prev[w];
  for (const k in f) if (f[k] === '') delete f[k];
  return out();
}
const nearestOf = <T extends { x: number; y: number }>(L: readonly T[], him: BsTank | undefined): T | undefined => (him === undefined ? undefined : L.reduce<T | undefined>((a, t) => (a === undefined || dist(t, him) < dist(a, him) ? t : a), undefined));
function healthOf(t: BsThing, f: BcFacts): string { const n = Math.round(t.hp * 100); if (n >= 97) return 'full'; f.n = String(Math.max(1, n)); return 'hp'; }
const HEALS = /\b(?:healer|medic|ambulance|surgeon|paramedic|doctor|nurse)\b/;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
export const clock = (d: Date, zone?: string): string => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: zone }).toLowerCase().replace(/[\u202f\u00a0]/g, ' ');
function clockIn(home: string): string { const z = zoneOf(home); if (z === '') return ''; try { return clock(new Date(), z); } catch { return ''; } }
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
export const day = (d: Date, date: boolean): string => (date ? `${MONTHS[d.getMonth()]} ${d.getDate()}` : DAYS[d.getDay()]);
