const book = (s: string): ReadonlyMap<string, string> => { const M = new Map<string, string>(); for (const p of s.split(/[;\n]/)) { const i = p.indexOf('='); if (i > 0) for (const k of p.slice(0, i).split('|')) M.set(k.trim(), p.slice(i + 1).trim()); } return M; };

const CAPITALS = book(`france=paris;germany=berlin;spain=madrid;italy=rome;england|uk|united kingdom|great britain|britain=london;scotland=edinburgh;wales=cardiff;ireland=dublin;portugal=lisbon
netherlands|holland=amsterdam;belgium=brussels;austria=vienna;switzerland=bern;poland=warsaw;czech republic|czechia=prague;hungary=budapest;greece=athens;sweden=stockholm;norway=oslo;finland=helsinki
denmark=copenhagen;iceland=reykjavik;turkey=ankara;russia=moscow;ukraine=kyiv;romania=bucharest;bulgaria=sofia;croatia=zagreb;serbia=belgrade;slovakia=bratislava;slovenia=ljubljana;latvia=riga;estonia=tallinn
lithuania=vilnius;usa|us|america|united states|united states of america=washington dc;canada=ottawa;mexico=mexico city;brazil=brasilia;argentina=buenos aires;chile=santiago;peru=lima;colombia=bogota
venezuela=caracas;cuba=havana;uruguay=montevideo;ecuador=quito;paraguay=asuncion;jamaica=kingston;japan=tokyo;china=beijing;india=new delhi;south korea|korea=seoul;thailand=bangkok;vietnam=hanoi
philippines=manila;malaysia=kuala lumpur;nepal=kathmandu;mongolia=ulaanbaatar;pakistan=islamabad;egypt=cairo;morocco=rabat;kenya=nairobi;nigeria=abuja;ethiopia=addis ababa;ghana=accra;tunisia=tunis
algeria=algiers;south africa=pretoria;australia=canberra;new zealand=wellington;saudi arabia=riyadh;texas=austin;california=sacramento;florida=tallahassee`);
const COLORS = book(`sky|sea|ocean|water=blue;grass|frog|leaf|leaves|cucumber|cactus=green;sun|banana|lemon|corn|cheese=yellow;snow|milk|polar bear|sugar|salt|cotton=white;blood|tomato|strawberry|fire truck|ketchup|ruby=red
orange|carrot|pumpkin=orange;coal|night|coffee=black;chocolate|poop|wood=brown;elephant|mouse|stone=grey;flamingo|pig=pink;eggplant=purple;apple=red or green;zebra|panda|penguin=black and white`);
const LEGS = book(`dog|cat|horse|cow|pig|sheep|lion|tiger|elephant|mouse|rat|frog|bear|wolf|fox|rabbit|giraffe|zebra|turtle|lizard|goat|donkey|chair|table=4;spider|scorpion|octopus=8;ant|bee|fly|insect|beetle|bug|butterfly|ladybug|mosquito=6
crab|lobster|shrimp=10;human|person|man|woman|bird|chicken|duck|penguin|ostrich|eagle|parrot|kangaroo|monkey=2;snake|fish|worm|snail|dolphin|whale|shark=0`);
const SIDES = book('triangle=3;square|rectangle|diamond=4;pentagon=5;hexagon=6;heptagon=7;octagon=8;cube=6;circle=0');
const WHEELS = book('car=4;bike|bicycle|motorcycle|motorbike|scooter=2;tricycle=3;unicycle=1;boat=0');
const OPPOSITES = book(`big=small;small=big;hot=cold;cold=hot;up=down;down=up;fast=slow;slow=fast;good=bad;bad=good;black=white;white=black;day=night;night=day;left=right;right=left;yes=no;no=yes;open=closed;closed=open
old=young;young=old;new=old;happy=sad;sad=happy;love=hate;hate=love;light=dark;dark=light;high=low;low=high;never=always;always=never;rich=poor;poor=rich;strong=weak;weak=strong;in=out;out=in;on=off;off=on
first=last;last=first;early=late;late=early;long=short;short=long;hard=easy;easy=hard;full=empty;empty=full;wet=dry;dry=wet;clean=dirty;dirty=clean;north=south;south=north;east=west;west=east;win=lose;lose=win
friend=enemy;enemy=friend;loud=quiet;quiet=loud;start=end;end=start;true=false;false=true;top=bottom;bottom=top;inside=outside;outside=inside;fat=thin;thin=fat;tall=short;brave=scared;alive=dead;dead=alive;boring=fun;fun=boring
heavy=light;soft=hard;sweet=sour;front=back;push=pull;buy=sell;give=take;before=after;after=before;nice=mean;mean=nice;ugly=pretty;pretty=ugly;smart=dumb;everything=nothing;nothing=everything`);
const SOUNDS = book('cow=moo;dog=woof;cat=meow;duck=quack;pig=oink;sheep=baa;goat=meh;lion|bear|tiger=roar;frog=ribbit;rooster=cock a doodle doo;chicken=cluck cluck;horse=neigh;bee=bzzz;snake=hisss;mouse=squeak;owl=hoo hoo;wolf=awooo;bird=tweet tweet;fox=nobody knows lol;turkey=gobble gobble;donkey=hee haw;ghost=boo;tank=boom');
const TONGUE = book(`brazil|portugal=portuguese;mexico|spain|argentina|peru|colombia|chile|cuba=spanish;austria|germany=german;switzerland=german french and italian;canada=english and french;usa|america|england|australia|new zealand|uk=english
france=french;italy=italian;belgium=dutch french and german;netherlands|holland=dutch;china=chinese;japan=japanese;korea|south korea=korean;russia=russian;poland=polish;sweden=swedish;greece=greek;turkey=turkish`);
const IN = book(`days week=7;days year=365;days leap year=366;months year=12;weeks year=52;weeks month=about 4;hours day=24;minutes hour=60;seconds minute=60;seconds hour=3600;letters alphabet=26;years decade=10;years century=100
cents dollar=100;cents euro=100;meters kilometer|meters km=1000;grams kilo|grams kilogram=1000;centimeters meter|cm meter=100;inches foot=12;eggs dozen=12;players soccer team|players football team=11;players basketball team=5
colors rainbow=7;states usa|states america|states us=50;strings guitar=6;strings violin=4;keys piano=88;continents world|continents earth|continents=7;planets solar system|planets=8;oceans world|oceans earth|oceans=5;bones body|bones human body|bones human=206
teeth human|teeth person|teeth adult=32;hearts octopus=3;eyes spider=most have 8;fingers hand=5;seasons year=4;cards deck=52;days february=28 or 29;days january|days march|days may|days july|days august|days october|days december=31
days april|days june|days september|days november=30;countries world=around 195;minutes day=1440;quarters game=4;zeros million=6;zeros thousand=3;zeros billion=9;sides dice=6;holes golf=18`);
const ROW = (s: string): readonly string[] => s.split(' ');
const DAYS = ROW('monday tuesday wednesday thursday friday saturday sunday'), MONTHS = ROW('january february march april may june july august september october november december');
const ONE: readonly (readonly [RegExp, string])[] = [
  [/\b(?:biggest|largest) country\b/, 'russia'], [/\bsmallest country\b/, 'vatican city'], [/\b(?:biggest|largest) land animal\b/, 'the elephant'], [/\b(?:biggest|largest|heaviest) (?:animal|mammal|whale)\b/, 'the blue whale'],
  [/\btallest animal\b/, 'the giraffe'], [/\bfastest bird\b/, 'the falcon'], [/\bfastest (?:land )?animal\b/, 'the cheetah'], [/\b(?:biggest|largest) bird\b/, 'the ostrich'], [/\bslowest animal\b/, 'the sloth'],
  [/\b(?:biggest|largest) ocean\b/, 'the pacific'], [/\b(?:biggest|largest) planet\b/, 'jupiter'], [/\bsmallest planet\b/, 'mercury'], [/\bhottest planet\b/, 'venus'], [/\bred planet\b/, 'mars'],
  [/\bplanet\b.*\b(?:closest|nearest) to the sun\b|\b(?:closest|nearest) planet to the sun\b/, 'mercury'], [/\b(?:biggest|largest) continent\b/, 'asia'], [/\bsmallest continent\b/, 'australia'],
  [/\b(?:highest|tallest|biggest) mountain\b/, 'mount everest'], [/\blongest river\b/, 'the nile'], [/\btallest building\b/, 'the burj khalifa'], [/\bhow deep is the (?:ocean|sea)\b|\bdeepest (?:point|spot|place|part)\b.*\b(?:ocean|sea)\b/, 'about 11 km at the deepest spot'],
  [/\bhow far (?:away )?is the moon\b/, 'about 384000 km'], [/\bhow far (?:away )?is the sun\b/, 'about 150 million km'], [/\bspeed of light\b|\bhow fast is light\b/, 'about 300000 km a second'], [/\bspeed of sound\b/, 'about 340 meters a second'],
  [/\bhow hot is the sun\b/, 'about 5500 degrees on the outside'], [/\bwater (?:boil|boils|start to boil|cook)\b|\bboiling point\b/, '100 degrees celsius'], [/\bwater (?:freeze|freezes)\b|\bfreezing point\b/, '0 degrees celsius'],
  [/\bformula (?:of|for) water\b/, 'h2o'], [/\bwhat(?:s| is) h2o\b/, 'water'], [/\b(?:what|which) country\b.*\beiffel tower\b/, 'france'], [/\beiffel tower\b/, 'paris'], [/\bwhere (?:is|are)\b.*\bpyramids?\b/, 'egypt'],
  [/\bwhere (?:is|s)\b.*\bbig ben\b/, 'london'], [/\bwhere (?:is|s)\b.*\bstatue of liberty\b/, 'new york'], [/\bwhere (?:is|s)\b.*\bgreat wall\b/, 'china'], [/\bkilo(?:gram)?s? of (?:feathers|steel|iron|bricks|stones?|wood)\b/, 'both the same'],
  [/\bwhat do cows drink\b/, 'water i know that trick'], [/\bwhat do bees make\b/, 'honey'], [/\bwhere does the sun (?:rise|come up)\b/, 'in the east'], [/\bwhere does the sun (?:set|go down)\b/, 'in the west'],
];

