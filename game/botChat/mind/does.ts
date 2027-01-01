const rows = (s: string): Map<string, string> => new Map(s.trim().split('\n').map((l) => { const k = l.indexOf('|'); return [l.slice(0, k).trim(), l.slice(k + 1).trim()] as [string, string]; }));

const TANK = rows(`
basic|one normal gun
twin|two guns side by side
sniper|one long gun that shoots far
machine gun|one wide gun that sprays bullets
flank guard|three guns that cover every side
director|6 drones that you steer
pounder|one heavy gun with big bullets
trapper|a gun that lays traps
smasher|no gun just a body that rams
double twin|two guns in front and two behind
triple shot|three guns in a fan
gunner|four small fast guns
hexa tank|six guns all around
dual|two long guns with double bullets
bulwark|two guns in front and traps behind
musket|two long fast guns side by side
assassin|a very long gun and a far view
hunter|a long gun with two shots in a row
minigun|a gun with three shots in a row
rifle|a long gun that shoots fast
bushwhacker|a sniper gun and traps behind
artillery|one heavy gun and two small ones
sprayer|a machine gun with extra bullets
tri angle|two guns behind that push it fast
auto 3|three turrets that aim on their own
trap guard|a gun in front and traps behind
tri trapper|three trap guns all around
triple twin|two guns to each of three sides
overseer|8 drones that you steer
cruiser|two guns of small fast swarm drones
underseer|dead squares that fight for you
spawner|4 small tanks that fight for you
manager|8 drones and it turns invisible
big cheese|one giant drone
destroyer|one slow gun with huge bullets
builder|a gun that lays big traps
launcher|a gun that shoots rockets
shotgun|lots of small bullets in one shot
eagle|a heavy gun and a push from behind
barricade|a gun that lays traps in a row
overtrapper|a trap gun and 6 drones
mega smasher|a bigger body that rams and no gun
spike|no gun but a body that rams harder
auto smasher|a ram body with a turret on top
landmine|a ram body that turns invisible
hewn double|six guns in front and behind
auto double|four guns and a turret on top
bent double|three guns in front three behind
penta shot|five guns in a fan
spreadshot|eleven guns in a very wide fan
bent hybrid|three guns in front and 3 drones
triplet|three guns close together
auto gunner|four small guns and a turret on top
nailgun|three small fast guns
auto 4|four turrets that aim on their own
machine gunner|five small guns that spray bullets
gunner trapper|two small guns and traps behind
cyclone|twelve small guns all around
overgunner|two small guns and 6 drones
octo tank|eight guns all around
hexa trapper|six trap guns all around
ranger|the longest gun and the farthest view
falcon|a very long gun and a fast push
stalker|a long gun and it turns invisible
auto assassin|a very long gun and a turret on top
deadeye|one far shot and 3 drones
predator|a long gun with three shots in a row
x hunter|a long gun with two shots in a row
poacher|a hunter gun and 3 drones
ordnance|a hunter gun and two small ones
nimrod|six guns to the front that shoot far
single|one gun a bit stronger than basic
streamliner|a gun with five shots in a row
crop duster|a minigun and 3 drones
vulture|a minigun and a push from behind
crossbow|seven thin guns in a fan
armsman|a rifle and 3 drones
mortar|one heavy gun and four small ones
beekeeper|a heavy gun and small fast bees
field gun|a rocket gun and two small ones
redistributor|a machine gun with extra bullets
phoenix|a sprayer and a push from behind
atomizer|a machine gun that never stops
fighter|three guns and two that push you
booster|a gun and four behind that push you
bomber|a fast body and traps behind
auto tri angle|a tri angle with a turret on top
surfer|a fast body and small swarm drones
auto 5|five turrets that aim on their own
mega 3|three big turrets that aim alone
banshee|6 drones and three turrets
conqueror|a destroyer gun and traps
fortress|swarm drones and traps all around
septa trapper|seven trap guns all around
overlord|four spawners and 8 drones you steer
auto overseer|8 drones and a turret on top
overdrive|8 drones with a little gun on each
commander|6 drones and three swarm guns
carrier|three guns of small swarm drones
battleship|swarm drones from both sides
auto cruiser|swarm drones and a turret on top
necromancer|an army of dead squares
maleficitor|dead squares that nobody sees
infestor|a big army of eggs
factory|6 small tanks that fight for you
auto spawner|4 small tanks and a turret on top
annihilator|one slow gun with the biggest bullets
hybrid|a destroyer gun and 3 drones
auto builder|big traps and a turret on top
engineer|traps that shoot on their own
boomer|traps that come back to you
skimmer|rockets that shoot too
twister|rockets that spin and shoot
swarmer|hives that send out bees
sidewinder|rockets that fly like a snake
healer|bullets that heal your team`);

