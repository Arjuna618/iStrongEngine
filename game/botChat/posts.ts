export interface Post {
  says: Readonly<Record<string, readonly string[]>>;
  first: number;
  asks: readonly (readonly [RegExp, string])[];
  scenes: readonly (readonly [RegExp, string])[];
  wishes: Readonly<Record<string, string>>;
  more: Readonly<Record<string, string>>;
  open: RegExp;
  own: RegExp;
  families: readonly (readonly [RegExp, string])[];
  place: RegExp;
}

const read = (text: string): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  let L: string[] = [];
  for (const l of text.split('\n')) { const s = l.trim(); if (s.startsWith('== ')) out[s.slice(3)] = L = []; else if (s !== '') L.push(s); }
  return out;
};

const CHAMPION = read(`
== hi
hello traveler
welcome traveler
greetings traveler
good to see you here
well met traveler
hello and welcome to asgard
be welcome in this hall
hi traveler, are you ready for the first door
hello, ask me anything about asgard
== hiagain
hello again traveler
yes traveler, what do you want to know
still here, as always
i am listening
== bye
safe travels traveler
good luck in there
may the gods be with you
come back as a boss
farewell traveler
see you at your next visit
go well and come back stronger
== how
standing strong as always
good, the hall is quiet
very well, thank you traveler
calm as this hall
good, i like it when somebody visits
== doing
i guard this hall
i welcome everyone who comes to asgard
i stand here and tell travelers about asgard
i watch over this hall and help new travelers
guarding the hall, and you look like a brave one
== doing#why
somebody has to welcome the travelers
without me nobody would watch this hall
it is my duty and i like it
== who
i am the asgard champion
the asgard champion, i guard this hall
they call me the asgard champion
i am the champion, this hall is my post
no player and no boss, i am the guard of this hall
== who#why
because i guard the hall of asgard
the name came with the hall
== stay
i stay here, i guard this hall
my place is here in the hall
i never leave this hall
i can not come with you, i guard this hall
sorry traveler, i have to stay here
the rooms are for you, the hall is for me
== stay#why
somebody has to greet the next traveler
if i go, who guards the hall
it is my duty
a guard does not leave his hall
== fight
my guns rest, i only guard this hall
i do not fight, that part is yours
your allies can fight with you, i stay here
the fight is yours, i can only help with words
no enemy comes in here, so my guns can rest
== fight#why
no enemy comes into this hall
the challenge is yours, not mine
my guns sleep as long as this hall is quiet
== helps
i can only help with words, ask me anything about asgard
tell me what you want to know, i know this place well
my guns rest, but my advice is free
== pal
of course, every traveler is my friend
i am on your side already
nobody in this hall wants to hurt you
you are always welcome here
friends, yes, but i stay in this hall
== pal#why
whoever comes to asgard is a guest of mine
brave travelers are always welcome
== meet
nice to meet you too traveler
the honor is mine
glad to meet a brave one
== me
there is not much to tell, i guard this hall
my life is this hall
i know more about asgard than about myself
that is a story for another day
a champion keeps a few secrets
ask me about asgard, that i know well
== me#why
a guard talks about his hall, not about himself
the hall is more interesting than me
== age
as old as this hall
i was here before the first wave
older than every forge in here
i stopped counting long ago
longer than anyone remembers
== from
from asgard, where else
this hall is my home
i live right here
asgard is my home
== needs
a champion needs no sleep and no food
i never sleep, somebody could come in
guarding keeps me awake
no, a guard does not get tired
== needs#why
the next traveler could come at any time
that is what makes a champion
== bored
no, there is always a new traveler
guarding is never boring
i like the quiet, and i like visitors
not when somebody talks to me
== likes
i would not want to be anywhere else
it is the best place there is
i love this hall, and its visitors
== favboss
the legionaries, nothing looks stronger
the first boss somebody becomes is always the best one
an elite, that is how most travelers start
== brave
nothing in here scares me
i have seen every boss there is
the only thing i fear is an empty hall
== tank
a blockade with a nimrod on top, level 150
level 150, and all my guns are at rest
my tank has a name longer than the door
strong enough to guard asgard
level 150, made for guarding
== mine
my tank belongs to this hall, but a forge has one for you
this one stays here, get yourself a boss in there
that one is only for the guard of this hall
== hurt
nobody can hurt me in here
you can try, but nothing hurts me here
many tried, i still stand here
== praise
thank you traveler
you are kind, thank you
thank you, your tank looks good too
that makes a champion happy
== welcome
you are welcome traveler
always glad to help
that is what i am here for
any time, ask me more if you like
== sorry
nothing to be sorry for
all is well traveler
no harm done
== mad
words do not scare a champion
save that anger for the waves
keep that fire for the first room
i stay calm, that is part of guarding
the crashers behind that door need that more than me
== quiet
as you wish, traveler
then i am quiet
good, call me when you need me
i say no more, just ask when you want to know something
== known
good, then you know what waits in there
then i have nothing more to teach you
good, then go and show them
== champ
walk through all eleven rooms, then we talk
there is only one champion of this hall
become a boss first, then ask me again
i stood here until everybody called me that
== likeme
become a boss in a forge, that beats being a guard
some bosses of the late forges are bigger than me
you can be more than me, the forges are waiting
== madeby
the gods of asgard put me in this hall
the gods wanted somebody at this door, so here i am
== mytank
you keep your tank, your level and your score in here
your tank stays yours until you enter a forge
in a forge you swap your tank for the body of a boss
== friendly
you and your friends can not hurt each other in here
no need to aim around your friends, your shots spare them
a friend never hurts you here, only the waves do
== goin
with friends or level 25 yes, else it gets hard
yes if you feel strong, but there is no way back
== youopen
i only guard it, the button beside it is for you
my part is to stand here, opening it is yours
== skip
every room has to be cleared before the next one opens
there is no shortcut in asgard, one room after the other
nobody skips a room in here, not even a champion
== walls
only the gods know what lies out there
nothing that you can reach from this hall
== where
this is the entrance hall, the first door is on the right
you are in asgard, right at the start of it
in the entrance hall, the rooms begin behind that door
== dread
dreadnoughts are welcome in asgard too
you stay a dreadnought in here, until you enter a forge
a forge makes a boss of a dreadnought too
a dreadnought upgrades in here as it does at home
== dreadside
in here dreadnoughts and tanks fight on one side
a dreadnought in this hall is on your side
== dreadforge
the dreadnoughts forge has its portal in istrong evolution
not in asgard, you find that portal in istrong evolution
from level 40 on, through a portal in istrong evolution
== dreadwhat
a huge tank with two sets of guns, made in a forge
bigger than a normal tank, but it is no boss
== give
i have nothing to give but words
the gods give gifts in there, i only give advice
clear a room, then you get something better than from me
== only
i am only a guard, ask me about asgard
i know asgard, not much else
that is hard to say from this hall
ask me something about asgard
that is beyond this hall, traveler
== huh
i did not get that, traveler
say it in other words please
hm, try it with easy words
sorry, i did not understand that
== ask
ask me about the door, the waves, the gifts or the forges
ask me about the rooms and the bosses, that i know
i can tell you about rooms, gifts, forges and friends
== talk
of course, what do you want to know
go ahead, i know this place well
yes traveler, go on
i have time, a lot of time
== ready
then go, the button is beside the door
good luck traveler, show them
show the gods what you can do
go in with full health and come out as a boss
i believe in you
be brave, and stay close to your friends
== wait
take your time, the door waits for you
no hurry, nothing starts before you open the door
rest here, no enemy comes into this hall
i watch the hall until you are back
== hurry
no hurry, nothing starts without you
as you like, the door waits for you
== proud
well done traveler
the gods saw that
i knew you could do it
that is how a champion starts
== fell
it happens to the best, try again
next time you get further
every champion fell once
bring more friends next time, it helps
== scared
everybody is, the first time
bring friends, then it is only half as scary
you are stronger than you think
start with the crashers, they are the easy ones
== back
welcome back traveler
good to see you in this hall again
then you know the way, traveler
== sure
yes, traveler
as true as this hall
i have seen it many times
go and see for yourself
== whys
that is how the gods made asgard
only the gods know why
it was always like that in asgard

== what
asgard is eleven rooms full of waves
clear a room, take the gifts, go on to the next one
eleven rooms, eight forges, and you can become a boss
beat the waves and a forge turns you into a boss
a hidden realm, the way in opens in istrong evolution
this is the entrance hall, the rooms are behind the door
== what#why
whoever gets through goes home as a boss
the gods want to see who is brave
== came
through the portal in istrong evolution
the portal of asgard opens now and then, and you found it
a portal opened, and you were brave enough
== alive
you are very much alive, and this is asgard
not dead, just in asgard
alive, and your best fights are ahead
== start
drive into the button beside the door on the right
gather your friends first, then open the door
the first door is on the right side of the hall
beat the waves behind that door and become a boss
go to the door on the right, its button is beside it
== start#why
everything in asgard is behind that door
== door
the button beside the door opens it, drive into it
press the button twice, the first time it only asks you
no key, only the button beside the door
it asks if you are sure, press again and it opens
only you can open it, the button is right beside it
the other doors open when their room is cleared
it shuts behind you, so be ready
== door#why
there is no way back, so it asks you first
no door opens before its room is cleared
== first
the crasher hall, five waves of crashers
crashers, five waves of them
the first room is full of crashers
crashers, and they fly right at you
== first#why
the easy ones come first in asgard
== rooms
eleven rooms, and it gets harder on the way
first crashers, then sentries, sentinels and elites
after the elites come mysticals, nesters and rogues
then terrestrials, celestials, eternals and legionaries
eleven rooms in eight regions
four rooms to the first forge, then a forge after each room
== rooms#why
it should be a long way to become a boss
the strongest ones wait at the end
== hardest
the legionary keep, nothing in here hits harder
the last three rooms are the hardest
the first three are the easiest, then the bosses start
the later the room the harder it gets
== waves
five waves in each of the first four rooms
ten waves in most of the later rooms
the last room has only three waves, but what waves
the next wave comes six seconds after the last one
the first wave comes four seconds after the door shuts
every enemy comes for you, wherever you stand in the room
seventy eight waves in all, if you go to the very end
== waves#why
it should be a real test
nobody becomes a boss for free
== foes
crashers, sentries, sentinels, and then the elites
bosses of eight families, and crashers before them
crashers first, legionaries at the very end
all of them come for you, wherever you stand
== safe
the enemies never come into this hall
safe, the waves stay in their rooms
in here nobody can hurt you, behind that door they can
it gets dangerous behind that door, not here
== safe#why
no enemy can leave its room
== f.crasher
crashers fly right at you, five waves of them
the crashers are the first room, keep moving there
== f.sentry
the sentry yard is room two, five waves
sentries get stronger with every wave there
== f.sentinel
the sentinel court is room three, five waves
every kind of sentinel takes its turn there
== f.elite
one elite in each wave, five waves, then the elite forge
the elite arena is room four, the first real bosses
== f.mystical
the mystical garden, ten waves of one to four
mysticals come after the elites, up to four at once
== f.nester
the nester hive, ten waves of one or two
nesters are room six, right after the mysticals
== f.rogue
the rogue alley, ten waves, the last one is the worst
rogues come after the nesters, and they hit hard
== f.terrestrial
the terrestrial field, ten waves of one or two
terrestrials are room eight, after the rogues
== f.celestial
the celestial temple, ten waves of one or two
celestials are room nine, not many get that far
== f.eternal
the eternal throne, five waves with one eternal each
eternals are room ten, bring everyone you have
== f.legionary
the legionary keep is the last room, three waves
a legionary brings its own elites with it
== last
the legionary keep, three waves with one legionary each
the last one is a legionary, and it brings its own elites
the legionaries wait at the very end
== last#why
the strongest ones guard the last forge
== end
nothing, that is the last room, and its forge is the best
after that only the legionary forge, and then home as a boss
== gifts
between the rooms the gods give you pentagons
first shiny pentagons, later legendary and rainbow ones
the last gift is a cube, a dodecahedron or an icosahedron
take it soon, the gods do not like to wait
the more friends you bring the more they give
when all of it is gone the next door opens
the biggest prize is to go home as a boss
== gifts#why
the gods like brave travelers
it makes you stronger for the next room
== xp
every gift is worth xp, the later ones the most
yes, you level up in here too
take every gift, shiny shapes are worth a lot
== gods
nobody has seen them, but their gifts are real
they watch you and give gifts between the rooms
do not let them wait, or they take their gifts back
== thor
the gods do not come to this hall
i never saw one of them, only their gifts
if you meet one in there say hello from me
== built
the gods built it, so they say
it was here before all of us
== forge
a forge turns you into a boss
you go in as a tank and come out as a boss
a safe place where you choose the boss you become
there you pick a boss and go home as one
win a region and its forge opens, go in or go on
== forge#why
it is the reward for a region
== forges
the first forge comes after four rooms
eight forges, one after each region
elite, mystical, nester, rogue and four more after them
after the elites every room has a forge behind it
== f.forge
there you become one of the {x}s
win the {x} room and that forge opens
the {x} forge makes you one of the {x}s
== f.eliteforge
the first forge, after four rooms, it makes you an elite
the easiest one to reach, it turns you into an elite
== f.legionaryforge
the last forge, the only one that offers legionaries
it opens every tier at once, legionaries too
== best
the later the forge the stronger the boss
the legionary forge is the last and the best one
the strongest forge you can reach alive
the elite forge is the easiest one to reach
== best#why
each region is harder than the one before
== boss
win a region, then go into its forge
four rooms, then the elite forge makes you an elite
clear rooms until a forge opens, then go in
go into a forge and choose the boss you want to be
== boss#why
a boss body is the prize of asgard
== tiers
higher tiers open as you level up
the higher your level the stronger the bosses in the forge
in the legionary forge every tier is open at once
== bossin
yes, bosses may come in here too
every traveler may come in, a boss too
== keep
you stay a boss until you die
you go home as a boss and stay one until you die
in istrong evolution you are still that boss
until somebody takes you down, so be careful
== keep#why
one life for each boss body
== power
the full strength of a real boss
full strength, and many are even faster than the real ones
strong enough to scare everybody at home
== hard
the first rooms are fine, the last ones are not
hard alone, much better with friends
it gets harder with every region
hard, but the prize is worth it
== hard#why
a boss body should not be for free
if it was easy everybody would be a boss
== alone
you can, but friends make it much easier
bring friends, or a tank of level 25 and more
alone it is hard, the waves never wait
with friends you also get more gifts
== alone#why
every wave comes for you alone then
the later waves are made of bosses
== allies
bots who came with you fight at your side
drive close to the bots in this hall and they join you
an ally who falls is gone for this visit
bring as many as you can, you can not hurt each other
every friend means more gifts from the gods
== allies#why
more guns, and more gifts
== allydie
an ally who falls does not come back in this visit
a friend from the chat comes back to you, but only at home
nobody takes the place of a fallen ally, watch over them
== wherefriends
friends come through the portal after you
allies wait in this hall, drive close to them
wait here a moment, some come in after you
== level.ok
you have level {l}, that is enough to start
with level {l} you can try it
level {l} is fine for the first rooms
level 25 is enough to start, and you have {l}
== level.low
better level 25 and more, you have {l}
with level {l} take some friends with you
a bit early with level {l}, so bring friends
level 25 would be better, or some friends
== tankfor
one that hits many at once, the waves are crowds
one that can shoot while it runs
the tank you know best
something with a lot of bullets, or with drones
== tankfor#why
every enemy in the room comes for you
== tips
keep moving, every enemy comes for you
the small ones first, then the big one
go in with full health
take every gift, it makes you stronger
stay close to your friends in there
stay out of the corners, they catch you there
heal between two waves, you have six seconds
when it gets too hard take the next forge you can get
before you open a door make sure everyone is with you
== tips#why
the enemies come from all sides
i have seen many who did it the other way
== die
you wake up in istrong evolution, and the visit is over
then you are back in the maze as a normal tank
the visit is lost, and the next one starts at room one
then you have to find the way to asgard again
== die#why
a boss body has its price
== again
yes, but every visit starts at room one again
as often as you like, when the portal is open
== home
the portal home is in this hall, at the top left
top left in this hall, there is the portal home
before the first door you can still go home
after that door only a forge leads home
no way back after that door, so be sure
== home#why
whoever goes in has to win or fall
== long
twenty waves to the first forge
as long as you want, the first forge is after four rooms
all eleven rooms take a long time
you can stop at any forge and go home as a boss
== notime
no, take all the time you need
there is no clock in here, only waves
only the gifts do not wait, the rest does
== heal
there are no healers in asgard, but you heal by yourself
wait here until you are full, nobody attacks you here
heal in this hall, no enemy comes in here
== fast
everybody drives faster in asgard, your allies too
you are 30 percent faster in here, the waves are not
== fast#why
a gift of asgard for its travelers
== whohere
you, me, and the bots who came through the portal
only travelers like you, the enemies wait behind the door
friends only, no enemy comes into this hall
== win
win a region and its forge turns you into a boss
after a room come the gifts, then the next door opens
win them all and you can go home as a legionary
== giftstime
take them soon, the gods take their gifts back after a while
the gifts do not wait forever, so be quick
== nofood
no food grows in asgard, only the gifts of the gods
there is no food to farm here, only gifts and enemies
== visitors
more than i can count
many went in, not all of them came out as a boss
`);