const pick = (M: ReadonlyMap<string, string>, w: string): string => {
  const W = w.replace(/^(?:a|an|the|one|normal|of) /, '').trim().split(' ');
  for (let n = Math.min(W.length, 5); n > 0; n--) { const k = W.slice(0, n).join(' '), v = M.get(k) ?? M.get(k.replace(/s$/, '')); if (v !== undefined) return v; }
  return '';
};
const ON = /^(?:(?:and|ok|okay|now|then|so|what about|how about|whats|what is|of|from|with|the one of|that of|the capital of|try) )*([a-z ]+)$/;
function alsoOf(t: string, was: string): string {
  const m = ON.exec(t);
  if (m !== null) for (const B of [CAPITALS, COLORS, LEGS, WHEELS, SIDES, OPPOSITES, SOUNDS, TONGUE]) for (const v of B.values()) if (v === was) { const a = pick(B, m[1]); if (a !== '') return a; break; }
  return '';
}
export function quizOf(t: string, was = ''): string {
  let m = /\bcapital (?:city )?(?:of|from|in) (?:the )?([a-z ]+)$/.exec(t) ?? /\b([a-z ]+?)(?:s)? capital(?: city)?$/.exec(t.replace(/^(?:whats|what is|do (?:u|you) know|tell me|and) /, '').replace(/^the /, ''));
  if (m !== null) { const c = pick(CAPITALS, m[1]); if (c !== '') return c; }
  if (was !== '') { const a = alsoOf(t, was); if (a !== '') return a; }
  if ((m = /\bhow many legs (?:does|do|has|have|did|are on|on) (?:a |an |the )?([a-z]+)/.exec(t)) !== null) return pick(LEGS, m[1]);
  if ((m = /\bhow many (?:sides|corners) (?:does|do|has|have|are on|on|are in) (?:a |an |the )?([a-z]+)/.exec(t)) !== null) return pick(SIDES, m[1]);
  if ((m = /\bhow many wheels (?:does|do|has|have|are on|on) (?:a |an |the )?([a-z]+)/.exec(t)) !== null) return pick(WHEELS, m[1]);
  if ((m = /\b(?:what|which|whats the) colou?rs? (?:is|are|has|have|does|do|of) (?:a |an |the )?([a-z ]+)$/.exec(t) ?? /\bcolou?r of (?:a |an |the )?([a-z ]+)$/.exec(t)) !== null) return pick(COLORS, m[1]);
  if ((m = /\bopposite of ([a-z]+)/.exec(t) ?? /\bopposite word (?:of|for) ([a-z]+)/.exec(t)) !== null) return pick(OPPOSITES, m[1]);
  if ((m = /\b(?:sound|noise|noises|sounds) (?:does|do|makes?|has) (?:a |an |the )?([a-z]+)/.exec(t) ?? /\bhow does (?:a |an |the )?([a-z]+) (?:sound|go)\b/.exec(t) ?? /\bwhat (?:does|do) (?:a |an |the )?([a-z]+) say$/.exec(t)) !== null) return pick(SOUNDS, m[1]);
  if ((m = /\b(?:what|which) language (?:do|does|did)?\s*(?:they|people|you|u)?\s*(?:speak|talk) in (?:the )?([a-z ]+)$/.exec(t) ?? /\b(?:what|which) language (?:is|do they) spoken in (?:the )?([a-z ]+)$/.exec(t)) !== null) return pick(TONGUE, m[1]);
  if ((m = /\b(?:what|which)(?: (?:day|month))? (?:comes|is|day is|month is|follows) after ([a-z]+)\b/.exec(t) ?? /\bafter ([a-z]+) comes\b/.exec(t)) !== null) for (const L of [DAYS, MONTHS]) { const i = L.indexOf(m[1]); if (i >= 0) return L[(i + 1) % L.length]; }
  if ((m = /\b(?:what|which)(?: (?:day|month))? (?:comes|is|was) before ([a-z]+)\b/.exec(t)) !== null) for (const L of [DAYS, MONTHS]) { const i = L.indexOf(m[1]); if (i >= 0) return L[(i + L.length - 1) % L.length]; }
  if ((m = /\b(?:what|which) letter (?:comes|is) after ([a-y])\b/.exec(t)) !== null) return String.fromCharCode(m[1].charCodeAt(0) + 1);
  if ((m = /\bhow many ([a-z]+)\b(?: (?:are there|are|is|does|do|has|have|there are|make|fit|got))*(?: (?:in|on|of))?(?: (?:a|an|the|one|1|normal))*(?: ([a-z ]+?))?(?: (?:have|has|got|there))?$/.exec(t)) !== null) { const v = IN.get(m[2] === undefined ? m[1] : `${m[1]} ${m[2]}`) ?? (m[2] === undefined ? undefined : IN.get(`${m[1]} ${m[2].replace(/s$/, '')}`)); if (v !== undefined) return v; }
  for (const [re, a] of ONE) if (re.test(t)) return a;
  return '';
}