const SKILL = rows(`
reload|your guns shoot faster
penetration|your bullets go through more
bullet health|your bullets dont break so fast
bullet damage|your bullets hurt more
bullet speed|your bullets fly faster
shield capacity|you get a bigger shield
body damage|you hurt more when you ram
max health|you can take more hits
shield regen|your shield comes back faster
movement speed|you drive faster`);
const SHAPE = rows(`
egg|the smallest food there is
square|food with 4 sides
triangle|food with 3 sides
pentagon|food with 5 sides
hexagon|food with 6 sides
beta pentagon|a big pentagon worth 5 normal ones
alpha pentagon|a huge pentagon worth 30 normal ones`);
const SAME: Readonly<Record<string, string>> = { 'bullet penetration': 'penetration', health: 'max health', shield: 'shield capacity', regen: 'shield regen', regeneration: 'shield regen', speed: 'movement speed' };
const WANT: readonly (readonly [RegExp, string])[] = [
  [/\b(?:shoot|shoots|shooting|fire|fires|firing) (?:\w+ )?(?:faster|quicker|more|rate)\b|\bfaster (?:shooting|firing|shots|guns?)\b|\bfire ?rate\b/, 'reload'], [/\b(?:go|goes|going|pierce) through\b|\bpierc\w+\b/, 'penetration'],
  [/\bshield\b.*\b(?:back|faster|fill\w*|again)\b|\bheal\w*\b/, 'shield regen'], [/\bshield\b/, 'shield capacity'], [/\bram\w*\b|\bcrash\w*\b|\bbump\w*\b/, 'body damage'],
  [/\bbullets?\b.*\b(?:fast\w*|speed|quick\w*|fly)\b|\bfast\w* bullets?\b/, 'bullet speed'], [/\bbullets?\b.*\b(?:last|live|longer|break)\b/, 'bullet health'], [/\bdamage\b|\bhurts? more\b|\bstrong\w*\b.*\bbullets?\b|\bbullets?\b.*\bstrong\w*\b|\bhits? hard\w*\b/, 'bullet damage'],
  [/\b(?:health|hp|surviv\w+|live longer|tough\w*|tank\w* more|more hits|die less)\b/, 'max health'], [/\b(?:fast\w*|speed|quick\w*|drive|slow)\b/, 'movement speed'], [/\bstronger\b|\bbullets?\b/, 'bullet damage'],
];

export const tankDoes = (name: string): string => TANK.get(name) ?? '';
export const ofMine = (s: string): string => s.replace(/\b(for|to|push) you\b/g, '$1 me').replace(/\byour\b/g, 'my').replace(/\byou\b/g, 'i');
interface Gun { turretType?: string; angle?: number; xOffset?: number; yOffset?: number; bps?: number; altFire?: boolean; projectileType?: { visual?: string; motionType?: string; maxAlive?: number; lifetime?: number } | null }
export function gunsOf(T: readonly Gun[]): string {
  const seen = new Set<string>(), ways: [Set<number>, Set<number>] = [new Set(), new Set()];
  let guns = 0, traps = 0, autos = 0, drones = 0, cars = 0, small = 0;
  for (const t of T) {
    if (t.turretType !== undefined && t.turretType !== 'regular') { if (t.turretType !== 'decorative') autos++; continue; }
    if (t.altFire === true || !((t.bps ?? 0) > 0)) continue;
    const p = t.projectileType, mo = p?.motionType, trap = p?.visual === 'trap', a = Math.round((((t.angle ?? 0) * 180) / Math.PI % 360 + 360) % 360 / 5) % 72;
    if (!trap && (mo === 'swarm' || p?.visual === 'swarm' || ((mo === 'chase' || mo === 'motor') && (p?.lifetime ?? 0) > 0))) { small++; continue; }
    if (!trap && mo === 'motor') { cars++; continue; }
    if (!trap && mo === 'chase') { drones++; continue; }
    const k = a + ' ' + Math.round((t.xOffset ?? 0) * 10) + ' ' + Math.round((t.yOffset ?? 0) * 10);
    if (seen.has(k)) continue;
    seen.add(k); ways[trap ? 1 : 0].add(Math.floor(a / 9)); if (trap) traps++; else guns++;
  }
  const n = (k: number, one: string, many: string): string => (k <= 0 ? '' : k === 1 ? 'one ' + one : k + ' ' + many), round = (W: Set<number>): string => (W.size >= 5 ? ' all around' : '');
  const L = [drones > 0 ? 'drones' : '', cars > 0 ? 'little tanks' : '', guns > 0 ? n(guns, 'gun', 'guns') + round(ways[0]) : '', traps > 0 ? n(traps, 'trap gun', 'trap guns') + round(ways[1]) : '', n(autos, 'auto gun', 'auto guns'), small > 0 ? 'small drones' : ''].filter((x) => x !== '');
  if (L.length === 0) return 'no gun just a body that rams';
  while (L.length > 3) L.pop();
  for (;;) { const s = L.length < 2 ? L[0] : L.slice(0, -1).join(' ') + ' and ' + L[L.length - 1]; if (s.length <= 38 || L.length < 2) return s; L.pop(); }
}
Object.setPrototypeOf(SAME, null);
export function skillDoes(name: string): [string, string] { const n = SAME[name] ?? name, d = SKILL.get(n); return d === undefined ? ['', ''] : [n, d]; }
export function skillFor(line: string): string { for (const [re, s] of WANT) if (re.test(line)) return s; return ''; }
export function shapeIs(name: string): [string, string, string] { const n = name.replace(/s$/, ''), d = SHAPE.get(n); return d === undefined ? ['', '', ''] : [n, n.replace(/ p/, 'P'), d]; }
export const ALL_DOES: readonly (readonly [string, string])[] = [...TANK, ...SKILL, ...SHAPE];