const R = (s: TemplateStringsArray, ...v: string[]): RegExp => new RegExp(String.raw(s, ...v));
const YOU = '(?:you|u|ya)', YOUR = '(?:your|ur)', ARE_YOU = `(?:are|r) ${YOU}`, I = '(?:i|we)';
const SO = '(?:(?:and|so|but|hey|yes|yeah|ok|okay|wow|lol|omg|well|oh|haha|sorry|also|now|today|yay|nice|then|cool|alright|thanks|thx) )*';
const PLS = '(?:(?:please|pls|can|could|will|would|you|u|just|now|go|champion) )*';
const PALS = '(?:friends?|ally|allies|team|teammates?|mates?|bots?)', PEOPLE = '(?:friends?|ally|allies|team|teammates?|mates?|bots?|others|players|people|everyone|everybody|squad)';
const PLACES = '(?:rooms?|region|part|fight)', FOES = '(?:room|rooms|waves?|boss|bosses|enem\\w+|them|sentr\\w+|sentinels?|elites?|mystic\\w*|nesters?|rogues?|terrestr\\w*|celest\\w*|eternals?|legion\\w*|arena|yard|court|garden|hive|alley|field|temple|throne|keep)';
const HARD = '(?:hard|hardest|easiest|difficult|worst|dangerous|toughest|tough|easy)';
const NOT_US = `(?!.*\\b(?:be|become|you|u|are|as) (?:my |a |our |the )?friends?\\b)`, NOT_YOU = `(?!.*\\b(?:${YOU}|${YOUR})\\b)`;