const WORDS = book(`spanish=hola,gracias,adios,si,no;french=bonjour,merci,au revoir,oui,non;german=hallo,danke,tschuss,ja,nein;italian=ciao,grazie,ciao,si,no;portuguese|brazilian=ola,obrigado,tchau,sim,nao;russian=privet,spasibo,poka,da,nyet
japanese=konnichiwa,arigato,sayonara,hai,iie;dutch=hoi,dank je,doei,ja,nee;polish=czesc,dziekuje,pa pa,tak,nie;turkish=merhaba,tesekkurler,hosca kal,evet,hayir;swedish=hej,tack,hej da,ja,nej;danish=hej,tak,farvel,ja,nej
norwegian=hei,takk,ha det,ja,nei;finnish=moi,kiitos,hei hei,kylla,ei;greek=yassou,efharisto,yassou,ne,ohi;korean=annyeong,gomawo,annyeong,ne,ani;chinese|mandarin=ni hao,xie xie,zai jian,shi,bu shi;hungarian=szia,koszi,szia,igen,nem
czech=ahoj,diky,ahoj,ano,ne;romanian=salut,multumesc,pa,da,nu;ukrainian=pryvit,dyakuyu,buvay,tak,ni;latin=salve,gratias,vale,ita,non;hawaiian=aloha,mahalo,aloha,ae,aole;english=hello,thank you,bye,yes,no`);
export function sayIn(t: string, was?: string): string {
  const m = /\bin ([a-z]+)(?: (?:please|pls|now|then|lol|bro))?$/.exec(t) ?? /\b([a-z]+) (?:word )?for (?:hello|hi|hey|thanks|thank you|bye|goodbye|yes|no)$/.exec(t) ?? /\b(?:say|speak|teach me|know) (?:something |some |a word of |a |any )?([a-z]+)(?: word| words)?(?: to me)?$/.exec(t), W = m === null ? undefined : WORDS.get(m[1]);
  if (W !== undefined && was !== undefined && /^(?:(?:and|ok|what about|how about|now|then) )*in [a-z]+$/.test(t)) for (const w of WORDS.values()) { const i = w.split(',').indexOf(was); if (i >= 0) return W.split(',')[i]; }
  const q = /^(?:(?:and|so|ok|but|wait|oh) )*(?:whats|what (?:does|do|is|did)) (it|that|this|[a-z]+(?: [a-z]+)?) mean(?:s|ing)?(?: in english)?(?: again)?$/.exec(t);
  if (q !== null) { const w = /^(?:it|that|this)$/.test(q[1]) ? was ?? '' : q[1]; if (w !== '') for (const [k, v] of WORDS) { const i = k === 'english' ? -1 : v.split(',').indexOf(w); if (i >= 0) return WORDS.get('english')!.split(',')[i]; } }
  if (W === undefined || !/\b(?:say|says|said|whats|what|how|word|teach|translate|know|speak|hello|hi|thanks|bye)\b/.test(t)) return '';
  const L = W.split(',');
  return /\b(?:thanks|thank you|thank u|thx|ty)\b/.test(t) ? L[1] : /\b(?:bye|goodbye|good bye|cya|see you)\b/.test(t) ? L[2] : /\byes\b/.test(t) ? L[3] : /\bno\b/.test(t) ? L[4] : /\b(?:hello|hi|hey|something|sth|a word|anything|words?|speak)\b/.test(t) ? L[0] : '';
}
export const asksOfAll = (t: string): '' | 'quiz' | 'say' => (quizOf(t) !== '' ? 'quiz' : sayIn(t) !== '' && !/^(?:do|can|could) (?:u|you) (?:know|speak) [a-z]+$/.test(t) ? 'say' : '');
