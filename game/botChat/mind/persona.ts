import { trait } from '../style';

const list = (s: string): string[] => s.trim().split(/\s*,\s*/);

const HOME = list(`brazil, canada, spain, italy, france, germany, poland, mexico, argentina, chile, colombia, peru, portugal, sweden, norway, denmark, finland, ireland, scotland, england, austria, belgium, switzerland, greece, croatia, romania,
  bulgaria, hungary, the netherlands, iceland, australia, new zealand, japan, south korea, india, indonesia, malaysia, thailand, vietnam, the philippines, singapore, kenya, south africa, morocco, egypt, estonia, latvia, lithuania, slovenia, uruguay`);

const FAV: Record<string, string[]> = {
  'fav.tank': list('twin, sniper, machine gun, flank guard, auto 3, overseer, destroyer, triple shot, tri angle, hunter, gunner, trapper, smasher, octo tank, penta shot, booster, fighter, ranger, assassin, necromancer, manager, hybrid, annihilator, spreadshot, sprayer, streamliner, factory, spike, auto 5, cyclone, overlord'),
  'fav.hatetank': list('destroyer, annihilator, necromancer, overlord, smasher, landmine, spike, sniper, ranger, hunter, trapper, booster, triplet, penta shot, machine gun, factory, assassin'),
  'fav.shape': list('pentagons, triangles, squares, hexagons, beta pentagons, alpha pentagons'),
  'fav.mode': list('ffa, maze ffa, tdm, domination, siege, tag, manhunt, capture the flag, soccer mode, outbreak, duos, squads, arms race, blackout, assault'),
  'fav.stat': list('reload, bullet damage, movement speed, bullet speed, bullet health, max health'),
  'fav.color': list('blue, green, red, orange, pink, purple, black, yellow, teal, gold, dark blue, light blue'),
  'fav.food': list('pizza, pasta, lasagna, ramen, fried rice, chicken, mac and cheese, soup, curry, sushi, garlic bread, spaghetti, toast with cheese, my moms cooking, fried chicken, a good burger, a big sandwich'),
  'fav.drink': list('water, apple juice, orange juice, iced tea, hot chocolate, lemonade, milk, tea, cola, mango juice, cold milk, green tea'),
  'fav.sweet': list('chocolate, ice cream, cake, apple pie, cheesecake, popcorn, dark chocolate, caramel, strawberry ice cream, banana bread, chocolate cake'),
  'fav.fruit': list('mango, watermelon, pineapple, banana, peach, melon, papaya'),
  'fav.animal': list('cats, dogs, foxes, penguins, owls, wolves, turtles, otters, dolphins, red pandas, sharks, horses, elephants, tigers, frogs'),
  'fav.catdog': list('cats, dogs'),
  'fav.music': list('rock, hip hop, pop, metal, jazz, rap, electronic music, lofi, piano music, reggae, country music, punk'),
  'fav.listen': list('lofi, rock, rap, game music, pop, jazz, metal, piano music, drum and bass'),
  'fav.movie': list('comedy, action, animation, science fiction, fantasy, adventure, horror, mystery'),
  'fav.book': list('fantasy, comics, science fiction, mystery, adventure, manga, history'),
  'fav.sport': list('football, basketball, swimming, tennis, volleyball, skateboarding, cycling, climbing, table tennis, hockey, running, badminton'),
  'fav.season': list('summer, winter, spring, autumn'),
  'fav.day': list('friday, saturday, sunday'),
  'fav.number': list('7, 3, 13, 42, 9, 11, 5, 27, 8, 21, 77, 17'),
  'fav.subject': list('math, art, science, history, music, biology, geography, english, gym class, physics, chemistry'),
  'fav.holiday': list('the beach, the mountains, the sea, camping, hiking, a road trip'),
  'fav.travel': list('japan, iceland, new zealand, italy, canada, norway, brazil, australia, greece, egypt, the mountains'),
  'fav.owl': list('night owl, early bird'),
  'fav.car': list('a fast sports car, an old van, a big truck, a tiny red car, an electric car, a jeep, a bus with a bed in it'),
  'fav.power': list('flying, stopping time, being invisible, super speed, teleporting, breathing under water, reading minds, talking to animals'),
  'fav.like': list('music, rain, video games, drawing, summer, good food, sleeping in, snow, long weekends, the sea, cooking'),
  'me.pet': list('cat, dog, hamster, turtle, parrot, rabbit, guinea pig'),
  'me.petname': list('max, luna, coco, milo, lucky, oreo, peanut, cookie, muffin, biscuit, pepper, snowy, shadow, pickles, noodle, mochi, kiwi, button, buddy, daisy, waffles, bean, pancake, toast'),
  'me.eaten': list('pizza, pasta, fried rice, chicken, curry, lasagna, ramen, mac and cheese, salad, rice and chicken'),
  'me.hobby': list('drawing, football, cooking, playing guitar, reading, swimming, riding my bike, taking photos, chess, building models, skating, baking, video games'),
};