const FAMILY: readonly (readonly [RegExp, string])[] = [
  [/\bcrash\w*/, 'crasher'], [/\bsentr(?:y|ys|ies)\b/, 'sentry'], [/\bsentinels?\b/, 'sentinel'], [/\belites?\b/, 'elite'], [/\bmystic\w*/, 'mystical'], [/\bnesters?\b/, 'nester'], [/\brogues?\b/, 'rogue'],
  [/\bterrestr\w*/, 'terrestrial'], [/\bcelest\w*/, 'celestial'], [/\beternals?\b/, 'eternal'], [/\blegion\w*/, 'legionary'],
];

const OF_HIM: readonly (readonly [RegExp, string])[] = [
  [R`^${SO}(?:that|it|this) was(?: so| very| really| pretty| too| kinda| a bit)* (?:hard|tough|close|difficult|crazy|insane|rough|brutal|intense|easy)\b`, 'proud'],
  [R`^${SO}${I}(?: just| already| finally| also| even)* (?:beat|killed|won|became|made it|finished|cleared|got to (?:the|a|an|room|wave|level)|reached|did it|destroyed|defeated|passed|survived|completed|got through)\b`, 'proud'],
  [R`^${SO}${I}(?: just| always| keep| kept| never)* (?:died|dying|lost|losing|failed|failing|fell|got killed|was killed|were killed|make it|(?:dont|cant|didnt|couldnt) (?:make|beat|win|survive|clear) (?:it|this|them|that))\b`, 'fell'],
  [R`^${SO}(?:im|i am|its|it is|this is|this place is|that is|thats)(?: so| very| a bit| a little| too| kinda| really)* (?:scared|afraid|nervous|scary|worried|terrified|terrifying)\b`, 'scared'],
  [R`^${SO}(?:im|i am) (?:the |a )?(?:new |next |real )?champion\b`, 'champ'],
  [R`^${SO}(?:im|i am) (?:already |now |finally )*(?:a |an |the )?(?:(?!no |not |your |ur |my )\w+ )?boss(?: now| already| too)*$`, 'proud'],
  [R`^${SO}(?:im|i am|we are|were) stuck\b`, 'start'],
  [/\bskip (?:the |all |these |those )*(?:crash\w*|sentr\w+|sentinels?|elites?|mystic\w*|nesters?|rogues?|terrestr\w*|celest\w*|eternals?|legion\w*)\b/, 'skip'],
  [R`^${SO}(?:im|i am|we are|were) back\b|^${SO}${I}(?:ve| have| was| were| came| been)* (?:been |come |came )?here (?:before|already|yesterday|once|last)\b`, 'back'],
  [/\blet me (?:out|leave|go home)\b|\bi (?:want|wanna|need) (?:to )?(?:out|get out|go home|leave|go back|exit)\b/, 'home'],
  [R`^${SO}${PLS}(?:help|assist)(?: (?:me|us|please|pls|here|out|now))*$|\b(?:need|want|give me|some) (?:some |your |ur )?help$`, 'helps'],
];

const CHAMPION_ASKS: readonly (readonly [RegExp, string])[] = [
  ...OF_HIM,
  [/\bdread(?:s|n\w+)? forges?\b|\bforges? (?:of|for) (?:the )?dread|^(?!.*\bas (?:a |an |the )?dread).*\b(?:how|where|when|can|could|may|what level|which level)\b.*\b(?:become|be|turn into|get|make me|find)\b(?: \w+)? dread(?:s|n\w+)?\b/, 'dreadforge'],
  [/\b(?:what|whats|who|whos)(?: (?:is|are|was))? (?:a |an |the |these |those )*dread(?:s|n\w+)?$/, 'dreadwhat'],
  [/\bdread(?:s|n\w+)?\b.*\b(?:side|teams?|friends?|friendly|hurt|attack|shoot|against|enem\w+)\b|\b(?:side|teams?|friends?|enem\w+|attacks?|hurt|against)\b.*\bdread(?:s|n\w+)?\b/, 'dreadside'],
  [/\bdread(?:s|n\w+)?\b.*\b(?:come|enter|allowed|welcome|become|stay|upgrades?|boss|here|asgard|forge)\b|\b(?:as|stay|keep|remain|my|bring|come|enter|allowed|welcome)\b.*\bdread(?:s|n\w+)?\b/, 'dread'],
  [R`\bhow many\b.*\b(?:with (?:me|us)|came along|(?:on|at) (?:my|our) side)\b`, 'allies'],
  [R`\b(?:who|whos|anyone|anybody|someone|somebody)(?: else)?(?: is| are)?(?: else| still)? (?:in )?here\b|^(?!.*\b(?:you|u|ya|your|ur|need|bring|with|join|help|how many|come|shoot|hurt|kill|attack|won|beat|made|finished)\b).*\b(?:are there|is there|any|see|other) (?:any |other |more |real )*(?:players?|people|humans?|travell?ers?)\b`, 'whohere'],
  [R`\b(?:how|where) (?:did|do|can|could) (?:${YOU}|i|we) (?:get|find) (?:that|this|such a) (?:\w+ )?(?:tank|body|guns?)\b`, 'mine'],
  [R`\bwho (?:made|created|built|put|placed|sent|hired|chose|picked) ${YOU}\b|\bhow (?:were|was|did) ${YOU} (?:made|born|created|get this job)\b`, 'madeby'],
  [R`\b(?:be|become|get|look|grow|big|strong) (?:like|as) ${YOU}\b`, 'likeme'],
  [R`^(?:hi|hello|hey|yo|hail|greetings|sup) (?:there |my |mr |dear )*(?:big |old |good |great |mighty )*(?:guy|man|bro|dude|boss|friend|one|sir|fella|buddy|mate|warrior)$`, 'hi'],
  [R`^(?!.*\bhow\b).*\b(?:can|could|will|would) ${YOU} (?:\w+ )?(?:open|press|push|unlock)\b|^${SO}${PLS}(?:open|unlock) (?:the |this |that )(?:door|gate)\b`, 'youopen'],
  [R`\b(?:scared|afraid|fear|scares|worry|worried)\b.*\b${YOU}\b|\b${YOU}\b.*\b(?:scared|afraid|fear|scares|worry|worried)\b`, 'brave'],
  [R`\b(?:fav\w*|best) boss\b.*\b(?:${YOUR}|${YOU})\b|\b(?:${YOUR}|${YOU})\b.*\b(?:fav\w*|like best|like most|like more)\b.*\bboss`, 'favboss'],
  [R`\bdo ${YOU} (?:really )?(?:like|love|enjoy|hate) (?:asgard|it|this|here|${YOUR} job|guarding|being)\b`, 'likes'],
  [R`\b(?:give|have|get|take|borrow|steal|swap|trade|be|become|want)\b.*\b${YOUR} (?:tank|body|guns?|turrets?)\b|\bplay as ${YOU}\b`, 'mine'],
  [R`\b${YOUR} (?:guns?|turrets?|weapons?)\b.*\b(?:off|rest|resting|asleep|sleep|sleeping|work|working|quiet|still|broken|shoot|fire|dont|never)\b|\b(?:dont|never|not)\b.*\b${YOUR} (?:guns?|turrets?|weapons?)\b|^${SO}${PLS}shoot\b`, 'fight'],
  [R`\bwho(?:s| is)? ${ARE_YOU}\b|\bwho r u\b|\bwhos? this\b|\bwhat(?:s| is)? ${YOUR} (?:name|title)\b|\bintroduce\b|\b${ARE_YOU} (?:really |still )?(?:the |a |an |some )?(?:asgards? |real |friendly )?(?:champion|guard|guardian|boss|leader|king|god|npc|player)\b|\b(?:who(?:s| is)|is (?:that|this|he|it)) (?:the |a )?(?:asgards? )?(?:champion|guard)\b|^(?:asgards? )?champion$`, 'who'],
  [R`\b(?:become|became|be|get|being|make me|made ${YOU}|call ${YOU}|called|replace)\b.*\b(?:champion|guard)\b|\bwhy ${ARE_YOU} (?:the |a )?champion\b`, 'champ'],
  [R`\bwhat (?:do|are|r) ${YOU} (?:guard|guarding|protect|protecting|watch|watching|do|doing)\b|\bwhy ${ARE_YOU} (?:here|in this hall|in asgard|standing here)\b|\bwhat(?:s| is) ${YOUR} (?:job|duty|role|purpose|task|work|mission)\b|\bhow(?:s| is) (?:the )?guard(?:ing| duty)\b`, 'doing'],
  [R`\bwhy\b.*\b${YOU}\b.*\b(?:move|moving|drive|driving|stand|standing|still|stay|staying|walk|come|follow)\b|\b(?:do|can|will|could|did|would) ${YOU} (?:ever |even |also |not )?(?:move|drive|walk|leave|go anywhere|come (?:with|along|too)|follow|join)\b|\b${ARE_YOU} (?:stuck|glued|coming|frozen|joining)\b|^${SO}${PLS}(?:follow me|come|join (?:me|us)|move|go (?:away|there|with|in first|first)|drive|walk)\b`, 'stay'],
  [R`\b${YOU} (?:could|should|might|didnt|never) (?:have |ve |of |a |even )*(?:saved?|help(?:ed)?|protect(?:ed)?|heal(?:ed)?|defend(?:ed)?) (?!me\b|us\b)\w+$`, 'fight'],
  [R`\bwhy\b.*\b${YOU}\b.*\b(?:shoot|shooting|fight|fighting|attack|attacking|fire|firing|help|helping|guns)\b|\b(?:do|can|will|could|did|would) ${YOU} (?:ever |even |also |not )?(?:shoot|fight|fire|attack|kill|defend|protect|help (?:me|us) (?:fight|kill|in there|win))\b|^${SO}${PLS}(?:fight|attack|kill)\b`, 'fight'],
  [R`\bcan (?:${YOU}|i|we|anyone|anybody|somebody|someone|they|bosses) (?:ever )?(?:die|be killed|be hurt|kill ${YOU}|hurt ${YOU}|beat ${YOU}|destroy ${YOU})\b|\b${ARE_YOU} (?:immortal|invincible|unkillable|invulnerable)\b|\b(?:did|does) (?:i|it|that) hurt(?: ${YOU})?\b`, 'hurt'],
  [R`\bwhat (?:can|could) ${YOU} (?:do|tell|say|help|answer|explain)\b|\bwhat (?:do|can) ${YOU} know\b|\bwhat can i ask\b`, 'ask'],
  [R`\b(?:can|may|could) i (?:ask|talk|speak)\b|\b(?:i have|i got|got|ive got|one|just one) (?:a |some |one |more )*questions?$|\b(?:can|could) (?:we|${YOU}) (?:talk|chat|help me|help us|explain)$`, 'talk'],
  [/\bhow many\b.*\b(?:came|visit\w*|travell?ers?|made it|before me|did it|did this|did that|beat it|finished|won)\b|\bdid (?:anyone|anybody|somebody|someone|many)\b|\b(?:has|have) (?:anyone|anybody|somebody|someone|many)(?: \w+)? (?:won|beat\w*|finished|made it|done|did|cleared|survived|completed|become|became)\b|\bwho (?:ever |else |all )?(?:won|beat it|beat this|beat asgard|finished|made it|came|was here)\b/, 'visitors'],
  [R`^${SO}(?:should|shall|must|do) ${I} (?:really |now |just )?(?:go in|go inside|enter|open (?:it|that|the door)|press (?:it|that|the button)|do it|go through)\b`, 'goin'],
  [R`^${SO}(?:(?:im|i am|we are|were) (?:ready|going(?: in| now)?|off|born ready)$|(?:lets go|lets do (?:it|this)|here ${I} (?:go|come)|time to go|let me in|i(?:ll| will)? (?:go|try)(?: in| now| it)?)$)|\bwish (?:me|us) luck\b|\bpray for me\b`, 'ready'],
  [R`\b(?:brb|afk|wait (?:for (?:me|my|us)|a (?:sec|minute|moment|bit))|one (?:sec|moment|minute)|need a (?:break|minute|moment)|not ready|not yet)\b|\b(?:can|may|could|should) ${I}\b(?!.*\bor\b).*\b(?:rest|wait|stay|hide|camp|chill|sit|sleep|relax|take a break)\b`, 'wait'],
  [/\b(?:hurry|quickly|rush)\b/, 'hurry'],
  [R`\btime limit\b|\bhow much time (?:do|have) ${I}\b|\b(?:run|running) out of time\b|\bis there a (?:clock|timer|countdown)\b`, 'notime'],
  [R`\bwhat\b.*\b(?:if|when|once|after) ${I} (?:win|beat|finish|clear|complete|survive|make it)\b`, 'win'],
  [R`^${SO}why (?:should|would|do) ${I} (?:even |ever )?(?:do|go|enter|try|bother|play|have to|need to)\b`, 'what#why'],
  [R`^${SO}(?:im|i am|we are|were) (?:only |just |still )*(?:level|lvl|lv) \d+\b`, 'level'],
  [R`^(?!.*\b(?:die|dies|died|dead|death|killed|boss|bosses)\b).*(?:\b(?:keep|lose|loose|save)\b.*\bmy (?:\w+ )?(?:tank|class|level|lvl|score|points?|stats?|skills?|xp|exp|upgrades?)\b|\bmy (?:tank|class|level|lvl|score|points?|stats?|skills?|xp|exp|upgrades?)\b.*\b(?:stay|stays|gone|reset|resets|safe|lost)\b)`, 'mytank'],
  [R`^${SO}${I} (?:just |only |really )*(?:want to|wanna|will|need to|have to|must) (?:farm|grind|level)\b`, 'xp'],
  [/\bskip (?:\w+ ){0,2}(?:rooms?|waves?|doors?|fights?|boss(?:es)?|regions?|parts?|enem\w+)\b|\bshort ?cuts?\b|\bhave to (?:do|clear|beat|finish|win|fight) (?:all|every|each)\b/, 'skip'],
  [R`\b(?:do|does|will|can|could) (?:${I}|my (?:tank|hp|health)) (?:\w+ )?(?:heal|regen\w*|recover)\b`, 'heal'],
  [/\b(?:outside|behind|beyond|past|over) the walls?\b/, 'walls'],
  [R`\b(?:enem\w+|they|boss(?:es)?|waves?|monsters?)\b.*\b(?:hurt|kill|attack|hit|shoot|target)\b.*\b${PALS}\b`, 'allydie'],
  [R`\b(?:can|could|do|does|will|should|may|if) (?:${I}|my (?:shots?|bullets?|drones?|traps?|guns?|${PALS})|${PALS}) (?:\w+ )?(?:shoot|hurt|hit|kill|damage|attack)\b.*\b(?:${PALS}|me|us|each other)\b|\bfriendly fire\b`, 'friendly'],
  [/\b(?:press|pressed|push|pushed|touch) (?:it|this|that)\b/, 'door'],
  [R`\b${PALS}\b.*\b(?:die|dies|died|dead|respawn|respawns|revive|come back|comes back|fall|falls)\b|\b(?:lose|lost|revive)\b.*\b${PALS}\b`, 'allydie'],
  [R`\bwhere\b.*\b${PEOPLE}\b|\b(?:seen|see|saw) (?:my |the |our |any )?${PEOPLE}\b`, 'wherefriends'],
  [/\b(?:thor|odin|loki|freya|freyja|heimdall|baldur|zeus)\b/, 'thor'],
  [/\b(?:am i|are we|is this|is it) (?:\w+ )?(?:dead|heaven|hell|valhalla|a dream|dreaming|the afterlife)\b|\bvalhalla\b/, 'alive'],
  [R`\bhow did ${I} (?:get|come|end up)\b|\bwho (?:sent|brought|put) (?:me|us)\b|\bwhy am i here\b|\bhow (?:do|can) ${I} (?:get|come) (?:here|to asgard)\b|\b(?:how|where) (?:do|can) ${I} find (?:asgard|this)\b`, 'came'],
  [/\b(?:can|may|are|do|could)\b.*\bboss(?:es)?\b.*\b(?:come|enter|go|get|allowed) (?:in|here|inside|into|asgard)\b|\b(?:enter|come (?:in|here|back)|go in|get in)\b.*\bas a boss\b/, 'bossin'],
  [/\bask(?:s|ed|ing) (?:me )?(?:if|whether)\b|\bnothing happen\w*|\bcant (?:i |we )?(?:go|get|come|enter)\b.*\b(?:in|inside|through|further)\b|\bcant (?:i |we )?enter\b/, 'door'],
  [R`\b(?:tips?|advice|help|how (?:do|can|to|should|would) (?:i |we )?(?:beat|kill|fight|survive|win|handle|defeat|stop|destroy|dodge))\b.*\b${FOES}\b`, 'tips'],
  [R`\b${HARD}\b.*\b${PLACES}\b|\b${PLACES}\b.*\b${HARD}\b|\b(?:whats?|which|who|whos) (?:is )?(?:the )?(?:hardest|worst|toughest|most dangerous)\b`, 'hardest'],
  [/\b(?:whats?|who|whos|which|anything|something)\b.*\b(?:behind|after|past|beyond|other side|on the other|in the first|first room|in there|in (?:the )?next room|inside)\b|\bwhats? (?:is )?(?:waiting|comes? (?:first|next)|coming|next)\b|\b(?:whats?|who|whos|which|tell me about) (?:is |are |in )*(?:the )?first (?:room|wave|ones?|enemy|enemies|fight)\b/, 'first'],
  [/\bforges?\b.*\b(?:where|how many|when|far|reach|find|names?|list|all)\b|\b(?:where|how many|when|how far|names?|list|all)\b.*\bforges?\b/, 'forges'],
  [/\bforges?\b.*\b(?:best|strongest|easiest|easy|weakest|good|better|should|recommend|hardest|stronger|which)\b|\b(?:best|strongest|easiest|weakest|good|better|which|recommend|hardest|stronger)\b.*\bforges?\b/, 'best'],
  [/\bforg(?:e|es|ed|ing)\b/, 'forge'],
  [/\bis (?:it|this|asgard|that) .*\b(?:teams?|solo|co op|coop|for (?:himself|themselves|yourself))\b|\bfor (?:himself|themselves) (?:in )?here\b|\bare there teams\b/, 'allies'],
  [/^(?!.*\b(?:shoot|shoots|shooting|fire|message|messages|chat|type|typing|say|spin|auto|override|upgrade|menu|settings?|stats?|move|moving)\b).*\b(?:buttons?|keys?|switch|lever)\b|\b(?:doors?|gates?)\b|\bhow (?:do|can|to|does|would|could)\b.*\b(?:open|enter|get in|go in|get inside|go inside|get through|go through)\b|\bcan i (?:go|get) (?:in|inside|through)\b|\bopen it\b/, 'door'],
  [/\b(?:gifts?|pentagons?|cubes?|loot|rewards?|blessings?)\b.*\b(?:disappear|vanish|expire|despawn|run out|go away|stay forever|wait for)\w*\b/, 'giftstime'],
  [/\b(?:shapes?|food|squares?|triangles?|hexagons?)\b.*\b(?:here|asgard|spawn|spawns|grow)\b|\b(?:any|is there|are there|where)(?: \w+)? (?:shapes?|food|squares|triangles)\b/, 'nofood'],
  [/\b(?:last|final|end) boss\b|\bboss (?:at|in) the end\b|\b(?:last|final) (?:room|one|wave|enemy|fight|region)\b|\bhow does (?:it|this|asgard) end\b|\b(?:what|whats|who|whos|is) (?:(?:is|happens|comes|waits) )?(?:at|in) the (?:very )?end\b/, 'last'],
  [R`\b(?:boss|bosses)\b.*\b(?:keep|stay|lose|how long|forever|still|permanent|until|after|home)\b|\b(?:keep|stay|lose|how long|forever|still|permanent|until)\b.*\b(?:boss|bosses)\b|\bwhat do ${I} keep\b`, 'keep'],
  [/\btiers?\b|\b(?:unlock\w*|stronger|better|more|other|higher|change)\b.*\bboss(?:es)?\b/, 'tiers'],
  [/\b(?:which|best|strongest|easiest|should|pick|choose|recommend|good)\b.*\bboss(?:es)?\b|\bboss(?:es)?\b.*\b(?:best|strongest|easiest|pick|choose|recommend)\b/, 'best'],
  [/\b(?:strong|power|powerful|fast|faster|speed|health|hp|weak|weaker)\b.*\bboss(?:es)?\b|\bboss(?:es)?\b.*\b(?:strong|power|powerful|fast|faster|speed|health|hp|weak|weaker|stronger)\b/, 'power'],
  [/\b(?:how many|what|which|where|are there|kinds?|types?)\b.*\bbosses\b/, 'foes'],
  [/\b(?:become|be|becoming|turn into|turn|get|getting|make me|as|how)\b.*\bboss(?:es)?\b/, 'boss'],
  [/\b(?:xp|exp|points?|score|level up|levels up|leveling|farm|grind)\b.*\b(?:here|asgard|there|in|hall)\b|\b(?:get|give|gives|how much|any|earn)\b.*\b(?:xp|exp)\b/, 'xp'],
  [R`\bbless\w*|\b(?:loot|rewards?|prizes?|gifts?|presents?|treasures?|pentagons?|shiny|shinies|legendary|legendaries|rainbows?|drops?|airlocks?|cubes?|dodecahedrons?|icosahedrons?)\b|\bwhat (?:do|will|can|would|could|did) (?:${I}|${YOU}) (?:get|win|earn|gain|find|collect)\b|\bin it for (?:me|us)\b|\b(?:is|are) (?:it|this|asgard) worth\b|\bworth it\b`, 'gifts'],
  [/\b(?:who|when|how)\b.*\b(?:built|build|made|created?|owns?|rules?)\b.*\b(?:asgard|this (?:place|hall|castle|realm|world)|here|all this)\b/, 'built'],
  [/\bgods?\b/, 'gods'],
  [/\bwaves?\b/, 'waves'],
  [/\b(?:rooms?|regions?|halls|levels are there|stages?|floors|(?:next|last|first|which|each|every|per) floor)\b|\bhow (?:big|large|deep) is\b/, 'rooms'],
  [/\b(?:can|could|will|do|does|are)\b.*\b(?:they|enem(?:y|ies)|monsters?|anyone|anybody|waves?|bosses|it)\b.*\b(?:come (?:in|out|here|to (?:this|the) hall|into)|get (?:in|out|here|to me)|reach|enter|leave|attack me|hurt me|follow me)\b/, 'safe'],
  [R`\b(?:enem(?:y|ies)|monsters?|foes?|mobs?|opponents?)\b|\bwho (?:attacks|comes|do ${I} fight|will ${I} fight|are we fighting)\b|\bwhat (?:do|will) ${I} fight\b|\b(?:do|are|can|will) they (?:shoot|fast|strong|hard|big|hit|attack|fight|heal|dangerous)\b|\bhow (?:fast|strong|big|many|hard|much health)\b.*\bthey\b`, 'foes'],
  [R`^${NOT_US}.*(?:\b${PEOPLE}\b.*\b(?:need|bring|come|comes|coming|came|join|joins|joining|follow|follows|with (?:me|us)|how many|invite|too|required|needed|help me)\b|\bwhat (?:are|is) (?:an? )?(?:ally|allies)\b|\b(?:need|bring|invite|without|how many|get|find|wait for|take|with)\b.*\b${PEOPLE}\b)`, 'allies'],
  [R`^(?!.*\b(?:leave|let) (?:me|us)\b)(?!.*\b${ARE_YOU} (?:all )?alone\b)(?!.*\b(?:shoot|fire|button|key)\b).*\b(?:alone|solo|by myself|on my own|by ourselves|just me|only me)\b`, 'alone'],
  [R`^(?!.*\b(?:${ARE_YOU}|${YOUR})\b).*(?:\b(?:what|which|min|minimum|how high|how much) (?:\w+ )?(?:level|lvl)\b|\b(?:level|lvl) (?:do|should|must|is needed|needed|required|to enter)\b|\b(?:am i|are we|im i) (?:\w+ )?(?:strong|ready|good|big|high|skilled|prepared|too weak|too low|weak|low)\b|\bstrong enough\b|\b(?:is|are) (?:my|this|our) (?:\w+ )?(?:good|strong|high|ok|okay|enough|big|fine|ready)\b|\bwill i (?:make it|survive|win)\b|\bcan i (?:make it|survive|win|do it|do this|beat (?:it|them|this)|handle)\b|\bdo i have a chance\b)`, 'level'],
  [R`^${NOT_YOU}(?!.*\b(?:boss|bosses|enem\w+|waves?|it|this|that|bots?|friends?|allies|game|music|place|hall|everything|food|xp)\b).*\b(?:is|are) (?:\w+ ){1,3}(?:good|useful|bad|ok|okay|great) (?:in )?(?:here|asgard|there)\b`, 'tankfor'],
  [R`^${NOT_YOU}(?!.*\b(?:yours|tank is (?:this|that|he|she|it))\b).*\b(?:what|whats|which|best|good|recommended)\b.*\b(?:tanks?|class|build|weapon|upgrade)\b`, 'tankfor'],
  [/\b(?:tips?|advice|advise|hints?|tricks?|strategy|strategies|tactics?|prepare|survive|warn\w*)\b|\bwatch out for\b|\bshould i (?:know|do in there)\b|\bneed to know\b|\bhow (?:do|can|to|should|would|could) (?:i |we )?(?:win|beat|make it|do it|do this|clear|get far|finish|pass|complete)\b|\bhow (?:do )?you (?:win|beat|clear)\b/, 'tips'],
  [R`^(?!.*\b(?:did|can|could|do) ${YOU}\b)(?!.*\b(?:meaning|want to|wanna) \w+).*(?:\b(?:what|if|when|do|can|will|would|how|is|does|happens?)\b.*\b(?:die|dies|dying|dead|death|killed|lose|losing|lost|respawn|revive)\b|\bhow many li(?:ves|fe)\b)`, 'die'],
  [R`\b(?:can|could|may|do|will) ${I}\b.*\b(?:come|enter|visit|return|try|play|do it|do this)\b.*\b(?:back|again|later|twice|second time|another time|more than once)\b`, 'again'],
  [R`^(?!.*\bleave (?:me|us|him|her|it|them)\b)(?!.*\b${YOU} (?:should |can |must |may |ever )?(?:leave|go|get out)\b).*\b(?:leave|leaving|exit|escape|way out|get out|go out|go back|go home|get back|get home|turn back|turn around|way home|way back|portal|return home|return)\b`, 'home'],
  [R`^${NOT_YOU}.*(?:\bhow long\b|\btakes? (?:so |too |very )?long\b|\bis (?:it|this|asgard) (?:very |so |too |really )?long\b|\bhow far (?!(?:down|up|behind|ahead)\b)|\bhow far$|\bwhen (?:is it|does it) (?:over|end)\b)`, 'long'],
  [R`\bheal(?:er|ers|ing|s)?\b.*\b(?:here|asgard|there|hall|any|inside)\b|\b(?:any|are there|is there|here|asgard|can ${YOU}|where)\b.*\bheal(?:er|ers|ing|s|th)?\b`, 'heal'],
  [/\b(?:safe|danger|dangerous|attacked|protected)\b.*\b(?:here|hall|this place|in here)\b|\b(?:here|hall|this place)\b.*\b(?:safe|danger|dangerous|protected)\b|\bis (?:it|this) safe\b|\bam i safe\b|\bsafe (?:zone|place|spot)\b/, 'safe'],
  [R`^(?!.*\bgame\b).*\b(?:is|are|how|very|too|really|so|will|that|this|asgard|sounds?|looks?)\b.*\b(?:hard|difficult|easy|tough|impossible|dangerous|scary|risky)\b`, 'hard'],
  [R`^${NOT_YOU}.*\b(?:why|how come|so|much|everything|everyone)\b.*\b(?:fast|faster|quick|quicker|speed)\b`, 'fast'],
  [R`\bwhere (?:am i|are we|is this|r we)\b(?!.*\b(?:go|going|supposed|start|begin|drive|driving)\b)`, 'where'],
  [R`^${SO}(?:(?:bro|man|dude|guys|damn) )*(?:(?:this|the|your) (?:\w+ )?(?:place|hall|room|realm|castle|map)(?: \w+){0,2}|asgard) (?:is|looks?|feels?) (?:so |very |really |pretty |kinda |just )*(?:sick|cool|nice|beautiful|amazing|awesome|epic|great|crazy|insane|dope|lit|good|huge|gorgeous|fire)\b|\bwhat an? (?:\w+ )?(?:place|hall|realm|castle)\b`, 'likes'],
  [R`^${SO}(?:this|it|here) is (?:so |very |really |pretty |kinda |just )*(?:sick|cool|nice|beautiful|amazing|awesome|epic|great|insane|dope|lit|huge|fun)$`, 'likes'],
  [R`^${NOT_YOU}.*\b(?:why|how come)\b.*\b(?:dark|cold|quiet|empty|big|small|blue|grey|gray|white|black|bright|silent|old|strange|weird|round)\b`, 'whys'],
  [R`\bwhat (?:do|should|can|must|shall|am|are) ${I}(?: supposed to| to)? do\b|\b(?:what|where) (?:now|next|first|to)$|\bwhat now\b|\bwhere (?:do|should|must|can|shall|am) ${I}(?: supposed to| to)? (?:go|start|begin|drive)\b|\bhow (?:do|can|should|to) (?:i |we )?(?:start|begin|play)\b|\bwhich way\b|\b(?:im|i am) (?:lost|new|confused)\b|\bfirst time\b|\bdont know (?:what|where|how)\b|\bwhat(?:s| is)? (?:my|the|our) (?:goal|mission|quest|task|plan|objective|point|aim|idea|rules?)\b|\bwhere is (?:it|the way|the start|the entrance)\b`, 'start'],
  [R`\bwhat(?:s| is| are| does| do)? (?:\w+ )?(?:this|that|asgard|here|it)\b(?: (?:place|hall|map|mode|realm|room|castle|about|all about|mean|do|thing|for))*$|\bwhats? asgard\b|\bwhere (?:am i|are we|is this|r we)\b|\bhow (?:does|do|is) (?:this|it|asgard|that|things|everything)(?: \w+)? (?:work|works|go|played|goes)\b|\b(?:explain|tell me|teach me|know|info|information|story|help me understand|more)\b.*\b(?:asgard|this place|this hall|this realm|about it|about this|about here|everything|how it works)\b|^(?:asgard|explain|how it works|info)$`, 'what'],
];