const pick = (L: readonly string[], seed: number, k: number): string => L[Math.floor(trait(seed, k) * L.length)];
const num = (s: string): number => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return 100 + ((h >>> 0) % 100000); };

export const homeOf = (seed: number): string => pick(HOME, seed, 41);
export function favOf(id: string, seed: number): string {
  const L = FAV[id];
  if (L === undefined) return '';
  let v = pick(L, seed, num(id));
  if (id === 'fav.hatetank' && v === pick(FAV['fav.tank'], seed, num('fav.tank'))) v = L[(L.indexOf(v) + 1) % L.length];
  return v;
}
export function likes(x: string, seed: number): boolean {
  if (x === favOf('fav.hatetank', seed)) return false;
  const bare = (w: string): string => w.replace(/^(?:the|a|an) /, '').replace(/s$/, ''), b = bare(x);
  for (const id in FAV) if (id !== 'fav.hatetank' && bare(favOf(id, seed)) === b) return true;
  return trait(seed, num('like ' + b)) < 0.7;
}
const ZONE: Record<string, string> = {
  brazil: 'America/Sao_Paulo', canada: 'America/Toronto', spain: 'Europe/Madrid', italy: 'Europe/Rome', france: 'Europe/Paris', germany: 'Europe/Berlin', poland: 'Europe/Warsaw', mexico: 'America/Mexico_City', argentina: 'America/Argentina/Buenos_Aires', chile: 'America/Santiago',
  colombia: 'America/Bogota', peru: 'America/Lima', portugal: 'Europe/Lisbon', sweden: 'Europe/Stockholm', norway: 'Europe/Oslo', denmark: 'Europe/Copenhagen', finland: 'Europe/Helsinki', ireland: 'Europe/Dublin', scotland: 'Europe/London', england: 'Europe/London', austria: 'Europe/Vienna',
  belgium: 'Europe/Brussels', switzerland: 'Europe/Zurich', greece: 'Europe/Athens', croatia: 'Europe/Zagreb', romania: 'Europe/Bucharest', bulgaria: 'Europe/Sofia', hungary: 'Europe/Budapest', 'the netherlands': 'Europe/Amsterdam', iceland: 'Atlantic/Reykjavik', australia: 'Australia/Sydney',
  'new zealand': 'Pacific/Auckland', japan: 'Asia/Tokyo', 'south korea': 'Asia/Seoul', india: 'Asia/Kolkata', indonesia: 'Asia/Jakarta', malaysia: 'Asia/Kuala_Lumpur', thailand: 'Asia/Bangkok', vietnam: 'Asia/Ho_Chi_Minh', 'the philippines': 'Asia/Manila', singapore: 'Asia/Singapore',
  kenya: 'Africa/Nairobi', 'south africa': 'Africa/Johannesburg', morocco: 'Africa/Casablanca', egypt: 'Africa/Cairo', estonia: 'Europe/Tallinn', latvia: 'Europe/Riga', lithuania: 'Europe/Vilnius', slovenia: 'Europe/Ljubljana', uruguay: 'America/Montevideo',
};
export const zoneOf = (home: string): string => ZONE[home] ?? '';
export const favWords = (id: string): readonly string[] => FAV[id] ?? [];
export const HOMES: readonly string[] = HOME;