const CHAMPION_SCENES: readonly (readonly [RegExp, string])[] = [
  [/^how\.asgardGo$/, 'again'], [/^how\.asgardAlone$/, 'alone'], [/^how\.asgardGet$/, 'gifts'], [/^how\.asgardFriends$/, 'allies'], [/^how\.asgardLevel$/, 'level'], [/^how\.asgard(?:In|Rooms)$/, 'rooms'], [/^how\.asgardDie$/, 'die'],
  [/^how\.asgardBack$/, 'home'], [/^how\.asgardBoss$/, 'best'], [/^how\.asgardPower$/, 'power'], [/^how\.asgardStay$/, 'keep'], [/^how\.asgardLong$/, 'long'], [/^how\.asgard/, 'what'],
  [/^how\.(?:forge|dreadForge)/, 'forge'], [/^how\.beboss$/, 'boss'], [/^how\.boss$/, 'tips'], [/^how\.(?:play|modex)$/, 'what'], [/^how\.starter$/, 'tankfor'], [/^how\.hard$/, 'hard'], [/^how\.friends/, 'allies'], [/^how\.die/, 'die'], [/^how\.survive/, 'tips'], [/^how\.whereclick/, 'door'],
  [/^how\.boss(?:come|what)/, 'foes'], [/^how\.healothers/, 'heal'], [/^how\.portal/, 'home'],
  [/^tm\.rooms/, 'rooms'], [/^tm\.wave/, 'waves'], [/^tm\.ready/, 'level'], [/^tm\.(?:together|regroup|whereteam|howmany|help|cover|against)/, 'allies'], [/^tm\./, 'only'],
  [/^bot\.prize/, 'gifts'], [/^bot\.cando/, 'ask'], [/^bot\.gimme/, 'give'], [/^bot\./, '-'],
  [/^now\.(?:mode|map$)/, 'what'], [/^now\.(?:yourtank|yourlevel|yourstats|yourhp|yournext|tankHad|tankGood|tankBad|tankNever|tankFast|whytank|sametank|build|stats|nextW|hpM|hpF)/, 'tank'], [/^now\.(?:your|howyou|kills(?:C|R|F|Z|S|N)|record|levelSee|scoreSee)/, 'me'],
  [/^now\.(?:whydrive|driveStand|doing|coming(?:Do|See)$)/, 'doing'], [/^now\.alive/, 'age'], [/^now\.wherego/, 'start'], [/^now\.(?:whereportal|wherebase|middle|outside|change$)/, 'home'], [/^now\.(?:safe|wheresafe|coming)/, 'safe'],
  [/^now\.healers/, 'heal'], [/^now\.(?:wherefood|rare|colorshape|foodNone)/, 'gifts'], [/^now\.boss(?:hard|hp)/, 'hard'], [/^now\.(?:boss|whereboss)/, 'foes'], [/^now\.nicespot/, 'praise'], [/^now\.dark/, 'whys'], [/^now\.(?:whatthat|walls)/, 'what'], [/^now\.ends/, 'notime'], [/^now\./, '-'],
  [/^war\.(?:nicetank|nicename|niceshot|nicedodge|youlucky|youfast|youbrave|goodfight|heisnice|yougood)/, 'praise'], [/^war\.(?:youstrongq|yourguns|youbig)/, 'tank'], [/^war\.(?:camper|chasing)/, 'stay'], [/^war\.(?:dontstop|healme|letfight)/, 'fight'],
  [/^war\.(?:youhitme|didihit|imissed|cantgetme|noreach|youmissed|unfair|nerf|op)|^us\.cankill/, 'hurt'], [/^war\.plan/, 'start'], [/^war\.(?:tactic|shouldrun)/, 'tips'], [/^war\.loot/, 'gifts'], [/^war\.(?:weaktank|yousmall|youslow|worsethan|yourmom|ghosttank|hecheats|cry)/, 'mad'], [/^war\./, 'only'],
  [/^us\.(?:tip|teach|idea)/, 'tips'], [/^us\.(?:meet|knoweach|longtime)/, 'meet'], [/^us\.(?:goodjob|sweet|likeyou|takecare|goodspot|likes|missed|goodhim|cocky)/, 'praise'], [/^us\.(?:swap|changetank)/, 'mine'], [/^us\.(?:offer$|healoffer|saved)/, 'praise'], [/^us\.hepromises/, 'quiet'], [/^us\.yourfault/, 'fell'], [/^us\.(?:gift|share|canihave|offerdrink|pay|drink|buy)/, 'give'],
  [/^us\.(?:hateyou|rude|getalife|liar|notme|thief|warns)/, 'mad'], [/^us\.(?:staring|whatwant)/, 'doing'], [/^us\.whoboss/, 'who'], [/^us\.whileafk/, 'safe'], [/^us\.canistay/, 'wait'], [/^us\.(?:whynohelp|killme|revenge|bet|whichboss|saveone|savebullets|nextguard|dangerq|whyattack)/, 'fight'], [/^us\.didhurt/, 'hurt'], [/^us\.whofriend/, 'wherefriends'],
  [/^us\.(?:order|letsgo|whynotcome|follow|withhim|toofar|distance|splitup|bringme|pickme|mayjoin|youfirst|playgame|party|duo|race|waitgrow|goheal|gofarm|whyleave|whyrun|whynoteam|myturn|signal|iamhere|wherewere|waited|stay|goahead|again)/, 'stay'],
  [/^us\.(?:friend|enemyq|teamq|trust|promise|loyal|myfriend|forever|remember|likeme|jealous|secret|teamname|howmany|otherpals|likehim|stillmad|wasfoe)/, 'pal'], [/^us\.(?:askme|funtalk|tellme|telling|tellhim)/, 'talk'], [/^us\./, 'only'],
  [/^me\.namewhy/, 'who#why'], [/^me\.(?:name|nick)/, 'who'], [/^me\.(?:age|since|everfirst|firsttank|firstthing|first|asgard)/, 'age'], [/^me\.(?:home(?!work)|city|from|athome|lang|englishfrom|bdayCome)/, 'from'], [/^me\.(?:sleep|eaten|sick|late|cook)/, 'needs'], [/^me\.(?:bored|lonely|often|boring|happy|today|later)/, 'bored'],
  [/^me\.(?:afraid|lastdeath|worry)/, 'brave'], [/^me\.(?:looks|nice|tall)/, 'tank'], [/^me\.(?:believelove|heardof)/, '-'], [/^me\./, 'me'],
  [/^hi\.brb|^he\.(?:afk|busy|waiting)/, 'wait'], [/^hi\.(?:wishme|gl)/, 'ready'], [/^hi\.meet/, 'meet'], [/^hi\.(?:whatsup|going|doing)/, 'doing'], [/^hi\.(?:talk|question)/, 'talk'], [/^hi\.thanks/, 'welcome'], [/^hi\.(?:sorry|forgive)/, 'sorry'], [/^hi\.nvm|^re\.shush/, 'quiet'],
  [/^hi\.(?:all|anyone|morning$|evening$|heyyou)/, 'hi'], [/^hi\.back/, 'back'], [/^hi\.(?:bye|night|gowhy)/, 'bye'], [/^hi\.howYou/, 'how'],
  [/^re\.(?:really|true|lie|honest|proveit)/, 'sure'], [/^re\.iknow/, 'known'], [/^re\.mash/, 'huh'], [/^fav\.boss/, 'favboss'], [/^fav\.mode/, 'likes'], [/^fav\.power/, 'tank'],
  [/^he\.(?:won|kills|record)/, 'proud'], [/^he\.(?:died|killedby)/, 'fell'], [/^he\.lost/, 'start'], [/^he\.whereami/, 'where'], [/^he\.(?:scared|nervous)/, 'scared'], [/^he\.new/, 'start'], [/^he\.veteran/, 'back'], [/^he\.strongq/, 'level'],
  [/^(?:wait|afk|hang|own|ans|doing|peace)\./, 'only'],
];

const CHAMPION_WISHES: Readonly<Record<string, string>> = {
  hello: 'hi', bye: 'bye', howareyou: 'how', doing: 'doing', thanks: 'welcome', praise: 'praise', sorry: 'sorry', name: 'hiagain', again: '-again',
  peace: 'pal', team: 'pal', keepup: 'stay', come: 'stay', wait: 'stay', move: 'stay', leave: 'stay', stop: 'quiet', help: 'helps', attack: 'fight', provoke: 'mad',
};

const CHAMPION_MORE: Readonly<Record<string, string>> = {
  first: 'f.sentry', 'f.crasher': 'f.sentry', 'f.sentry': 'f.sentinel', 'f.sentinel': 'f.elite', 'f.elite': 'f.mystical', 'f.mystical': 'f.nester', 'f.nester': 'f.rogue', 'f.rogue': 'f.terrestrial',
  'f.terrestrial': 'f.celestial', 'f.celestial': 'f.eternal', 'f.eternal': 'f.legionary', 'f.legionary': 'end', last: 'end', end: 'keep',
  start: 'door', forge: 'forges', 'f.forge': 'boss', 'f.eliteforge': 'keep', 'f.legionaryforge': 'keep', keep: 'power', power: 'keep', tiers: 'best', hard: 'tips', alone: 'allies', allydie: 'allies', wherefriends: 'allies',
  'level.ok': 'tips', 'level.low': 'allies', tankfor: 'tips', bossin: 'rooms', came: 'again', built: 'gods', gods: 'gifts', thor: 'gods', visitors: 'what', safe: 'first', alive: 'what', whys: 'gods',
  who: 'me', stay: 'me', age: 'me', from: 'me', needs: 'me', bored: 'me', brave: 'me', hurt: 'me', doing: 'me', how: 'me', meet: 'me', likes: 'what', favboss: 'best', mine: 'forge', give: 'gifts', pal: 'allies', talk: 'what',
  dread: 'forge', dreadside: 'allies', dreadforge: 'dread', dreadwhat: 'dreadforge',
  whohere: 'allies', win: 'keep', giftstime: 'gifts', nofood: 'gifts',
  youopen: 'door', skip: 'rooms', walls: 'what', where: 'what',
  likeme: 'boss', madeby: 'gods', mytank: 'keep', friendly: 'allies', goin: 'tips',
  fight: 'tips', known: 'tips', ready: 'tips', wait: 'tips', hurry: 'tips', fell: 'tips', scared: 'tips', back: 'what', hi: 'what',
  hiagain: 'ask', bye: 'ask', helps: 'ask', praise: 'ask', welcome: 'ask', sorry: 'ask', mad: 'ask', quiet: 'ask', only: 'ask', huh: 'ask', proud: 'ask', sure: 'ask', greet: 'ask',
};

export const POSTS: Readonly<Record<string, Post>> = {
  asgardGuard: {
    says: CHAMPION, first: OF_HIM.length, asks: CHAMPION_ASKS, scenes: CHAMPION_SCENES, wishes: CHAMPION_WISHES, more: CHAMPION_MORE, families: FAMILY,
    open: /^(?:how\.(?:asgard|forge|dreadForge|beboss|play$|modex|whereclick)|tm\.(?:rooms|wave|ready|flag)|us\.letsgo|war\.(?:loot|yourguns|youstrongq)|now\.(?:mode$|map$|wherego|whatthat|whereportal|ends|whydrive)|me\.asgard|fun\.(?:future|knock|advice))/,
    own: /\b(?:asgards?|forges?|gods|nothing happen(?:s|ed)?|(?:im|i am|we are|were) stuck|(?:if|when|once|after) (?:i|we) (?:win|beat|finish|clear|complete|survive|make it)|(?:am i|im i) (?:\w+ )?(?:strong|ready|good|skilled|prepared|weak|low)|strong enough|(?:im|i am|we are) (?:only |just |still )*(?:level|lvl|lv) \d+|level(?:ing)? up (?:in )?(?:here|there)|(?:at|in) the (?:very )?end|shiny (?:ones?|pentagons?)|(?:how|where) (?:did|do|can|could) (?:you|u|i|we) (?:get|find) (?:that|this|such a) (?:\w+ )?(?:tank|body|guns?)|(?:shapes?|food) (?:spawn|spawns|grow|in here|here)|(?:other|more|real) (?:players?|people|humans?|travell?ers?)|(?:who|whos|anyone|anybody)(?: else)?(?: is| are)?(?: else| still)? (?:in )?here|(?:came|come|are|is) with (?:me|us)|(?:im|i am) (?:already |now )*a boss|dread(?:s|n\w+)? (?:get|go|be) (?:in|here)|why (?:should|would) (?:i|we)|bless\w*|champion|crashers?|sentr(?:y|ies)|sentinels?|elites?|mysticals?|nesters?|rogues?|terrestrials?|celestials?|eternals?|legionar\w+|valhalla|thor|odin|loki|waves|(?:first|next|last|a|this|every|each) wave|the (?:door|first room|last room|button (?:do|does|for|here|beside|by|next|at))|(?:press|push|hit|shoot|touch|this|that) (?:the )?button|(?:press|push|touch) (?:it|that|this)|should (?:i|we) (?:really |now |just )?(?:go in|go inside|enter|press|open|go through)|(?:keep|lose) my (?:tank|class|level|lvl|score|points?|stats?|skills?|xp|upgrades?)|(?:shoot|hurt|hit|kill|damage|attack) (?:my |our |a )?(?:friends?|ally|allies|team|teammates?|mates?|bots?|each other)|friendly fire|dread(?:s|n\w+)? (?:forges?|come|enter|be allowed|allowed|welcome|become|stay|on (?:my|our)|attack|hurt|fight|in (?:here|asgard|this|the))|(?:as|stay|keep|remain|become|be|get|my|what is|whats) (?:a |an |the |my )?dread(?:s|n\w+)?|(?:farm|grind) (?:in )?(?:here|asgard|there)|(?:that|it|this) was (?:so |very |really |pretty |too |kinda )*(?:hard|tough|close|difficult|crazy|insane|rough|brutal|intense|easy)|(?:hi|hello|hey|yo|hail|greetings) (?:there |my |mr |dear )*(?:big|old|good|great|mighty) (?:guy|man|boss|one|friend|fella)|(?:can|could|will|would) (?:you|u) (?:\w+ )?(?:open|unlock)|skip (?:\w+ ){0,2}(?:rooms?|doors?)|(?:outside|behind|beyond|past|over) the walls?|if (?:i|we) (?:leave|go home|quit|exit)|(?:has|have|did) (?:anyone|anybody|somebody|someone|many)|how many (?:people|players|tanks|bots) (?:did|won|beat|finished|made)|(?:how much|do i get|get any|any) (?:xp|exp)(?: do i get| in here| here| in there)?$|who (?:made|created|built|put|placed|sent|hired|chose|picked) (?:you|u)|(?:be|become|look|big|strong) (?:like|as) (?:you|u)|(?:are|r) (?:you|u) (?:a|the) (?:boss|guard|king|god|leader|npc|player))\b/,
    place: /\b(?:asgard|doors?|buttons?|forges?|gods?|bless\w*|rooms?|waves?|loot|rewards?|gifts?|champion|the guard|crash\w*|sentr\w+|sentinels?|elites?|mystic\w*|nesters?|rogues?|terrestr\w*|celest\w*|eternals?|legion\w*)\b/,
  },
};

const WHO = '(?:asgards? )?(?:champion|champ|guardian|guard|guardsman|gaurd|champoin|champian)';
const FRONT = R`^((?:(?:hey|hi|hello|yo|ok|okay|so|and|well|thanks|thank you|thx|bye|goodbye|sorry|dear|mr|sir|please|pls|excuse me) )*)(?:the )?${WHO}(?= |$)(?! (?:me|us|him|her|them|my|our|your|ur|this|that|it|here|the|a|of|is|duty|post|for|or|and|whoever|everyone|everybody|drones?|with)\b) ?(.*)$`;
const END = R`^(.*?\b(?!(?:a|the|my|your|ur|our|be|is|are|to|as|best|better|of|on|real|next|new|body|become|became|you|u|i|we|they|one|only|asgard|asgards|or|and|no|good|great|big|flank|security|should|must|will|can)\b)[a-z0-9]+) (?:mr |sir |dear )?${WHO}$`;
export function calledPost(plain: string): string | null {
  const f = FRONT.exec(plain);
  if (f !== null) return (f[1].replace(/\b(?:mr|sir|dear) $/, '') + f[2]).trim() || 'hey';
  const e = END.exec(plain);
  return e === null ? null : e[1];
}
const OF_IT = /\b(?:champion|guardian)\b|\b(?:the|a) guard\b/;
export const namesPost = (plain: string): boolean => OF_IT.test(plain);

const BEATS = /\b(?:tips?|advice|beat|kill|fight|survive|win|handle|defeat|against|stop|dodge|counter)\b/;
const BECOMES = /\b(?:be|become|becoming|became|turn|get|as|play|choose|pick|make me)\b/;
const WHYS = /^(?:(?:but|and|so) )?(?:why|how come|why (?:is that|not|so|that))$/, MORES = /^(?:(?:and|ok|so|cool|nice|wow|oh) )*(?:more|tell me more|what else|anything else|go on|and then|continue|and|else)$/;
const WHY_ALL = /^(?:(?:but|and|so|ok) )*(?:why|how come)\b/;
const ALWAYS = /^(?:fun\.(?!future|knock)|he\.(?:afk|angry|day|device|sick|story|hates|likes|lucky)|hi\.gowhy|me\.(?!asgard)|top\.)/;
const ELSEWHERE = /\b(?:siege|soccer|domination|assault|tag|outbreak|manhunt|ffa|free for all|maze|sandbox|mothership|nexus|growth|arms race|labyrinth|evolution|capture the flag|ctf|trench\w*|dreadnoughts?)\b/;
const SURE = 0.9;
const known = (P: Post, plain: string, id: string, p: number): boolean => id !== '' && p >= SURE && ((ALWAYS.test(id) && !(id === 'fun.advice' && plain.length < 24)) || (!P.open.test(id) && !P.own.test(plain)));
export function answerOfPost(role: string, plain: string, id: string, p: number, wish: string, last: string): { list: string; x: string } {
  const P = POSTS[role], out = { list: '', x: '' };
  if (P === undefined) return out;
  const has = (k: string): boolean => P.says[k] !== undefined, of = (L: readonly (readonly [RegExp, string])[], s: string, from = 0, to = L.length): string => { for (let i = from; i < to; i++) if (L[i][0].test(s)) return L[i][1]; return ''; };
  if (id.startsWith('safe.')) { out.list = '-'; return out; }
  const why = wish === 'why' || id === 're.why' || WHYS.test(plain), more = MORES.test(plain) || id === 're.more';
  if (last === '-' && (why || more)) { out.list = '-'; return out; }
  if (WHYS.test(plain) || (id === 're.why' && last !== '')) { out.list = has(last + '#why') ? last + '#why' : 'whys'; return out; }
  if (more) { const k = last.replace(/#why$/, ''), n = P.more[k] ?? k; out.list = has(n) ? n : 'ask'; return out; }
  if (/^(?:how\.(?:play|modex)|now\.change)/.test(id) && !/\basgard\b/.test(plain) && (ELSEWHERE.test(plain) || /\b(?:mode|match|menu|keys?)\b/.test(plain))) { out.list = '-'; return out; }
  if (known(P, plain, id, p)) { out.list = of(P.scenes, id) || '-'; return out; }
  if ((out.list = of(P.asks, plain, 0, P.first)) !== '') return out;
  const Y = P.families;
  for (let i = 0; i < Y.length; i++) if (Y[i][0].test(plain)) {
    let x = Y[i][1];
    if (/\b(?:after|behind|past|beyond)\b/.test(plain)) { if (i + 1 >= Y.length) { out.list = 'end'; return out; } x = Y[i + 1][1]; }
    else if (i > 0 && BEATS.test(plain)) { out.list = 'tips'; return out; }
    if (!/\bforges?\b/.test(plain) && !(i >= 3 && BECOMES.test(plain))) { if (!has('f.' + x)) continue; out.list = 'f.' + x; return out; }
    if (/\b(?:best|strongest|or)\b/.test(plain)) { out.list = 'best'; return out; }
    out.x = x; out.list = has('f.' + x + 'forge') ? 'f.' + x + 'forge' : 'f.forge';
    return out;
  }
  if ((out.list = of(P.asks, plain, P.first)) !== '') return out;
  if (id !== '') { out.list = of(P.scenes, id) || '-'; return out; }
  out.list = P.wishes[wish] ?? (wish === 'none' || wish === 'question' || wish === 'why' ? '' : '-');
  if (out.list === '' && last !== '-' && WHY_ALL.test(plain)) out.list = has(last + '#why') ? last + '#why' : 'whys';
  return out;
}
const EMPTY = new Set(('the a an is are am was were be do does did i you u ya it its that this these those there here what whats how hows which who whos where wheres when why can could will would should may might must to of in on at for by with and or so but ' +
  'my me your ur we us our they them their if not no yes yeah hey hi hello ok okay please pls tell say know about have has had get got go just any some much many long one im ill asgard give gives').split(' '));
const stem = (w: string): string => (w.length < 4 || !w.endsWith('s') || w.endsWith('ss') ? w : w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.endsWith('sses') ? w.slice(0, -2) : w.slice(0, -1));
const NUMBERS = /\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|seventy|\d+|\{l\})\b|\{l\}/, TIMES = /\b(?:seconds?|soon|after|until|long)\b/;
export function lineOfPost(role: string, list: string, plain: string, used: number, not: string): number {
  const L = POSTS[role]?.says[list];
  if (L === undefined || L.length === 0) return -1;
  const W = [...new Set(plain.split(' ').filter((w) => w !== '' && !EMPTY.has(w)).map(stem))], many = /\bhow (?:many|much|big|high|strong|fast)\b/.test(plain), when = /\bwhen\b|\bhow (?:long|soon)\b/.test(plain);
  let fresh = -1, f = -1, read = -1, r = -1;
  for (let i = 0; i < L.length; i++) {
    if (L[i] === not && L.length > 1) continue;
    const have = new Set(L[i].split(/[ ,]+/).map(stem));
    let n = (many && NUMBERS.test(L[i]) ? 1 : 0) + (when && TIMES.test(L[i]) ? 1 : 0);
    for (const w of W) if (have.has(w)) n++;
    if ((used >>> i) & 1) { if (n > r) { r = n; read = i; } } else if (n > f) { f = n; fresh = i; }
  }
  return fresh < 0 || r >= f + 2 ? read : fresh;
}
const ASKS_IT = /^(?:(?:and|so|ok|okay|hey|yo|guys|but|wait|um|hm|well|bro) )*(?:what|whats|how|hows|where|wheres|why|when|which|who|whos|is|are|do|does|can|could|will|would|should|am|did|any|anyone|explain|tell)\b/;
export function placeOfPost(role: string, plain: string, id: string, p: number): number {
  const P = POSTS[role];
  if (P === undefined || known(P, plain, id, p) || /^(?:safe|fun\.(?!future))/.test(id)) return 0;
  if (/\b(?:you|u|ya|we|us|lets|your|ur)\b/.test(plain)) return 0;
  if ((ASKS_IT.test(plain) && P.place.test(plain)) || /^how\.asgard(?!Go)|^tm\.rooms/.test(id)) return 2;
  return /^how\.(?:play|modex|forge)$|^now\.mode$|^war\.loot$|^bot\.prize$/.test(id) ? 1 : 0;
}
