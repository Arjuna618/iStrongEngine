export const RANK: Record<string, number> = {
  attack: 95, team: 90, leave: 84, peace: 82, help: 80, provoke: 78, keepup: 77, move: 72, come: 60, wait: 58, stop: 50, bye: 48, why: 46, areyoubot: 45,
  doing: 44, howareyou: 43, again: 42, question: 40, sorry: 38, thanks: 37, praise: 34, laugh: 30, no: 26, yes: 25, you: 24, all: 24, nobody: 24, hello: 20, name: 10, none: 0,
};

export const MACROS: Record<string, string> = {
  YOUQ: '(ru|(do|WANT|will|would) you)', LIVE: '(live|survive|alive|breathe|heal|grow|FARMV|FARMVG|play|playing|recover|enjoy|escape|rest|have fun|(walk|get|stay) (away|alive)|slide|(get|reach|hit|see|be)? to? (level|few|higher)|keep my .{1,2})', NOT: '(dont|not|no|never|shouldnt|without|STOPV)', I1: '(i|im|ill|we|ME|lemme|let ME)', OTHER: '(HIMO|SOME|people|myfriend|FOENS)', CANTV: '(cant|couldnt|never|wont|CAN NEG)',
};

export const CHANGES = `
[do (t|nt|n)] (HARMAX|FIGHT|FIGHTG|FOLLOW|CHASE|leave|go|be|run|worry|move|stop|touch|kill) => dont
(im|you|we|i|ur|he|ru|is|are|this|that) [and to] (ur|your|a|the|my|HARMG|FRIENDLYA|gonna|good|bad|INSULTN) => not
(dont|not|pls|never|why you|you|ill|no) [skill] (ME|you) => kill
^ (HELLO|TAIL|SEP|pls)* [didnt] (HARMAX|FIGHT|CHASE) (ME >|pls|>|anymore) => dont
why [FOREIGN] you (HARMA|HARMD|HARMOD|FOLLOW|CHASE) => do
[(TEAMN|TEAMV|teaming|gang) (up)? on] (HIMO|HIMP|NAME) => attack
[sort] $ => sorry
[me any] ; => bully
[(TEAMN|TEAMV|teaming) (up)? (on|against)] ME => attack
stop (it|this|that) [] (leave|go|come|FOLLOW|TEAMV|HELP|let) => ,
^ stop [] (leave|let) => ,
(^|SEP|TAIL|HELLO|YES|and|then) [we] go (now|there|here|middle|left|right|up|down|boss|theboss|to|kill|HARMA|farm|hunt|fight) => lets
(team|squad) (mate|mates|friend|friends|buddy) => teammate
one on one => 1v1
[quit] INGS => stop
whatcha (you|are you|ru|are) => whatcha
^ (TAIL|HELLO|SEP|help)* [we are] (in (trouble|danger)|dying|LOW|almost|being|getting|under|surrounded|trapped|outnumbered|cornered|losing|about to die|gonna die|(low|dead)) => im
getting (ganged|teamed|jumped|swarmed|doubled) (up)? (on)? => being attacked
^ (HELLO|TAIL|SEP|pls)* [(guys|EVERY|people|squad|chat|tanks|players|bots) SEP?] (dont|pls|i|im|ill|(CAN|do|did) you|does|ru|how|what|why|where|when|who|wanna (TEAMV|be|play|FARMV)|HELP ME|leave ME|let ME|sorry|thx|stop (HARMG|FIGHTG|FOLLOWG|that|this)) =>
^ (HELLO|TAIL|SEP|pls)* [(team|friends) SEP?] (dont (HARMAX|FIGHT|leave)|(CAN|do|did) you|HELP ME|stop (HARMG|FIGHTG)) =>
[(ru|are) youall] (FRIENDN|TEAMM|TEAMN|together|KIN) => are they
are youall => ru youall
youall are => ur
with youall => withyou
youall and me => youandme
lemme (ME)? => let me
i aint => im not
you aint => ur not
aint => is not
[a] alone =>
[take] (youall|you all) => kill
. [i (swear|guess|suppose)] ; =>
^ (TAIL|SEP|HELLO)* (ru|do|will|can|is|does|did|wanna|you|friends|team) .{0,6} [or (not|no|nah|what)] ; =>
^ [(no|oh)+ wait] (!;|for|up|a|here|there|until|till|NUM) . =>
^ (TAIL|SEP|HELLO)* [(listen|look|hear me out) (up)?] (i|you|we|im|ur|ru|pls|dont|he|him|stop|can|if|this|lets|there|just|SEP .) =>
^ [(and|but|so|then)+] (are|ru|can|do|does|did|dont|NEG|i|im|ill|we|lets|yes|hold|stop|pls|how|where|who|when|your|ur|you .|is|leave|FOLLOW|TEAMN) =>
(need|want|try|trying|time|ready|about|supposed) [] (HARMA|FOLLOW|CHASE|go|play|be|farm|see|know|talk|leave|stay|live|die|fight|win|join|get|make|do|say|stop|find|come|eat|level|end|escape) => to
^ (HELLO|TAIL|SEP)* [you] (still|just)* (INGS|on|from|level|here to) => ru
[no] ((HARMAX|FIGHT|FIGHTG) AT? (ME|anyone|people|eachother|my)|let (ME|him|the)|abandon|waste|know|wanna|want|pick on|mind ME|trust|be (mean|angry|mad|INSULTA)|worry|ruin|run from) => dont
(i|we) [no] (!longer|more|one|idea|chance|problem|team|PEACEN|Q) . => dont
you [no] (HARMAX|FOLLOW|CHASE|have to|need|want|know|like|understand|listen|see|HELP) => dont
why [no] (we|you) => dont
(^|SEP|TAIL|HELLO|and|but|because|cause|him) him [] (almost|so|too|still|very)* (friendly|a|the|here|coming|LOW|INSULTA|INSULTN|SIZE|INGS|afk|gone|near|behind (ME|us)|on (ME|us)|after (ME|us)) => is
^ (TAIL|HELLO|SEP)* CAN [] (join|FOLLOW|come|stay|go) (you|withyou) => i
(^|SEP|TAIL|HELLO|and|but|because) [you] (so|too|really|just|still|such|even|also)* (here to|(!suck) INSULTA|INSULTN|SIZE|LOW|(a|an) (!BOTN|real|person|human|computer|boy|girl|kid) .|not|the (best|worst|leader|boss|one|only|reason)|my (only|friend|TEAMM|enemy|target|hero|best)|controlled) => ur
[my (man|dude|guy|boy)] ; =>
(^|SEP|TAIL|HELLO|and|but|because) [am] (!i|;) => im
(^|SEP|TAIL|HELLO) [me] (!you|too|SEP|Q) (AX|NEG|HARMA|FOLLOW|HELP|GUARD|is|am|like|TEAMV|die|LOW|SIZE|INGS|stuck|in|good|only|behind|with|join|stay|friendly|new|almost) => i
(!you|ur|us|we|both|the|these|those|only|last|other|my|NUM) . [two] (HARMAX|FOLLOW|CHASE|HELP|GUARD|FIGHT|TEAMV|GETV|FARMV|STOPV|be|do|go|die|win|live|play|see|come|stay|leave|run|hide|talk|say|tell|eat|sleep|make|take|find|meet|join|trap|finish|end|keep|wait|move|level|ME|you|ur|HIMO|the|this|that|a|NAME|not|crush|lose|bed|respawn|cry|suffer|pay|my|survive|have|gain|aim|spawn|myself|everyone|all|show|teach|give|get|use|open|try|start|heal|carry|beat|escape|drive|send|turn|chat|rest|watch|know|hear|love|like|ask|lead|feed|grow|where|back) => to
(want|need|told|like|ask|asked|dare|taught|teach|take|send|nice|good|here|back|come|nothing|talking|reason|time|way|yours) (you|ME)? [two] => to
for (you|ME) [two] (!min|sec|hours|days|games|kills) => to
you [two] (the|my|ur|a|spawn|base) => to
(want|wanna|have|going|like|need|where) [two] $ => to
me [two] $ => too
. [four] (ME|you|ur|the|it|that|this|a|life|fun|now|real|ever|HIMO|sure|what|NAME|everyone|help) => for
(two|four) => NUM
(HARM|CHASE|FIGHT|focus|target|rush|push|flank|surround|aim at|fire at|after|get|hunt|beat|take down|take out|catch) [] (elite .|base .|. (gunner|smasher|healer|guard)|ROLE|(COLOR|SIZE|best|worst|top|last|first|number|strong|shiny|invisible|left|right) (one|ones|guy|player|tank|team|place|NUM)|rest) => the
(in|at) [] (middle|center|corner) => the
(i|we) [no] (health|hp|life|shield|team|friend|friends|chance) => have no
(^|SEP|TAIL|and|but|because|cause) [] ((COLOR|SIZE)? ROLE) (want (to)? HARMA|HARMA|CHASE|hunt|coming for|after) ME => the
^ (you|TAIL|SEP)* [] away from ME => stay
AT [] ROLE => the
to [] ((top|bottom) of|(left|right) side) => the
(^|SEP|TAIL|HELLO|and|but|because|cause|charge) [] (COLOR|SIZE)? ROLE (is|was|has|are|keeps|went|left|again|wants|HARMG|CHASEG|HARMOG) => the
(in|out of|out) [] way => the
just [] (sec|moment|min) => a
(we are|im|such|call (it|that|this)) [] (team|joke|draw|tank|clown|begginer|baby) => a
(leave|leaving|join) [] (team|fight|party|squad|game) => the
(give|lend|need) ME? [] hand => a
[the] himp =>
(want|need|have|get|find|like|be|looking for) [] (friend|buddy|teammate|partner|ally) => a
(^|(!am|was|were|is|are|do|did|does|can|could|will|would|should|may|must|have|had|where|what|who|how|why|like|than|as|or) .) [i] (just|only|not|too|so|almost|nearly|totally|really|a|here|still|all)* ((!hurt|suck|trash|scare|damaged|wounded|blind) (INGS|LOW|SIZE|SCARE|INSULTA)|on|in|at|under|behind|near|from|with|against|next to|an|the|my|ur|such|a|alone|lonely|ready|sorry|cornered|defenseless|unbeatable|invincible|unarmed|number|level|built|attacked by|done with|way .|back ;|out|here|food|strong|friendly|harmless|innocent|peaceful|new|trapped|stuck|surrounded|busy|afk|threat|friend|noob|dead|good|great|nice|fine|happy|sad|mad|ok ;|down (;|to|for)|(stronger|bigger|faster|better|smaller|weaker) (than|;)) => im
[(the|that)] NAME =>
(sounds|looks|seems|feels) .{1,2} [to ME] =>
i (am|m) => im
gimme => give me
(once more|one more time|NUM more time|one last time) => again
^ (TAIL|HELLO|NAME|SEP|i said|no|yes|pls|but|and)* [(just|give me|only|need|wait)* (a|one|NUM) (sec|moment|min)] (!ago|later|left) => wait
how come (you are|ur|youre) => why ru
how come => why
[how (can|could|would|will)] you (!do|be|get|see|make|win|play|aim|know|tell|help|move|CAN) => why
(on|by) (my|our) own => solo
[over] (here|there) =>
[(team|squad|party|partner|pair|link|duo|buddy|group) up] => team
[join up] => join
(join|combine|unite) (forces|powers|teams) => team
i (would|d) (like|love) to => i wanna
would you (like|care|love) to => do you wanna
(pls|just|HELLO|you) [let us] (go|pass|live|farm|be|through|play|leave|heal|grow) => let me
[let us] (pass|live|through|alone|be ;) => let me
let us => lets
(get|be) (killed|destroyed|eaten|rekt|smashed) => die
getting (killed|destroyed|eaten|rekt|smashed) => dying
(level up|get (some|more|enough|a few|lots of)? (xp|points|score|levels)|gain (some|more)? (xp|points|score|levels)|get (a|little|bit)* (bigger|big|huge|giant|large|fat)) => farm
(leveling up|getting (some|more)? (xp|points|score|levels)|gaining (some|more)? (xp|points)|getting (a|little|bit)* (bigger|big)) => farming
[(robot|npc|ai|cpu|machine)] => bot
(good|bad|hi|hello|like a|ur a|is a|ru a|stupid|dumb|you|not a|a|dear|nice|silly) [computer] (!game|screen|mouse|is|was|at|in) => bot
you (are|r) => ur
are you => ru
(the|a|these|those|any)? (small|little|new|weak|tiny|poor|low) (ones|guys|players|people|tanks) => people
(HIMP|SOME|FOENS|theboss) (is|are|right|just|all)* [behind (ME|us)] => chasing me
[(a|an|NUM|some|these|those|many|NUM more) (COLOR|SIZE|other|more){0,2} (FOEN|tanks|guys|players|bots|people)] (is|are|keep|keeps|all|who|that)* (HARMG|CHASEG|HARMOG|FOLLOWG|coming|after|behind (ME|us)|on|HARMA|CHASE|(trying|tryna|wants|want) (to)? (HARMA|CHASE)|hunting) => himp
(EVERY|all) [on] HIMO => attack
too close (to (ME|us))? => tooclose
[were] (done|TEAMM) => we are
FOLLOW (the)? [leader] => captain
(hell|heck|oh) [ya] => yes
^ (oh|ok|well|lol|haha|SEP)* [ya] (;|i|im|ill|we|lets|sure|why|that|it|ok|good idea|right|YES|LAUGH|NAME|pls|fine|my|let|come|you|TAIL) => yes
ya => you
[c] (you|ME|this|it|what|that|HIMO|if|;) => see
^ [tanks] (for|you|bro|man|a lot|so) => thx
HARMA [hum] => him
(not|no) right? now => notnow
im (no|not a) boss => im weak
all of you => youall
[(you|ur) (all|guys|both|two|NUM|people|lot|bots)] (!sec|second|min|minute|minutes|chance|chances|more|time|times|xp|points|my|the|this|that) => youall
ru (all|guys|both|NUM) => ru youall
every (BOTN|TANKN|person|single .) => everyone
(ur|im|ru|you|such|is|be) [(the|an)] (COLOR|SIZE|INSULTA|INSULTN|PRAISEA|best|worst|most|leader|only|king|boss) => a
^ [were] (a|friends|TEAMN|TEAMM|cool|good|on|in|gonna|going|the) => we are
let [i] => me
im (gonna|about to|gonna be|bout to|going to (!the|a|my|ur|bed|sleep|school|work|be|nest|NUM)) => ill
i (will|would|shall|gonna|going to|about to) => ill
[wnt] (HARM|follow) => wont
wnt => want
(sont|font|donut|don|dot) [t] =>
[(sont|font|donut|don|dot|dint)] AX* (HARMAX|FIGHT|FOLLOW|CHASE|leave) => dont
do not => dont
did not => didnt
does not => doesnt
will not => wont
ill (not|never) => i wont
can not => cant
is not => isnt
are not => arent
was not => wasnt
could not => couldnt
would not => wouldnt
should not => shouldnt
have not => havent
[to too] => too
(everyone|people) [wants] (!to (HARMAX|FIGHT|CHASE|GETV) ME) . => seems
i [(like|love) to] HARMA => enjoy
(want|like|love|wants|wanted) to => wanna
(need|have|got|has|had|supposed) to (!level|NUM|the|a|my|this|that|level) => gotta
(try|trying|tries) to => tryna
(going|about) to (!the|a|my|your|bed|sleep|school|work|be|ur|nest|NUM) => gonna
no (one|body) => nobody
any (one|body) => anyone
some (one|body) => someone
every (one|body) => everyone
(two|NUM|both) of us => youandme
(all|both|any|two|NUM) of (you|him|the|us) => everyone
slow down => slowdown
[pretty] pls =>
[w] (ME|you|us|my|ur) => with
(each|one) others => eachother
HARMA [em] => him
none of (you|him|us) => nobody
nobody (here|alive|ever|in this .|on this .) => nobody
never mind => nvm
no problem => noproblem
(by|to|with) (solo|yourself) => solo
all you (guys|bots|tanks|people|players) => youall
all the (guys|bots|tanks|people|players) => everyone
hey (all|guys|people|bots) => hi everyone
(everyone|guys) (here|there|around|in here|on this map|on the map) => everyone
(me|i|us) (and|n) (you|ur|himp) (!die|dead|lose|cry|get|regret|gain) => youandme
^ LAUGH* [(no|never|nope)] (i|ill|im|ur|we|lets|let|him|it|this|that|please|wait|you .) => no ,
(you|ur) (and|n) (me|i|us|im) => youandme
(us|we) (two|NUM) => youandme
(each|one) (other|another) => eachother
no (worries|worry|prob|probs|biggie) => noproblem
sic [em] => him
^ [common] (FIGHT|lets|team) => comeon
^ [think] you (;|for) => thx
^ himp [(guy|dude|man|player|kid|one)] =>
[take out] (NAME|HIMO|the .) => kill
^ [(may|can) i (suggest|say)] . =>
[outta] here => out of
^ [i (said|say)] (go|leave|stop|move|come|wait|FOLLOW|NEG|help) =>
(defending|defend|helping|hurt|kill|killed|save|about|to|for) [solo] => it
(refuse|refused|promise not|swear not|agree not) to => wont
[i (told|asked) you to] (STOPV|leave|NEG) =>
ill (like|love) (a|some) => i want a
[an] (ally|army) => a
[does] SOME (WANT|up|down|TEAMV) =>
thx you => thx
my (bad|fault|mistake|apologies|apology) => mybad
what (is)? up => whatsup
shut up => shutup
(hold|hang) (on|up) => wait
wait up => wait
come on (!my|over|to|in|myfriend) => comeon
(knock|cut) (it|that|this) (off|out) => stop it
just (spawned|joined|started|respawned|began|learned|got here) => justcame
i [(spawned|respawned)] (like|NUM|TIMEW|now|SEP|pls|dont|and|so|$) => justcame
(the|a) new (guy|player|one|kid|person|dude) => newguy
(too|so|that|very) fast => toofast
(find|get|pick|choose|try) yourself? (a|some)? (another|other|new|different) (target|victim|enemy|prey) => kill someoneelse
one of the? (nice|good|friendly|kind|chill|peaceful) (one|ones|guys|people|tanks|players|bots) => friendly
(someone|somebody|anyone|some other|other|another|others|different|someone who) (else|guy|tank|player|people|tanks|players|one|target|person|bot|bots) => someoneelse
(not|no) (now|today|tonight) => notnow
of course => ofc
(in the|on the|in my|out of my|outta my|outta the|out my|out the|out of the) way => intheway
(ur|you|EVERY|THING) on my way => intheway
in front (of)? => infront
(come|get|move|be|go) [(near|close to|closer to|beside|next to|to) (ME|us)] => tome
come [hear] => here
(next to|close to|right next to|beside|besides) => near
[right behind] (!you) => near
my (own)? (little|poor|small|baby|whole|entire)? (tank|tanks|life|body|score|hp|health) => mytank
my (UNK|best|good|old|new|little|big|whole|last)? (friend|friends|team|teammate|teammates|buddy|mate|mates|clan|squad|group|brother|sister|bro|sis|mom|dad|son|cat|dog|cousin|brothers|homie|ally|partner|mama|wife|girlfriend) => myfriend
ur (best|only)? (friend|friends|teammate|teammates|buddy|ally|pal|mate|bro|brother|partner) => urfriend
(the|that|this|those|these|all the|all|a)? (big|huge|main|final|red|old)? (boss|bosses|crasher|crashers|swarm) => theboss
(the|that|this|those|these|his|one of the) (COLOR|SIZE|INSULTA|INSULTN|PRAISEA|UNK|other|top|left|right|same|strong|new|annoying|last|main|NUM|crown|THING){0,2} (FOEN|enemy|leader|NUM|one|guards) (over there|there|right there|on (the|my|ur) (left|right|top|bottom|side)|with (the|a|all|his)? .{1,2}|called .|named .|who BE? .{0,2}|that BE? .{0,2})? => himp
(the|that|those|these|his) (COLOR|SIZE|INSULTA|INSULTN) (!THING|team|map|day|idea|way|score|flag|end|time) => himp
SIZE (ones|guys|players|people|tanks) => people
himp (called|named)? NAME => himp
(COLOR|crown|THING|TANKN) (one|guy|tank|dude|player|bot) => himp
(HARMA|CHASE|GETV|on|at) [SIZE (one|guy|tank|dude|boy)] => himp
(NAME|HIMO|SOME|FOENS) (is|are) (right|just|still)? [behind ME] => after me
(with|near|behind|beside|by|around) (ME|my side|us) => withme
(i|ill|im|we) AX* (stay|keep|be) [(on|in|at|to) my (side|half|corner)] => there
(on|at|by) my side => withme
[(with|by|go|come) i] ; => withme
(FOLLOW|FOLLOWG|CHASE|HARMA|HELP|FIGHT|1v1|with) [(i|mr|em|my)] ; => me
^ [(piece|peach|pease|peice|pace|peas)] (TAIL|pls)* ; => peace
[(tea|tan|teen|tram|ten)] up => team
[shoo] (ME|HIMO|the|SOME|EVERY) => shoot
i [just] (wanna|want|need|tryna|farm|gotta) => only
[just] (TEAMN|TEAMV|friends|PEACEN) => only
[gooo] (away|home|back) => go
(NEG|STOPV|to|CAN|pls) [shot] => shoot
^ [shot] (HIMO|the|EVERY|SOME) => shoot
(theboss|him|himp) i [shot] $ => shoot
[(flow|fellow|fallow|hollow|fold)] (ME|you|him) => follow
[leave] (up|NUM) => level
^ [cheer] VOC => thx
(my|a|be|ur|new|best|good|as|no|we|need) [(fried|fiend|fiends|fend)] => friend
(my|new|best|good|need) [fired] => friend
[(leaf|lease|lead|live|leve)] ME alone => leave
[what] my back => watch
^ [(tank|than)] (you|for|so) => thx
(wanna|lets|we|CAN) [(tea|tram|ten|term|teen|tame)] => team
(ME|im|you|ur|ru|is|too|so) [(sacred|scarred)] => scared
^ [(held|hell)] ME => help
[safe] (ME|us) => save
(ur|you|im|so|too) [week] => weak
(be|my|an|new) [(alley|allay)] => ally
[there] (HARMG|CHASEG|gonna|after ME) => him is
^ [(wear|were)] (ru|is|you) => where
i [wont] (to|PEACEN|a|ur) => want
(get|back) [of] (ME|SEP|TAIL|$) => off
[(spear|spar)] ME => spare
[(hut|heart|hart)] ME => hurt
[(coin|joint)] ME => join
in [font] of => front
[sand] (in|on|withme|here|still) => stand
[(flight|fright|fite)] ME => fight
[say] (withme|close|tooclose|here|away|behind|back) => stay
ME [(place|police)] $ => pls
[(shop|spot|step|top)] (HARMG|CHASEG|FOLLOWG|it) => stop
[(chess|case|cheese)] ME => chase
HARMA the [(ladder|reader|leather)] => leader
[(ho|fo|gi)] (away|back|home) => go
^ (you ME|ME you) (!HARMA|FIGHT|CHASE) => youandme
(with|near|beside|by) (you|ur side|urfriend) => withyou
(im|ill|i|ME|we|be|stay|always|FOLLOWG) right? [behind (you|urfriend)] => withyou
(we are|now|its|we|it is)? [even] TAIL* $ => equal
(ru|you|is|i|we|im|ur|are|him) [still] =>
`;

export const WHOLE = `
[provoke 2]
^ (BYE|good night|goodbye|sweet dreams|night|good bye|sleep well|see you) .{0,1} (INSULTN|INSULT|noob|loser) $
^ (you|u|ok|oh)* just you? wait (till|until|when|for) (i|im|ill|my) .{0,6} $
[again 2]
^ (!.{0,2} HELLO|hey|hello|hi) (TAIL|SEP|sorry)* (one more time|say it|say that|tell ME)* again (TAIL|SEP|pls|please)* $
^ (TAIL|SEP|sorry|HELLO|wait)* (idk|(dont|cant) (know|understand|get)|no idea|not sure) what (you|that|it|ur) (mean|means|meant|said|say|says|saying|talking about) (TAIL|SEP)* $
^ (TAIL|SEP|in|speak|say it|say that|but)+ english (TAIL|SEP|pls|please|Q)* $
[no 2]
^ (!.{0,8} Q) (TAIL|SEP|NO|sorry|well|i think)* (i|we)? (disagree|refuse|decline|(dont|cant|wont) (agree|accept)|(cant|wont) do (that|it)|(would|ill)? rather not|not in the mood|for sure not) (TAIL|SEP|NO|withyou|with that|to that|for that)* $
^ (!.{0,8} Q) (TAIL|SEP|NO|sorry)* (it is|that is|is|my answer is|the answer is|answer is|still)+ (a)? (no|nope|nah) (from .|for .|TAIL|SEP|NO)* $
^ (!.{0,8} Q) (TAIL|SEP|NO|i)* (it is|that is|sounds like|sounds)* a? (bad|terrible|not a good|not good) (idea|plan) (TAIL|SEP|NO)* $
^ (TAIL|SEP|NO|i)* NEG think (that is|it is|so|that) (a)? (good|great|nice)? (idea|plan)? (TAIL|SEP|NO)* $
^ NO+ (fam|chief|man|bruh|mate|buddy|bro|dude)+ $
[yes 2]
^ (!.{0,8} Q) (TAIL|SEP|YES|well)* (i|we|im)? (agree|accept|get it|got it|hope so|can|like (that|it|the idea)|(would|ill|id)? love to|(ok|fine|good|cool) with (that|it|this)|up for (it|that)|ready|anytime|very well) (TAIL|SEP|YES|withyou|ur offer|the offer|the deal|with that|when you are)* $
^ (YES|SEP)* i wanna $
[team 2]
^ (TAIL|SEP|HELLO|NAME|you|anyone)* (tryna|down|down to|looking to|trying to|ready to) (TEAMV|TEAMN|join|duo|TEAMV up) (TAIL|SEP|Q|up|withme|or .{1,2})* $
[peace 2]
^ (TAIL|SEP|HELLO|NAME|so)* youandme (are|is)? (good|cool|ok|PEACEN|no FIGHTN|no FIGHT) (TAIL|SEP|Q)* $
[peace 2]
^ (TAIL|SEP|HELLO|no)* no (pls|please)+ (i|im|my|it is|we) .{1,7} $
[provoke 2]
^ (TAIL|SEP|HELLO|NAME|get)* (wrecked|humiliated|owned|destroyed|pray|(says|said) (who|the INSULTN)|(enemies|enemy|war) (then|it is|now)|INSULTN (FIGHT|HARMA) ME) (TAIL|SEP|noob|Q)* $
[team 2]
^ (TAIL|SEP|HELLO|NAME|so|then)* (what do you (say|think)|what if|why not|how about) (about|of|if|to|we|you|i|a|should|could|can|just|all|go)* (TEAMV|TEAMN|teaming|join|joining|FOLLOW|FRIENDN|friends|be friends|stick together|work together|go together|alliance) (a|my|our|TEAMN|withme|withyou|ME|us|up|together|with .|TAIL|SEP|Q)* $
^ (you|do you)? (want|wanna) in (TAIL|SEP|Q|or .{1,2})* $
[peace 2]
^ (TAIL|SEP|HELLO|NAME)* i only (HARMA|FARMV|FARMVG|WANT|want|need|do|go for|like) (to|HARMA|FARMV|the|a|some)* (theboss|FOOD|shapes|THING|bots|boss) (TAIL|SEP|here|pls|not you|not people|not players)* $
^ (TAIL|SEP|HELLO|NAME|so)* (ru|you|we|it|is|are|everything|all|still)+ (good|cool|ok|fine|okay) (withme|withyou|between us|with (ME|you))+ (TAIL|SEP|Q)* $
[help 2]
^ (TAIL|SEP|HELLO|NAME)* dont just (stand|sit|watch|look|stay|be) (!.{0,4} HARMA) .{0,5} $
[team 2]
^ (TAIL|SEP|HELLO|NAME)* (dont|never) stop (TAIL|SEP)* $
[wait 2]
^ (TAIL|SEP|HELLO|NAME)* (nobody|noone) (move|moves) (a muscle|here|TAIL|SEP)* $
[yes 2]
^ (TAIL|SEP|ok|well|sure)* if i (must|(AX)+ to) (TAIL|SEP)* $
^ (YES|TAIL|SEP|and)* that is what i (said|say|mean|meant|think|thought|want|wanted|asked) (TAIL|SEP|for)* $
[no 2]
^ (NO|TAIL|SEP|but)* i (NEG|never) (say|said) (that|it|so|this|anything) (TAIL|SEP)* $
[again 2]
^ (TAIL|SEP|HELLO|SORRY|sorry|but)* i (dont|NEG|cant)+ (follow|understand|get|read|know) (what|anything|a|word|it|that|thing|you)* (say|said|saying|mean|type|write|typed|wrote|talking about)+ (TAIL|SEP)* $
[peace 2]
^ (TAIL|SEP|HELLO|NAME|you|WANT|so|is it)* (war|peace) or (war|peace) (TAIL|SEP|Q)* $
^ (TAIL|SEP|HELLO|NAME|but|hey)* i was (being|always|so|only|just)* (nice|friendly|good|peaceful|kind) (to you|withyou|TAIL|SEP)* $
^ (SEP|HELLO|do|you|pls)* (want|wanna) to? HARMA ME (TAIL|SEP|Q)* $
^ (TAIL|SEP|HELLO|no)* no (pls|please)+ (TAIL|SEP|no)* $
[team 2]
^ (TAIL|SEP|HELLO)* (FRIENDN|TEAMN) (pls|please)+ (SEP|pls|Q)* $
^ (TAIL|SEP|HELLO|NAME|pls|come|come on)* ((hop|jump|climb) (in|on)|(hop|jump|get) (in|on|into) (my|our|the) (TEAMN|squad|boat|train|ship)) (TAIL|SEP|pls|withme)* $
[come 2]
^ (TAIL|SEP|HELLO|NAME|pls|now)* come (TAIL|SEP|here|and|pls|over)* (i|we) (AX|have|found|got|WANT|WANNA|will|need|can|to)+ .{0,4} (show|surprise|present|gift|something) .{0,2} $
^ (TAIL|SEP|HELLO|NAME)* i (have|found|got|saw|see) .{1,4} come (TAIL|SEP|here|quickly|look|see|pls)* $
[come 2]
^ (TAIL|SEP|HELLO|NAME)* (im (down|up|over) (here|there)|(i|ill|im|we) (wait|waiting) (for you)? (at|in|near|by) the (top|bottom|left|right|middle|center|corner|base)) (corner|side|here|TAIL|SEP|come)* $
[howareyou 2]
^ (TAIL|SEP|HELLO|NAME)* (ru still|you still?) (alive|ok|okay|fine) (TAIL|SEP|Q|over there)* $
[no 2]
^ no (thx|thank you|TAIL|SEP)+ (im|i play|i like|i farm|i go) (solo|alone|good|fine|better alone|ok) (TAIL|SEP)* $
[praise 2]
^ (TAIL|SEP|HELLO|such|a|big|huge|smart)* brain (move|play|time|TAIL)* $
^ (SEP|HELLO|man)* (woah|omg|dang) (TAIL|SEP)* (that|ur|it|is|a|the|so|very|what|tank|such)+ (big|huge|giant|massive|fast|strong|crazy) (tank|one|TAIL|SEP)* $
[team 2]
^ (TAIL|SEP|HELLO|NAME|so|ru|you|are)* in or (out|not) (TAIL|SEP|Q)* $
^ (TAIL|SEP|HELLO)* (im|i) (so|all|very|really|always|here|just|feeling|feel)* alone (here|TAIL|SEP|again)* $
[thanks 2]
^ (TAIL|SEP|HELLO|NAME)* (without you (i|we) (was|would|were|am|AX)* .{1,2}|im in ur debt|i owe you .{0,2}) (TAIL|SEP|THX)* $
[stop 2]
^ (TAIL|SEP|HELLO|NAME)* not (another|one more) (word|step|move|shot|bullet) (TAIL|SEP)* $
[provoke 2]
^ (TAIL|SEP|HELLO|NAME|you|have|got|i|give|only)* NUM (second|seconds|sec|minutes|minute) to (run|hide|leave|live|pray|escape|disappear) (TAIL|SEP|before .{1,5}|away|for .{1,3})* $
^ (TAIL|SEP|HELLO|NAME)* (this|it|that) (will|wont|gonna|is|ill) (NEG|take|be|going to|very)* (quickly|fast|long|painless|easy) (TAIL|SEP|for ME)* $
[peace 2]
^ (TAIL|SEP|HELLO|NAME|so)* (are|ru) (we|you) (my|still|now|a|an)* (enemy|enemies|foe|foes|rivals) (TAIL|SEP|Q)* $
^ (TAIL|SEP|HELLO|NAME|that|it|this|is|was|just|really|very)* (NEG|not|wasnt|isnt|arent) (very|so|that|really)? (nice|cool|fair|funny|ok|okay|good|kind) (TAIL|SEP|of you|man|bro)* $
^ (TAIL|SEP|HELLO|NAME)* ouch (TAIL|SEP|man|bro|that)* $
^ (TAIL|SEP|HELLO)* ME (very|so|a|only|is|just)* PRAISEA (TANKN|guy|boy|man|girl|person|player|friend|one) (TAIL|SEP|pls)* $
[provoke 2]
^ (NO|SEP)+ ur (TAIL|SEP)* $
^ (TAIL|SEP|HELLO|NAME|so|well|then|go on|come on|just)+ HARMA (ME|already)+ (then|already|TAIL|SEP)* $
[hello 2]
^ (TAIL|SEP|HELLO|NAME|oh|ah|look)* (it is|its) you (TAIL|SEP|again|HELLO|bro|man)* $
^ (TAIL|SEP|HELLO|NAME|woah)* (long time (no|not) (see|seen)|(been|its been) (a)? (while|long time)) (TAIL|SEP|HELLO|FRIENDN)* $
[bye 2]
^ (TAIL|SEP|HELLO|NAME|my|KIN|ok|sorry|time)* (KIN (is|wants|needs|said|says) (calling|yelling|ME|here|angry|i|to|go|come|eat)+|dinner is ready|time (for|to) (bed|dinner|school|sleep|eat|go|leave|work|study|lunch)|until (next time|tomorrow|later|then)) (TAIL|SEP|BYE|now)* $
[praise 2]
^ (TAIL|SEP|HELLO|NAME|woah|yay|omg|i)* (you did it|love (it|this|that)|PRAISEA (color|colors|skin|look|style|hat)) (TAIL|SEP)* $
[laugh 2]
^ (ha|haha|TAIL|SEP|im|i am)* (ha|haha|crying laughing|laughing) (!Q) (TAIL|SEP|funny|good one|so hard|rn)* $
[come 2]
^ (TAIL|SEP|HELLO|NAME|pls|now|come)* (hurry|quickly|faster)+ (up|TAIL|SEP|pls|come|here|withme|NAME|man)* $
^ (TAIL|SEP|HELLO|NAME|pls|now)* meet (up|ME)? (at|in|by|near|on|there|here|up)* (the)? (middle|center|corner|base|pentagon|nest|wall|top|bottom|left|right|there|here|boss|theboss|ur base|my base)? (TAIL|SEP|pls|Q)* $
^ (TAIL|SEP|HELLO|NAME|pls|now|and)* come (behind|under|around|past|inside|into|through|near) (the|this|that|my)? (wall|rock|corner|maze|hill|pentagon|base|THING|FOOD)+ (TAIL|SEP|pls|withme)* $
[wait 2]
^ (TAIL|SEP|HELLO|NAME|no|pls)* wait (a|one|sec|second|minute|moment|bit|little|here|there|for ME|up|TAIL|SEP|pls)* (i (AX)*|let ME|im|until|till|ill|WANNA|i|to|gotta|first|just|for ME to|gonna)+ (heal|healing|upgrade|upgrading|recover|regen|regenerate|regenerating|eat|rest|finish|finishing|get (!WANNA|withyou) .|come back|come (!withyou)|coming back|level up|farm|reload|reloading|think|answer|type|typing) (TAIL|SEP|first|up|pls|this|that|my .|the .|and .|quickly|NUM|LIVE|FOOD)* $
[help 2]
^ (TAIL|SEP|HELLO|there|are|is|they|him|just|way|so)* too many (of him|enemy|enemies|here|on ME|around ME|against ME|for ME)+ (TAIL|SEP)* $
[leave 2]
^ (TAIL|SEP|HELLO|NAME)* dont (come|CHASE|walk) (to|in|into|near)* (my (base|place|area|farm|spot|corner|home|house|FOOD)|here|ME|close|around)* (TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|NAME|i|we)* dont (WANT|need|like) (you)? (to|here|near|FOLLOWG|FOLLOW|CHASE|coming|HELPG)+ (ME|here|close|around)* (TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|NAME)* i was (here|farming here|in this .|at this .) (first|before you|long before you|before) (TAIL|SEP|so .{1,2}|go|leave)* $
^ (TAIL|SEP|HELLO|NAME)* (im|i play|i farm) (ok|better|happy|best|happier|great) (alone|by myself|solo|without you|on my own) (TAIL|SEP|thx)* $
[provoke 2]
^ (TAIL|SEP|HELLO|NAME|ha|haha)* you (only|always|just|can only|keep|know only how to)+ (run|hide|camp|lose|miss|die|running|hiding|losing|missing|dying|win by luck|get lucky|WINW with luck) (away|again|like .{1,2}|TAIL|SEP|from ME|from fights)* $
^ (TAIL|SEP|HELLO|NAME)* (you|ur) (better|should|must) (watch out|be careful|be scared|be afraid|watch ur back|look out) (TAIL|SEP)* $
^ (TAIL|SEP|HELLO|NAME|and)* (i|we) ((NEG) (fear|respect) you|laugh at you|spit on you) (TAIL|SEP|or .{1,3})* $
^ (TAIL|SEP|HELLO|NAME)* (do|did)? (you|ur) (NEG)+ (even)? know (who|what) (i am|im|ur (messing|playing|dealing|talking|fighting) with) (TAIL|SEP|Q)* $
[team 2]
^ (TAIL|SEP|HELLO|WANNA|you|go|lets|we)+ (hunt|hunting|on a hunt) (!.{0,2} NAME) (TAIL|SEP|Q|SOME|people)* $
[attack 2]
^ (TAIL|SEP|HELLO|NAME|and|all|EVERY|we)* (fire|charge|attack|focus|(kill|shoot|attack) (that|this)) (TAIL|SEP|all|EVERY|at will)* $
^ (TAIL|SEP|HELLO|first)* (HIMP|theboss|captain|NAME|him) (first|next|then) (TAIL|SEP|then|the|others|ME|pls)* $
^ (TAIL|SEP|HELLO|go|lets|we|you)+ for the kill (TAIL|SEP)* $
^ (TAIL|SEP|him|HIMP|almost|is|LOW|NUM|one|hp|health|dying)* (LOW|dead|dying|NUM hp) (TAIL|SEP)* (HARMA|CHASE|go|push|get|attack|fire)+ (TAIL|SEP|him|now|it)* $
^ (TAIL|SEP|HELLO)* (one|NUM|a few|few) more (shot|hit|bullet|shots|hits|bullets) (and|then|TAIL|SEP)* (him|HIMP) .{0,3} (dead|dies|die|done|gone) (TAIL|SEP)* $
^ (TAIL|SEP|HELLO|NOT|NEG)* lose him (TAIL|SEP|pls)* $
[none 0]
^ (TAIL|SEP|HELLO)* (people|players|everyone) (here|always|never|keep|often|sometimes|usually|only|love|like) (to|here|always|never|keep|just)* (!ME) . (here|there|TAIL|SEP|together|ME|eachother|for .)* $
[peace 2]
^ (TAIL|SEP|HELLO|NAME)* (HELLO|woah|NAME)+ (TAIL|SEP)* easy (there|SEP|TAIL)* $
^ (TAIL|SEP|HELLO|NAME|woah|omg|so|very)* you scared ME (TAIL|SEP|there|haha)* $
^ (YES|TAIL|SEP|fine)* enough (TAIL|SEP)* (you win|i lose) (TAIL|SEP)* $
^ (TAIL|SEP|HELLO|hi|it is|only|just|dont|worry)* (it is|only) ME (TAIL|SEP|only)* (urfriend|FRIENDN|friendly) (TAIL|SEP|remember|Q)* $
^ (TAIL|SEP|HELLO|but|i|thought|man)* we had (a|an)? (deal|truce|peace|agreement|pact) (TAIL|SEP|Q|remember|right)* $
[team 2]
^ (TAIL|SEP|HELLO|pls|CAN|you)* (invite|accept|add|recruit|adopt) (ME|us|TEAMN|my (request|invite|offer|friend request)) (to (the|ur)? .|in|into ur .|TAIL|SEP|pls|Q)* $
^ (TAIL|SEP|HELLO|NEG|dont|worry)* we (got|have) (this|eachother|it) (TAIL|SEP|together)* $
^ (TAIL|SEP|HELLO|im|i|so|feel|feeling|am|very)* (lonely|(feel|feeling) alone) (here|TAIL|SEP)* $
^ (TAIL|SEP|HELLO|pls|or|CAN|you)* let ME help (you|us|withit|TAIL|SEP|pls|Q)* $
[why 2]
^ (TAIL|SEP|HELLO|NAME|but|and|so|then|ok)* why (dont|wont|didnt|NEG) you (talk|answer|say|speak|reply|respond|like ME|trust ME|believe ME|care|listen) (to ME|anything|back|TAIL|SEP|Q)* $
^ (TAIL|SEP|HELLO|NAME|but|and|so|then|ok)* (what is|is there|give ME|tell ME|any) (ur|the|a|one|good|real)* (reason|motive) (for (this|that|it)|TAIL|SEP|Q|pls)* $
[doing 2]
^ (TAIL|SEP|HELLO|NAME|but|and|so|then|ok)* what (to|should we|can we|shall we) do (now|next|here|first|then|today|TAIL|SEP|Q)* $
^ (TAIL|SEP|HELLO|NAME|but|and|so|then|ok)* where (now|next|ru gonna|you gonna) (TAIL|SEP|Q)* $
^ (TAIL|SEP|HELLO|NAME|ru|you)* still (here|there|alive|playing|awake|withme) (TAIL|SEP)* Q $
^ (TAIL|SEP|HELLO|NAME|but|and|so)* why (do|did)? you (leave|left|quit) (TAIL|SEP|Q)* $
[team 2]
^ (TAIL|SEP|HELLO|pls)* (i want in|you (plus|and) ME|ME (plus|and) you|one more needed|room for (one|NUM|a|ME) (more)?) (TAIL|SEP|pls|Q|team|friends)* $
^ (TAIL|SEP|HELLO|pls)* (i|we)? (AX)* (need|want|could use) (you (!.{0,1} here)|(more|NUM|some) (more)? (people|players|guys|friends|tanks|members)|NUM more|one more) (with us|in my .|for (ME|us|this)|TAIL|SEP|pls|now)* $
^ (TAIL|SEP|HELLO|pls|dont be shy|ok|YES)* (you (can|may|should|could|must))? join (ME|us|in|up|here|TAIL|SEP|pls|now|if you want)* $
^ (TAIL|SEP|HELLO|pls|lets|WANT|we|can|CAN|will|to)* (take over|(rule|dominate|take over|conquer|own) (the|this)? (server|map|game|world|arena|lobby|place|together|it)) (together|withme|TAIL|SEP|pls|Q)* $
[peace 2]
^ (TAIL|SEP|HELLO|i|do|you|we|ok)* (pinky)? (promise|swear) (pls|TAIL|SEP|Q|to god)* $
^ (TAIL|SEP|HELLO|we|are|have|you|but|look)* (the)? same (color|level|tank|class|side|size) (as (you|ME)|TAIL|SEP|bro|too)* $
^ (TAIL|SEP|HELLO|this|is|it|a|we|are|in|on|the|only|here)* (peaceful|friendly|peace|safe|no HARMA|farm|farming) (server|lobby|zone|place|room) (TAIL|SEP|pls|here|only)* $
^ (TAIL|SEP|HELLO|there|is|we|have|with)* (plenty|enough|lots) of? (space|room|FOOD) (for .{1,3}|here|around|TAIL|SEP)* $
^ (TAIL|SEP|HELLO|this|the|but)* (map|server|world|place|arena) is (big|large|huge) enough (for .{1,3}|TAIL|SEP)* $
^ (TAIL|SEP|HELLO|if|pls|lets|we|EVERY)* (you stop (and|then|SEP)? (i|ill)|stop (and|then) (i|ill)|both|we both) (will|can)? stop (too|TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|ok|YES|fine|SEP|see|look)* i (stop|stopped|have stopped|will stop) (shooting|now|already|TAIL|SEP)* $
^ (TAIL|SEP|HELLO|pls)* (i|ill|im|gonna|will)+ (cry|be sad) (TAIL|SEP|now|pls)* $
^ (omg|oh|SEP|NO)+ (you again|not (ME|you|him) again?) (TAIL|SEP|pls)* $
[attack 2]
^ (TAIL|SEP|HELLO|EVERY|all|lets)* push (now|together|forward|with ME|HIMO|EVERY|the .|TAIL|SEP)* $
^ (TAIL|SEP|HELLO|EVERY|all|lets|we)* (HARMAX|charge) (on|at) (NUM|my (mark|signal|command)|go|ME) (TAIL|SEP|NUM)* $
^ (TAIL|SEP|HELLO|EVERY|all|on my (mark|signal|command)|NUM)* (NUM|SEP|on my (mark|signal|command))+ (HARMAX|charge|push) (TAIL|SEP|now)* $
[provoke 2]
^ (TAIL|SEP|HELLO|LAUGH|no|NO)* (im|i am|i) (NEG|not) (scared|afraid|even scared) (at all|of (you|anyone|anything|noobs|nothing|ur .)|TAIL|SEP|LAUGH)* $
^ (TAIL|SEP|HELLO|LAUGH|pls|just|go)* do (it|something) (then|now|already|or .{1,2}|i dare you|TAIL|SEP|LAUGH)* $
^ (TAIL|SEP|HELLO|LAUGH)* i? (double)? dare (you|ya) (TAIL|SEP|LAUGH|to (!TEAMV|FOLLOW|join|play|help|be) .{1,3})* $
^ (TAIL|SEP|HELLO|LAUGH)* come (and)? try (ME|it|something)? (TAIL|SEP|LAUGH|then|if you (can|dare))* $
^ (TAIL|SEP|HELLO|LAUGH)* (you|ur) (are|just|such)* (a|an)? (big|little|such|small|total|crying)* (baby|child|nobody|nothing) (TAIL|SEP|LAUGH)* $
[team 2]
^ (TAIL|SEP|HELLO|pls)* i (CAN|will|could)+ HELP (you|if you want|withit|TAIL|SEP)* $
^ (TAIL|SEP|HELLO|come|you|be|are|stay)* (in|on) (myfriend|my side) (TAIL|SEP|pls|Q|now)* $
^ (TAIL|SEP|HELLO|you|ur|ru)* my (new|best|only|good|dear|own)* (FRIENDN|TEAMM|bodyguard|healer|guard) (TAIL|SEP|Q|now|forever)* $
[come 2]
^ (TAIL|SEP|HELLO|pls)* come (here)? SEP? (myfriend|FRIENDN|TEAMM|TEAMN) (TAIL|SEP|pls|here)* $
[peace 2]
^ (TAIL|SEP|HELLO|pls)* (it is|that is|they are|this is)? all? yours (TAIL|SEP|pls|friend)* $
^ (TAIL|SEP|HELLO|pls|ok|sorry)* (i|im|ill|we) (will|AX)? (go|going|back|backing|stay|staying|walk|walking|move|moving|turn|turning)+ (away|off|around|on my side|over here|back here) (from you|TAIL|SEP|pls|now)* $
^ (TAIL|SEP|HELLO|pls|sorry)* backing off (from you|TAIL|SEP|now)* $
^ (TAIL|SEP|HELLO|pls|ok)* (i|ill|we) ((already|would|will|accept)+ (lost|lose|defeat)|lose|(cant|couldnt|wont) (win|beat you)|have no chance) (anyway|already|TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|pls|ok)* (im|i am) defeated (TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO)* (you|ok you|youll) (already|would|will|just)* (win|won) (anyway|already|TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|it|that|NO)* wasnt (ME|my .) (TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|pls)* (you (stay|go|play|farm)? (there|over there|on ur side) (i|ME|and i|ill) (stay|go|play|farm)? (here|over here|on my side)|ur side my side|my side ur side) (TAIL|SEP|pls|ok)* $
^ (TAIL|SEP|HELLO|pls)* talk first (TAIL|SEP|pls|then .{1,2})* $
^ (TAIL|SEP|HELLO|pls)* (so|this is|it is|that is|a)* (unfair fight|(NUM vs NUM|2v1|3v1|1v2|1v3|4v1) (is|its)? (NEG|not) fair) (TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|pls|you|ur|are)* toostrong for (ME|us) (TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|pls)* (read|look at|see|check|look) my name (TAIL|SEP|pls|again)* $
[bye 2]
^ (TAIL|SEP|BYE|HELLO)* have a (PRAISEA|cool|fun)* (day|night|game|one|evening|time|weekend|life) (TAIL|SEP|BYE|all|EVERY)* $
[thanks 2]
^ (TAIL|SEP|HELLO)* (big|huge|many|lots of|much|a lot of|million)+ THX (TAIL|SEP|for .{1,4})* $
^ (TAIL|SEP|HELLO)* that (helped|helps|was (helpful|a big help|kind|nice of you)) (a lot|alot|ME|TAIL|SEP|so much)* $
[attack 2]
^ (TAIL|SEP|HELLO|pls)* (rush|charge|focus fire|open fire|new target) (TAIL|SEP|now)* $
[help 2]
^ (TAIL|SEP|HELLO|HELP|im|i am|i)* (almost|nearly|so|very)* LOW (hp|health)? (TAIL|SEP|pls|here)* HELP (TAIL|SEP|pls|here|HELP)* $
[keepup 2]
^ (TAIL|SEP|HELLO|you|ok|pls)* (lead|take (the|a)? lead|lead on|lead us|lead ME) (TAIL|SEP|pls|now|then|friend)* $
[leave 2]
^ (TAIL|SEP|HELLO|pls)* go (somewhere|elsewhere|anywhere|far) (else|far|away|TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|pls)* away (now|from here|TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|pls)* (NEG|no) (closer|so close|tooclose|come closer|near ME) (TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|this|is|it|a|that is)* ((my|our) (spot|place|area|zone|territory|land|farm|corner|turf|side|space|hood|island|room)|private|(private|personal) (area|spot|zone|property|place|farm)) (TAIL|SEP|pls|here|only|go|out)* $
^ (TAIL|SEP|HELLO|pls|i|need|want|some)* (alone|solo|me) time (TAIL|SEP|pls|now)* $
^ (TAIL|SEP|HELLO|you|ur|a|such|what|LAUGH)* (stalker|creep|creepy|weirdo) (TAIL|SEP|LAUGH|go|away)* $
[provoke 2]
^ (LAUGH|SEP|TAIL|HELLO|ha)* you? missed (ME|again|LAUGH|TAIL|SEP|noob)* $
^ (LAUGH|SEP|TAIL|HELLO|ur|you|im)* (my|fresh|free|easy|another|a|just)+ (food|lunch|dinner|meal|snack|breakfast|prey|victim|target) (LAUGH|TAIL|SEP)* $
^ (LAUGH|SEP|TAIL|HELLO|ur|you|are)* (dead meat|tasty|delicious|yummy) (LAUGH|TAIL|SEP)* $
^ (LAUGH|SEP|TAIL|HELLO)* (prepare (yourself|urself)|not you again|get mad|(im|i am)? hunting you) (LAUGH|TAIL|SEP|noob)* $
^ (LAUGH|SEP|TAIL|HELLO)* (im|i am) ur (theboss|king|master|god|owner|nightmare|doom) (LAUGH|TAIL|SEP|now|noob)* $
[team 2]
^ (TAIL|SEP|HELLO)* (just us (two|NUM)?|we are one|friend request|add (friend|ME|EVERY)|our (TEAMN|FRIENDN)) (TAIL|SEP|pls|Q|now)* $
[peace 2]
^ (TAIL|SEP|HELLO|im|i am)* (neutral|on neither side) (TAIL|SEP|Q)* $
^ (TAIL|SEP|HELLO|pls)* (i (submit|surrender|give in|bow (down)? (to you|before you)?)|begging you) (TAIL|SEP|pls|king|sir)* $
^ (TAIL|SEP|HELLO|pls)* (im|i am)? just (sitting|standing|waiting|resting|hiding|hanging|watching|looking|staying|living|existing) (here|around|out|there)* (TAIL|SEP|pls)* $
^ (TAIL|SEP|HELLO|pls)* (im|i am)? (way)? too low (level|lvl) (TAIL|SEP|pls|for (you|this))* $
^ (TAIL|SEP|HELLO|pls)* (i|you|ME)? (come|came) (in peace|peacefully) (TAIL|SEP|pls)* $
[help 2]
^ (HELP|SEP|HELLO)* (backup|healer|support|reinforcements) pls .{1,3} $
[peace 2]
^ (TAIL|SEP|HELLO)* i .{0,3} HARMA a (fly|bug) (TAIL|SEP)* $
[provoke 2]
^ (TAIL|SEP|HELLO|LAUGH)* did you (just|even|ever|really)* learn (how)? to (aim|play|shoot|drive|fight|HARMA) .{0,2} $
[provoke 2]
^ (TAIL|SEP|HELLO|LAUGH)* you (have|got) NUM (seconds|second|sec|min|minutes) (to .{1,3}|left|before .{1,4}|to live|TAIL|SEP)* $
[help 2]
^ (TAIL|HELLO|SEP|HELP|pls|guys)* (im|i am|we are) NEG gonna (make it|survive|live|last) (much longer|long|HELP|TAIL|SEP|here|like this)* $
[why 2]
^ (TAIL|HELLO|SEP|pls)* explain (urself|yourself) (TAIL|SEP|Q|now)* $
[help 2]
^ (TAIL|HELLO|SEP|HELP|pls)* i (cant|couldnt) (get out|escape) (of here|HELP|TAIL|SEP|pls)* $
[wait 2]
^ (TAIL|HELLO|SEP)* (you|ur) (going|moving|driving)? (toofast|(too|so|way too) (quick|speedy)) (for (me|us))? (wait|slow down|SEP|TAIL)* $
[bye 2]
^ (TAIL|HELLO|SEP|ok)* see (you|youall) (later|around|soon|next time|TAIL|SEP)* THX .{0,6} $
[team 2]
^ (TAIL|HELLO|SEP|pls)* keep up (FRIENDN|TAIL|SEP|pls)* $
[no 2]
^ (NO|SEP|sorry|TAIL)* i (will|AX)? pass (on (that|this|it))? (this time|TAIL|SEP|sorry|thx)* $
[move 2]
^ (TAIL|HELLO|SEP|pls|CAN|excuse ME|you|just)* let me (pass|through|by) (TAIL|SEP|pls|bro|here|Q)* $
[howareyou 2]
^ (HELLO|TAIL|SEP|you|EVERY)* (you|EVERY) (doing|feeling|having)? (ok|good|fine|happy|alright|fun) (TAIL|here|today)* Q $
[yes 2]
^ (YES|SEP)+ pls $
^ (TAIL|SEP|YES|LAUGH)* (obviously|for sure|you got it|with pleasure|that is right|as you wish) (TAIL|SEP|YES)* $
[no 2]
^ (NO|SEP|sorry|TAIL)* (no can do|(id|ill|i would) rather not|over my dead body|hard pass) (TAIL|SEP|sorry)* $
[laugh 2]
^ (LAUGH|SEP|HELLO)+ i cant breathe (LAUGH|SEP|TAIL)* $
[move 2]
^ (TAIL|HELLO|SEP|pls|you|CAN|a)* (go|step|move|get|scoot|slide) ((aside|over|a (bit|little)) )+(left|right|back|away|to the (left|right|side))? (TAIL|SEP|pls|bro)* $
[help 2]
^ (TAIL|SEP|and|help|HELLO)* i (almost|will|gonna|soon)* die (now|soon)* (help|come|TAIL|SEP)* $
[team 2]
^ (TAIL|SEP|HELLO)* (us|we|you withme|me withyou|i withyou) (FRIENDN|TEAMN|TEAMM) (TAIL|SEP)* Q? $
[yes 2]
^ (YES|SEP)+ i? (im|good|fine|ok|ready|down|in|SEP)+ $
[no 2]
^ (NO|SEP|sorry)+ i? (NEG|no) (want|wanna|like|need|time) (it|that|this|TAIL|SEP|thx|sorry)* $
[come 2]
^ (TAIL|HELLO)* you here (pls|quick|fast|ok|hurry|now)+ $
[provoke 2]
^ (TAIL|SEP)* i (get|catch|got) you (now|first|again|easy|soon|next|all day|LAUGH|noob)+ $
[no 2]
^ (NO|SEP)+ (LAUGH|SEP)+ $
[peace 2]
^ (HELLO|SEP)* (you (peaceful|hostile|dangerous)|we are (ok|fine) now) Q? (TAIL|SEP|bro)* $
[provoke 2]
^ (LAUGH|SEP|wow|TAIL)* that is (all you (got|have)|ur best) (TAIL|LAUGH|noob|SEP|Q)* $
[bye 2]
^ (HELLO|ok|TAIL|SEP|BYE|well|and|im|leaving|(i|we) gotta go)* see (youall|you) (EVERY|all|guys|TAIL|SEP|BYE)* $
[wait 2]
^ (HELLO|pls|TAIL)* (CAN|could|would) you .{0,1} (wait|stay|stop moving|hold on) (a|SEP|TAIL|here|there|still|bit|little|for|ME|sec|min)* Q? $
[no 2]
^ (NO|thx|SEP|sorry)+ (not interested|NEG interested) .{0,2} >
[provoke 2]
^ (HELLO|SEP|and)* time to (DIE|die|lose|respawn|cry|pay|suffer) .{0,2} Q? >
^ (HELLO|SEP|you|come|try|go)* (1v1|FIGHT|catch|beat|stop|GETV|HARMA|face|hit) ME if you (CAN|can|dare) .{0,2} >
[sorry 2]
^ (aaah|omg|oh|SEP)+ no? (so|very)? sorry (TAIL|SEP)* $
^ .{0,2} wrong (guy|tank|person|target|one|player|enemy) sorry .{0,1} $
^ (i|SEP|oh)* didnt (see|notice|recognize|know) (you|it was you|that was you|himp) (there|TAIL|SEP|at all)* $
^ (i|SEP|oh)* made a (big|bad|little)? mistake (TAIL|SEP)* $
[laugh 2]
^ (LAUGH|SEP|HELLO|that|is|was|so|TAIL)* ((good|nice|funny|great|bad|best) joke|hilarious|comedy) (LAUGH|SEP|TAIL)* $
[hello 2]
^ (im|HELLO|SEP)* back again (TAIL|EVERY|SEP)* $
[praise 2]
^ (wow|omg|whoo|SEP|HELLO)* so (big|huge|strong|fast|large|PRAISEA) (wow|omg|whoo|TAIL|SEP|LAUGH)* $
^ (TAIL|HELLO|SEP|wow)* (you rock|(good|nice) going) (TAIL|SEP|LAUGH|wow)* $
^ (im|i|big|ur|biggest|number|NUM|a|HELLO|SEP|of|always|been)* fan (of|ur|you|yours|bro|TAIL|SEP|here|LAUGH)* $
[doing 2]
^ (HELLO|you|ru|still)* FARMVG (HIMO|SOME|here)? Q (TAIL|LAUGH)* $
[why 2]
^ reason Q? $
[come 2]
^ (HELLO|TAIL|pls)* here (look|come|quick|fast|now|pls|TAIL|SEP|myfriend)+ $
[provoke 2]
^ (HELLO|LAUGH|ok|nice|good|SEP)* (try (again|harder)|keep trying|need a tissue) .{0,1} Q? >
[peace 2]
^ (HELLO|ok|fine|alright|SEP)* you (win|won) .{0,2} >
^ .{0,3} call it (equal|a draw|a day|quits|a truce) .{0,2} >
[provoke 2]
^ .{0,6} (is|are) mine now .{0,1} >
[stop 2]
^ (HELLO|ok|alright|TAIL|SEP|LAUGH|bro|pls)* (that is)? enough (is enough|of (this|that))? (now|SEP|pls|already|TAIL|bro)* $
^ (HELLO|ok|TAIL|SEP|pls)* STOPV (playing|messing|fooling|joking|goofing) around? .{0,1} >
[come 2]
^ (HELLO|pls|TAIL)* come (and|to)? say (HELLO|hi) .{0,2} >
[leave 2]
^ thx .{0,4} (now|but) (go|leave|go away) .{0,1} >
[why 2]
^ why (ru|did you|do you|you) .{0,1} (ignoring|ignore) ME .{0,2} Q? >
[praise 2]
^ (TAIL|HELLO|LAUGH|SEP|im|so|very|ok|wow|that|is|was)* (proud of you|not bad at all|i (like|love) you) (TAIL|LAUGH|SEP|bro|man|too|all|so much|NAME)* $
[leave 2]
^ unfollow .{0,2} >
[come 2]
^ (HELLO|pls)* (approach|here boy) .{0,1} >
[provoke 2]
^ (you|so)* (WANT|wanna|want) to? (die|dead) .{0,1} Q? >
[peace 2]
^ ru (HARMG|HARMOG|CHASEG|after|coming for|coming after) ME Q? >
[wait 2]
^ (a|one|just|only|give ME)* (sec|min|moment) (pls|SEP)* $
^ (afk|brb) (just|only|for)? (a|one) (sec|min|moment) (pls|SEP)* $
[laugh 2]
< im dead TAIL* >
[provoke 2]
^ .{2,8} (now|so|then) you? DIE >
[peace 2]
[bye 2]
< so long .{0,1} >
[howareyou 2]
< how _ you (holding up|been) .{0,2} >
[peace 2]
^ ru (really|seriously) (HARMG|gonna HARMA) .{1,4} >
[howareyou 2]
^ (how (is|was) (ur|the|everyones) (day|game|night|life|morning) .{0,3}|(TAIL|and|HELLO)* (whatsup|what is good|how (ru|you|is life|is it going|goes it|about you)|(ru|you) doing? (ok|good|fine|alright|well|great)|having fun|and you) (TAIL|VOC|myfriend|doing|feeling|there|withyou|and you|Q|bot)*|(TAIL|is)* (everything|EVERY) (ok|good|fine|alright)+) Q? $
[hello 2]
^ .{0,2} (good|nice|great|happy|glad) to (see|meet|have) you >
[areyoubot 2]
^ you .{0,2} (talk|act|sound|move|type|write|look) like a (real|BOTN) .{0,1} >
[keepup 2]
^ (im|ill|i) .{0,2} withyou (keep going|go|go on|lead) .{0,1} >
[hello 2]
^ HELLO+ (gang|squad|crew|fam|chat) (!Q) $
[peace 2]
^ time out time out >
[laugh 2]
^ dead >
[sorry 2]
[thanks 2]
^ good (looks|looking) out? .{0,1} >
[provoke 2]
^ bro thinks (he|him|himp) .{1,4} >
[come 2]
< (pull up (!then)|come (thru|through)|slide (thru|here|over here)) .{0,1} $
[areyoubot 2]
[peace 2]
< not ME SEP? not ME >
[provoke 2]
< ((can|do|did|could) you even (!breathe|exist) .{1,5}|not even close .{0,4}) Q? >
[come 2]
^ (HELLO|you|VOC|NAME)+ here (!Q) $
[areyoubot 2]
^ (!HIMP|we|ur) .{1,7} BOTN .{0,1} ru (one|real|human) Q? $
[team 2]
[help 2]
^ man down >
[question 2]
^ how (fast|quick) .{0,3} $
[team 2]
^ withyou Q? $
[keepup 2]
[provoke 2]
^ .{0,2} (say (BYE to (the|ur) .|HELLO to (the|ur) (respawn|death|grave|ground|floor|spawn|lobby|menu|bottom)) .{0,3}|where (is|are) (ur .|urfriend) now .{0,2}|who is _ (INSULTN|INSULTA|SCARE|boss|king|himp|laughing|theboss|crying|better|big|tough|pro|strong) now) >
[none]
^ .{0,1} there goes (!.{0,4} NOT HARMA) .{0,6} $
^ (!NEG) .{0,1} be (like that|that way) >
^ what a (question|life) >
[why 2]
^ (how could you|why you) >
[hello 2]
^ HELLO (NAME|and|SEP|TAIL)* NAME >
[again 2]
^ (what|huh|pardon|eh)+ Q? $
^ speak up >
[attack 2]
^ (fire|charge|attack)+ >
[praise 2]
< (whoo|wow|dang|omg) (ur|you are) so? (fast|quick|toofast|toostrong) >

[no 2]
< maybe (later|tomorrow|(next|another|some other|other) time) >

[peace 2]
< (pls (NO|dont|not)|(NO|dont) pls) (NO|dont|TAIL|aaah|more)* $
^ _ (rude|unfair|NEG fair|isnt fair) >
(pls|^ (NAME|EVERY)+) (dont|no) >
< (are we|we) (TAIL|cool|good|fine|chill)+ Q? $
< (you|ru|is himp|himp) (cool|chill|nice|peaceful|friendly|safe|kind|neutral) (TAIL|or not|guy|tank)* Q $
^ (aaah|omg|oh)+ (dont|NO) >
^ (wait|SEP|TAIL)+ (no|dont)+ (wait|no|dont|SEP)* >
^ (TAIL|whoo|ouch|ow)* easy (there|man|bro|now|tiger|dude|boy|guys|himp|friend|buddy|SEP)+ >
[peace 1]
< (pls|pretty|ouch|ow|dont|whoo)+ >
[leave 2]
^ (TAIL|ur|you|way|come)* tooclose >
< (stop|no|quit|enough) (chasing|stalking|FOLLOWG|hunting) >
^ be gone >
^ it isnt you .{0,1} it is ME >
< (lets|we)? (split|break|separate) up >
[leave 1]
[none]
^ go (right|left|up|down|straight|north|south|east|west|around) $
< who knows >
^ _ NEG (LAUGH|funny) >
^ (!what|who|where|which|how) . (is|was) _ .{0,1} (word|name|enough|all (HIMP|i|you) .{0,3}|boring|annoying) >
say hi to (HIMO|myfriend|EVERY) .{0,3}
^ it is what it is >
^ (what|how) (a day|a map|a boss|a mess|sad|weird|cute|random|strange|annoying|boring|rude|a game|a world|a life|cruel) >
< (whatever|MAYBE|depends|we will see|could be|might be) >
[leave 2]
< (pls|just|now|then|ok) _ go >
^ go (now|pls|yet|already)+ $
< you (CAN|gotta|better) (go|leave) >
^ away (withyou|from ME) >
[leave 1]
< (go|alone|away|off) >
[leave 2]
[wait 2]
^ (go|drive|move)? (slow|slower|slowly) >
^ you? stay >
^ (keep|stay|sit|hold|stand) still >
[team 2]
^ (friend|party|brothers|bros|fam|homies|partner|allies|friends|(FRIENDN|TEAMM) _) Q $
< shake+ >
< (youandme|(wanna|want) (join|play|link|roll)|join _ |(you|ru) (wanna|want) (join|play|in)) (TAIL|Q|together|withme|ME|up|or not)* $
[provoke 2]
^ NO you $
< HELLO (little|free|my)* (INSULTN|victim|lunch|dinner|snack|prey|food|target|xp) >
< (that was|it was|this is|was|too|so|way|such)+ (easy|slow|weak|bad|late|quick|short|boring) (so sad|TAIL|for .{1,2}|INSULTN|to .{1,2})* $
< is that _ (all|it|best) .{0,3} $
^ (that is|is that|that|this is)+ (it|all) (you .{1,2}|huh)? Q $
^ BOTN LAUGH+ $
< i? (got|have|found|have got) you (now|LAUGH|INSULTN)+ $
^ now i have you >
^ (last|final) (chance|warning|words) Q? >
^ say (pls|sorry|please|uncle|mercy) >
^ and Q $
^ (!LAUGH) < (nice|good|great) try (INSULTN|little .|but .{1,3}|BRO|TAIL)* $
^ (TEAMN|TEAMV|PEACEN|FRIENDN) ((withyou|SEP|Q|TAIL)* (NO|noway|NEG)+|(withyou|SEP)* Q SEP? LAUGH+) >
< youandme (right now|right here) (lets|see|comeon|noob|Q|SEP)* $
^ first (time|day|game) (playing|here|in this .)* Q $
< (look|how|so|such|a|what|ur|you|are|the)+ (small|tiny|little|cute) (TANKN|you|are|ur|TAIL)* $
^ (ez|easy|next|big|pew|yum|yummy|nom)+ (gg|game|clap|l|win|pew)* >
< so what (SEP|Q|LAUGH)* $
< it is on >
^ well well+ >
< (angry|l|ratio)+ >
[howareyou 2]
^ (you alive|alright|doing good|doing ok|ok) Q $
^ (you|ru|so|HELLO)* feeling (ok|good|better|well|fine|alright) .{0,1} Q? $
< (good|fine|ok|great|well|alright) (TAIL|SEP|thx|and|how about|what about)* you Q? $
[doing 2]
^ afk Q $
< (what (now|next|then|is next)|(now|then|next) what) (TAIL|boss|theboss|then)* $
[hello 2]
^ FILL* (HELLO+ (HELLO|TAIL|there|neighbor|bots|world|FRIENDN|back|you|to|stranger|chat|little|tank|new|him|himp)* $|(im|we|its) (back|me) >)
^ (gm|good (evening|afternoon|day)|welcome) .{0,2} $
< (gl|glhf|hf|good luck|have fun)+ >
^ (TAIL|HELLO|guess who)* (it is|its|is) (me|back) >
^ nice to? (meet|meeting|see|seeing) .{1,2} $
< HELLO (TAIL|HELLO)* i? didnt (see|notice) you >
[praise 2]
^ w (TANKN|TEAMM|bot|friend|myfriend|PRAISEN) $
[laugh 2]
^ (TAIL|gooo|lets|and)* (LAUGH|JOY) (TAIL|JOY|stop|dont|stop it)* $
< (playing|messing|trolling|rip|oof|f) >
^ (ur HARMG me|(TAIL|i|im|ur)* (dead|dying|crying|died|screaming)) LAUGH+ $
^ (phew|TAIL|that was)* close >
^ LAUGH+ (nice|good) (try|one) $
^ (JOY|TAIL|i)* finally .{1,7} (JOY|lets go)+ $
[yes 2]
< (YES|i do|i (agree|accept|understand|approve)|good idea|i like (that|the|ur) (idea|plan)|perfect|why not|say less|real yes|NUM percent|by ME|sounds good|im (down|in)|got it|lets do it|right|i am|(fine|ok|good|cool|works|deal) withme|(cool|good|nice|great|fine) lets (do it|do this|go)) (YES|TAIL|and|then|it is|go|do it|lets do it|good|i do|cool|i want|i am|im (down|in)|why not|we can|you can|it|sounds good|idea|for sure|of course|got it)* $
^ aye+ $
[stop 2]
< no more >
[attack 2]
[no 2]
< (YES|hell|god) (not|no) >
< (NO|SEP)+ (you go (ahead|first)?|(that|it|this)? (is|sounds)? (too|a)? (bad|dumb|terrible|horrible|risky|dangerous|weird) idea?) >
^ (NO|i|already|just|SEP|sorry|bro)* (said no|STOPV asking|dont think so|doubt it) (NO|TAIL|SEP|bro)* $
^ (NO|SEP|sorry)* i? NEG (need|want) (it|that|this|any|one|anything) (TAIL|SEP|thx|sorry)* $
< (NO|noway|notnow) (NO|TAIL|thx|sorry|way|chance|need|you|im (good|fine|busy|ok)|notnow|maybe later|later|not really|for now|i (cant|wont|refuse)|deal)* $
[again 2]
^ (TAIL|sorry|excuse ME|say|wait)* (what|huh|pardon|eh|repeat|come again|say again) >
^ Q+ $
^ (sorry|excuse ME|hmm|hm|ha|again|come again) Q $
< (speak|talk|type|write|use) (english|clearly|normal|slower|properly|clear) >
[why 2]
< (why (TAIL|then|ME|always|not|god|Q|why|that)*|how come TAIL*|y Q?) $
[praise 2]
^ (!is|are|was|.{0,2} be |stay|keep|.{1,9} Q) _ (PRAISEA|GG|well (played|done)|good job|not bad) (TAIL|PRAISEN|PRAISEA|GG|TANKN|stuff|himp|him|and|a|that|is|on|bot)* $
^ FILL* (wow|holy .|dang|no way|hats off|good boy) (TAIL|to you|bot)* $
< (pretty? good for (a|an) BOTN|praise|sweet) >
[sorry 2]
< (SORRY|mybad|pardon ME) (TAIL|SORRY|for that|about that|myfriend|mybad|dont be mad|it was _ (accident|mistake))* $
[thanks 2]
< THX (TAIL|much|a|lot|you|kind .|myfriend|bunch|love|for (that|this|it|everything|the help|HELPG))* $
[bye 2]
< (BYE|peace out|see (you|NAME)|later|take care|catch you later|till next time|next time then) (TAIL|friends|BYE|later|then|tomorrow|soon|around|next time|have fun|for now|take care|im done|cruel world)* $
^ (bi|by|bey|bai) >
^ (good|night|TAIL)+ night .{0,1} $
< (myfriend|KIN) SAYT .{0,4} (bed time|go|bye|dinner|sleep|off|homework|eat|stop|bed) >
[you 2]
[all 2]
[nobody 2]
< (nvm|forget (it|that|about it|what i said)|it? (doesnt|dont) matter|not important|(its|it was) nothing|not _ you) >
[name 2]
< NAME >
`;

export const WHO = `
[nobody 2]
^ (YNW|YES|talking|speaking|was|im|SEP|sorry|no)* (to|with)? (myfriend|my (KIN|cat|dog|friend|teacher)|KIN) .{0,4} $
[you 2]
^ (HIMP|the|one|whoever|who|guy|bot)* (reading|reads|answering|asking|typing|talking|speaking) (this|that|to ME|my .|it|now)* $
^ you SEP? (young|old|my|the|there|over|in|on|near|behind|little|big|right|left|closest|COLOR|SIZE|man|guy|one)+ .{0,2} $
[all 2]
^ (YES|to|SEP)* (EVERY|all) (near|around|close|by|here|withme|bots|tanks|you|ME|to|of)+ $
[nobody 2]
^ (YES|to|SEP|i)* (dont|NEG|doesnt) (care|matter|mind) .{0,1} $
^ (nobody|noone) (in|really|special|particular|important)+ $
[you 2]
^ YES? (im|i was|i am) (asking|talking|speaking) (to|with|at)? you .{0,1} $
[you 2]
^ (YNW|YES|talking|talk|speaking|speak|over|who|my|left|side|looking|only|bot|mr|there|NUM|bots)* (you|ur|yourself|withme|withyou|himp|you with .{1,4}|the (one|bot|NUM|COLOR|SIZE)|closest|nearest|nobody else|who else) (YNW|YES|talking|talk|speaking|speak|one|himp|bot|there|withme|withyou|infront|over|who|nobody|else|my|left|side|closest|nearest|asking|asked|looking|silly|mr|robot|only|NUM|TANKN|COLOR|SIZE|. (tank|one|guy|bot))* $
[all 2]
^ (YNW|YES|talking|whole)* (EVERY|SOME|team|server|who|any) (of you|YNW|SOME|who|listens|hears|hear|can|near|wants|there|server|map|team|NUM|tanks|bots)* $
[nobody 2]
^ (YNW|YES|no|not|talking|thinking|speaking)* (nobody|none|nothing|nvm|forget|(not|didnt mean|dont mean|wasnt talking|not talking) _ (you|ur)|(himp|him|EVERY|NAME) not you|myself|solo|himp|him|someoneelse|myfriend|ignore|(doesnt|dont|not) (matter|important|worry|mind)|none? of? ur business|wrong|mistake|mybad|thinking) (YNW|himp|someoneelse|myfriend|myself|solo|loud|out|person|important|none|business|sorry|else|nobody|not|nothing|talking|talk|thinking|loudly)* $
[name 2]
^ (YNW|YES|talking|speaking|one|called|named|himp|NAME|guy|player|sorry|no)* NAME (TAIL|and|NAME|Q|guy|player|the|one|ofc|him|himp|tank|not you|you|i mean|is who|i meant)* $
`;

export const YN = `
[no 2]
^ .{0,2} how about (no|not|never|NO) .{0,2} $
^ (i|we) (already)? (have|got|has) (a|an|enough|many|my|some|too many)* (friends|friend|FRIENDN|TEAMN|TEAMM) .{0,2} $
^ (i|im|ill|we) .{0,2} (work|play|fly|go|ride|fight|prefer|travel|hunt|farm|better|roll|live|stay|rather) .{0,2} (alone|solo) .{0,2} $
[yes 2]
< (go (ahead|for it|on)|sounds .{0,1} (good|great|fun|nice|cool|PRAISEA)|be my guest|lets do (it|this)|fine by ME|works for ME) .{0,2} >
[yes 2]
^ (TAIL|SEP|YES|LAUGH)* (i (guess|think|suppose) so|if you (want|wish|say so|like|must)) (TAIL|SEP|YES)* $
[yes 2]
^ (hell|god)+ YES $
< im ready .{0,2} >
[no 2]
< (not withyou|forget (it|that)|(would|ill)? rather .{0,2} (alone|solo|by .)|no is no|no means no) .{0,1} >
(in ur dreams|dream on|not in a .{1,2} (years|year)|(have|gotta|must) .? say no|ask (someoneelse|SOME|EVERY))
[no 2]
< im (good|fine|ok|cool) >
[hello 2]
< HELLO+ $
[none]
[no 2]
^ (mo|bo|ni|n) $
^ and $
[yes 2]
< (why not|noproblem|i? (dont|wouldnt) mind|not a problem|cant wait|i (guess|think so|suppose|believe so|would love to)|with pleasure|always|you know it) (TAIL|YES|if you .{0,1}|do it|lets go)* $
^ (YNW|YES|AFF|SEP)* (YES|AFF|y|NUM percent|it is|we are|i do|you got it|that is it|duh|si|you bet|say less|pls) (YNW|YES|AFF|SEP|ask away)* $
[no 2]
^ (YNW|NO|NEG|AFF|sorry|thx)* (NO|NEG|pass|busy|later|wrong|refuse|incorrect|disagree|decline|another time|next time|something else|notnow|noway|rather not|why should|nobody) (YNW|NO|NEG|AFF|sorry|thx|chance|interested|time|later|sure|should|happening)* $
`;

export const LEAD = '^ (SEP|NAME|HELLO|and|but|then|sorry|wait|EVERY|yes|no|or|tell ME)*';
export const ASKING = '^ (what|who|where|how (!about)|which|whose|when (is|are|was|do|does|did|will|can)|(does|did|was|were|is|has|are|why) (HIMP|EVERY|SOME|THING|FOENS|the|this|that|there|my|people|NAME|a|i|do|did|does|is|TANKN|bots)|(CAN|do|should) (the|bots|tanks|HIMP|i (!FOLLOW|FOLLOWG|come|join|be|TOGO|trust|help|have you)))';

export const RULES = `
[peace 2 @92]
you (take|go|get|have|stay)* (the)? (left|right|top|bottom|up|down|north|south|east|west) .{0,1} (i|im|ill|me) (take|go|get|have|stay)* (the)? (left|right|top|bottom|up|down|north|south|east|west) .{0,1} (NO|NOT|dont|without) .{0,2} (FIGHT|FIGHTN|FIGHTG|WARN|HARMN|HARMAX) .{0,2}
[peace 2]
you (AX|get|just|only|win|earn|gain|have)+ .{0,3} (xp|points|score|nothing|levels|level) (for|from|by|if|when) .{0,2} (HARMA|HARMG|HARMX|HARMN) (ME|noob|new .|my .)
(im|i am) .{0,2} (such)? (a|an) (INSULTN|INSULTA|noob|baby|begginer) .{0,3} (NEG|not|NOT|no|isnt|never) .{0,2} (fun|worth|fair|nice|cool|point|reason) .{0,2} (HARMA|HARMG|HARMX) ME
(NOT|NEG|not|no|isnt|never|where is|wheres) .{0,2} (fun|worth|point|reason|honor|glory) .{0,2} (to|in|of|for|it)* (HARMA|HARMG|HARMX|FIGHT|FIGHTG) (ME|noob|new .|my .)
HARMA ME (again|once more|more|one more time)? (and|then|SEP)* (i|im|ill|my) .{0,2} (CRYV|cry|die|dead|quit|leave|lose|sad|KIN|uninstall|gone) .{0,2}
i (dont|NEG|no|not) (WANT|need|like) (you|ur) .{0,1} (dead|gone|hurt|HARMD|destroyed|die) .{0,1}
(i|we|ME|im) (not|no|NEG|NOT) (WANT|like|need|here for|looking for|into) .{0,1} (WARN|FIGHTN|war|trouble|fights|drama|beef)
(im|i am|ME) _ (good|nice|kind|peaceful) (people|person|player|guy|boy|girl|HIMP) (!.{0,2} (TEAMV|TEAMN|FOLLOW|HARMA|join|withme|come|HELP|you|ur)) .{0,3} >
leave (noob|new .|EVERY|people|SOME) (alone|be|in peace) .{0,1} >
(NO|dont|not|no) (dead|die|death|bad) ME .{0,1} >
^ (pls|SEP|TAIL)* not (the|my|in the)* (face|head|hair|eyes|tank) .{0,2} >
< (NOT|not|dont) ME .{0,1} (HIMO|HIMP|someoneelse|EVERY|NAME|the other .) .{0,2} >
(i|ill|im) (would)? rather (not|NOT|NEG) .{0,1} (be|get|die|FIGHT|HARMA|HARMD|lose) .{0,3}
(CAN|could|will|would|pls)? you? spare (a|an|my|the|this)+ .{1,3}
(turn|switch) (off|down) (ur|the|that)* (autofire|auto .|GUNS|shooting|fire|weapons) .{0,6}
^ (notnow|not today|not now|not again|not yet) .{0,1} (pls|i|im) .{1,6} >
(PEACEN|no FIGHTN) (until|till|while|before|as long as) .{1,6}
^ (pls|SEP|HELLO)* (nobody|noone) (HARMA|FIGHT|CHASE|FOLLOW|touch) (ME|pls|here|SEP|im|i|anyone|eachother) .{0,4} >
(i|we) (LIVE|grow|FARMV|level|eat|play|farm) .{0,2} (and|SEP)? you (LIVE|grow|FARMV|level|eat|play|farm) .{0,2} >
< (NO|NAME|pls|SEP)+ (dont|pls dont) >
why .{4,9} (stop|dont) >
[peace 2 @96]
(HARMA|CHASE|go for|go after|go get|get|target|FIGHT|FOLLOW) (HIMO|HIMP|NAME|theboss|someoneelse) .{0,2} (im|i am|my tank is) .{0,1} (nothing|nobody|worthless|SIZE|small|tiny|LOW|weak|noob|useless|new|no threat|harmless|just .)
[none]
(HIMO|HIMP|NAME|that) (is|was)? (with)? (myfriend|urfriend|FRIENDN|TEAMM|friendly|ours|good|nice|cool|with us|withme|my .) .{0,2} (dont|NEG|stop) (HARMAX|FIGHT|FIGHTG) .{0,2}
[why 2 @91]
why .{0,4} (HARMAX|HARMD|HARMOD|HARMX|FIGHT|FIGHTG|CHASE|CHASEG) (ME|my .) .{0,2} (we|im|i|were|ur|ru) .{0,3} (TEAMN|TEAMM|FRIENDN|friends|urfriend|myfriend|same .)
[why 2]
why .{0,3} (you|ur|ru) .{0,2} (come|coming|go|going) (for|at|after) (ME|my .) .{0,2} >
you (HARMD|HARMOD|HARMA) (ME|my .) (for no|for nothing|without|and i did nothing|but i did nothing|when i .) .{0,3}
^ (but|and|SEP)* i thought (we|you|ur) (were|was|had|are)? .{0,1} (friends|FRIENDN|TEAMN|TEAMM|PEACEN|myfriend|friendly) .{0,1} Q? >
^ (but|and|SEP)* we (were|had) (a|good|best)* (friends|FRIENDN|PEACEN|deal) .{0,1} Q? >
(may|can|could|CAN)? i ask why .{1,6}
[team 2]
(i|we|ME) (NEG|dont|no|not) (WANT|like|let|need) (you|ur) .{0,1} (go|leave|leaving|quit|disappear|lost) .{0,1} >
(i|we|ill) (wont|NEG|never|AX)+ (leave|abandon|ditch|forget|lose) (you|ur .) (behind|alone|hanging|here|there|to die|like that)+
(i|we|ill) (wont|NEG|never|AX)+ let (ANYONE|SOME|HIMO|HIMP|EVERY|nobody|people) .{0,1} (HARMAX|touch|GETV|FIGHT|come near|near|CHASE|bother|mess with) (you|ur .)
(ru|you) withme or (against ME|NOT|no|what|with .{1,2}|against)
(nice|cool|friendly|strong|smart|fun|PRAISEA|kind) .{0,1} (TEAMN|TEAMV|friends|TEAMM|FRIENDN) (up)? Q? >
(SORRY|sorry|earlier|before|again|new|bored|alone|solo|here) .{0,1} (wanna|lets|want)? (TEAMN|TEAMV|friends|FRIENDN) (up)? Q >
(how (ru|you|are you)|sup|what is up|wyd) .{0,3} (wanna|lets|CAN we) (TEAMV|TEAMN|be FRIENDN|play|join|FARMV|be friends) .{0,3}
((may|can|could|CAN) i)? (offer|propose|suggest|form|make|accept|join) .{0,3} (alliance|partnership|TEAMN|friendship|pact|squad) .{0,1} (SEP .{1,2})? Q? >
^ (a|any|need|want|my|looking for|be my)* (FARMV|FARMVG|farm|farming|hunting|boss|play|duo|battle|travel) (FRIENDN|TEAMM|buddy|partner|friend|buddies|partners) Q? >
(need|needs|want|wants|looking for|missing) .{1,4} (you|ru|ur) (in|down|interested|up for it|ready) .{0,1} >
^ (you|do you)? need (a|some|any)* (hand|help|backup|healing|protection|friend|company|partner|bodyguard|cover) Q >
(on|join|with) (ur|your) (side|team|squad|crew|party) .{0,1} >
(wanna|want to|CAN you|will you|you|please) .{0,1} (replace|be the new|take his place|fill in for) .{1,3}
lets (be|become|rule|own|take over|control|conquer|dominate) (!honest|real|serious|fair|FIGHTN|enemies|clear|careful) .{1,5} >
(i|ill|im|let ME) (HARMA|FIGHT|distract|push|block|bait|CHASE|tank) (HIMO|HIMP|EVERY|people|you)? (and|SEP)? (you|ur|ya) (HELP|heal|cover|GUARD|support|loot|FARMV|follow) (!ME) .{0,2}
[team 2 f]
(dont|NEG|stop) (TEAMV|TEAMN|FOLLOW|trust|HELP|listen|go|join|play) .{0,1} (HIMO|HIMP|EVERY|SOME|NAME) .{0,1} (TEAMV|TEAMN|FOLLOW|come|join|trust|HELP|go|be|stay|play) (ME|withme) .{0,2}
(lets|we (should|gotta|need to|must|have to|CAN)|come lets) (AX)* (get|go|run|move|drive|fly|walk|escape|stay) .{0,1} (AWAYW|out|off|away) .{0,1} (of|from)? .{0,2} >
(wanna|lets|CAN we|we CAN|we could|we should) .{0,1} (FARMV|FARMVG|play|playing|hunt|hunting|level|leveling|go|walk|hang|travel|explore|LIVE|RUNV|fly|ride|move) .{0,2} (together|withme|as a TEAMN|as TEAMN|both of us|youandme|side by side) .{0,1} Q? >
stay (in|inside|behind|near|by|next to|under|around|close to|within) (my .{1,2}|ME|us) .{0,4}
(dont|NEG|never) (fall|get|stay|lag) (behind|too far|lost|left behind) .{0,2} >
(go|move|turn|walk|run|follow|be|stay|drive) (where|wherever|everywhere) i (go|am|move|walk|run|turn|be|drive|went|AX) .{0,1} >
keep (ME|a|an|us|my .|this) .{0,3} company .{0,1}
[team 1]
^ (and|SEP|ok)* (tryna|try) (to)? keep up (withme)? >
(you|ur|ru) .{0,1} (alone|solo) .{0,1} (im|i|ME) .{0,2} (alone|solo|too) .{0,2} >
[provoke 2]
^ (run|surrender|obey|hide) or (DIE|dead|ur dead|ill .{1,3}|i .{1,3}) .{0,2} >
(never|NEG|wont|not) .{0,3} (with|withyou) (a|an)? (INSULTN|noob|INSULTA .) .{0,3} >
(ANYONE|SOME|who|EVERY|you|nobody|ru|ur) .{0,2} (brave|tough|strong|crazy|dumb|good|skilled|bold|man) enough .{0,5}
(dont|never|NEG) (think|believe|forget|expect|assume) .{0,2} (i|im|we) (wont|cant|NEG|scared|weak|afraid|LOW|easy|a .) .{0,3} >
PEACEN SEP? (i|im|ill|we) (AX|really)* (HARMA|HARMG|FIGHT) (you|EVERY|ur .) .{0,2} >
(ill|i|we|im) (AX)* (turn|make|smash|break|cut|chop|grind|blend) you (into|to|in|up) .{1,4}
(no way|not a chance|NEG|never|wont) .{0,2} (let|letting|allow) you (LIVE|live|escape|win|run|get away|survive|FARMV|rest|breathe) .{0,2}
my (GUNS|drones|traps|bullets|minions|rockets|missiles|swarm|triangles|squares) (is|are) (hungry|thirsty|ready|coming|waiting|loaded|bored) .{0,3}
(sorry|SORRY|nothing personal|no offense|SEP)+ i (gotta|AX|have|need|must) (HARMA|FIGHT|destroy) you .{0,3} >
(find|found|get|got|buy|bought|take|took) (it|that|this|ur .) (in|from|at|out of|on) .{1,3} (trash|garbage|bin|dump|toilet|junk) .{0,2}
nice (tank|shot|try|name|build|skin) .{0,2} (did|do|ru) you (find|get|buy|make|win|steal) it .{1,4}
(hide|hiding|camp|camping|cowering|sit|sitting) (behind|in|under|inside|with) (ur|your) .{1,4}
(ur|you) (HIMP|the one|one|the next one|next|the target)+ (i|im|ill) .{0,2} (HARMA|HARMG|FIGHT|GETV) .{0,2} >
[leave 2]
^ (NOT|not|no) here .{0,1} (my|ME|this is my) (place|land|area|zone|farm|home|turf|.) >
you .{0,1} (SCARE|scaring|scary|scared) .{0,2} (pls|just|now|so)* (go|leave|get away|go away) .{0,2} >
(ur|you|ru) (NEG|not|cant|wont|NOT) (AX)* (come|coming|go|going|FOLLOW|FOLLOWG|join|joining|allowed|invited|welcome|playing|play) (withme|with us|us|here|along|anymore|in our .) .{0,1}
< (NO|no|not|NEG|dont|stop) (CHASE|CHASEG|FOLLOW|FOLLOWG|hunt|hunting) (ME|pls|anymore|ok)* >
leave (this|my|our|the|these) (land|place|area|spot|corner|zone|territory|side|map|base|nest|room|server|kingdom|farm) .{0,3}
(how many times|i said|i told you|for the last time|told you|SAYT you|i say|again|gotta say|have to say) .{0,4} (go away|leave|get out|leave ME alone|stop FOLLOWG|get lost|get away) .{0,2} >
^ (oh|its|it is|no|SEP)* (not)? you again .{0,1} (go|leave|away|get|get lost|go away) .{0,2} >
why (ru|are you|you) (here|around|withme|behind .|near ME) Q? >
^ (HELLO|SEP|pls)* EVERY (get|go|stay|keep|back|move|stand|drive|run) (away|back|off|out|lost) .{0,3} >
[keepup 2]
dont (stop|slow down|wait|worry|turn) .{0,2} (im|i|ill) (FOLLOWG|FOLLOW|coming|right behind|behind|AX) .{0,2}
(mind|ok|cool|fine|CAN|is it ok|you mind|does it bother you)* if i (hang|stay|stick|tag|walk|ride|come|sit|chill|join|go) (around|along|withyou|here|near you|close|by you|you|behind you)* Q? >
[help 2]
(!NAME) (HIMO|HIMP|EVERY|SOME|FOENS|people) (is|are|AX|all|both)* (come|coming|go|going|hunting) (for|at|after) ME .{0,3}
NAME (is|are|keeps|AX)+ (come|coming|going|hunting) (for|at|after) ME .{0,3}
get ME (out|away|off) (of|from)? .{0,3} >
where ru .{0,2} (HIMO|HIMP|EVERY|people|NAME|im|i) (is|are|AX)* (HARMG|HARMX|HARMA|HARMD|CHASEG|after|on|being|dying|getting|need) .{1,4}
(just|gonna|you|going to|stand there and|AX)+ watch ME (die|get .|suffer|lose|burn|fight alone) .{0,2} Q? >
[attack 2]
(you)? (MISSED|almost got|nearly got|almost had) (HIMO|HIMP|it|that) .{0,2} (HARMA|try|again|hit) .{0,2} >
(see|look at|you see|there is|look) .{0,1} (HIMO|HIMP|it) .{0,1} Q? (lets|we CAN|we should) (GETV|get|HARMA|CHASE|FIGHT|go for) (HIMO|HIMP|it|that) .{0,2}
(dont|never) (stop|quit) (HARMAX|FIGHTG|CHASEG) (HIMO|HIMP|it|that|NAME|theboss) .{0,2} >
(FOLLOW|CHASE|go to|find|GETV|get|surround) (HIMO|HIMP|NAME) (and|then|SEP)+ (HARMA|FIGHT|GETV|get|finish) (HIMO|HIMP|it|that) .{0,2}
HIMO (is|AX)* (running|escaping|RUNV|RUNVG|getting away|fleeing|going away|leaving|low|alone) .{0,2} dont let (HIMO|HIMP) .{0,2} >
HIMO is (all|now)* (yours|urs|ur .) .{0,2} >
HIMO is .{0,1} (alone|LOW|weak|stuck|trapped|distracted|busy|one shot|almost dead|afk) .{0,2} (go|now|GETV|get|attack|finish)+ (HIMO|it)? >
HIMP (HARMA|GETV|get|FIGHT|finish) (HIMO|HIMP|it) .{0,1} >
[move 2]
(im|we|i|you|ur) .{0,1} stuck .{0,3} (go|move|back|get|drive|turn) (back|away|off|left|right|up|down|a|forward|up a) .{0,3} >
[come 2 f]
(pull|roll|show|come|drive) up (to (ME|us|my .{1,2})|here|next to ME|withme|on ME|to my side) .{0,1}
[praise 2]
(stop|quit) (being|playing) (so|too)* (PRAISEA|good|pro|strong) .{0,2} >
you (HARMD|HARMOD|killed|drive|play|move|aim|shoot|fly|dodge|FARMV|level|grow|did|steer|turn) .{0,3} (toofast|fast|smooth|quick|quickly|well|clean|nicely|easily|like a (pro|boss|king|champ|legend)) .{0,2} >
[laugh 2]
(gave|give|giving|got) ME a heart attack .{0,2}
[howareyou 2]
how are we .{0,2} (SEP .{1,2})? Q? >
[doing 2]
^ (and|so|SEP)* (ru|you) (AX|going|heading|moving|walking|driving|on ur way|going to|up)+ (to|toward|for|into|at|the)* (HIMP|theboss|THING|middle|center|mid|boss|base|portal|corner|left|right|top|bottom|there) Q? >
you (go|going|run|head|heading|drive|move|walk|fly) (where|wher) Q? >
^ (heading|going|off|on ur way|moving|headed) (to|toward|for|into)+ .{1,3} Q >
[areyoubot 2]
(im|i am) .{0,1} (real|human|BOTN|alive) .{0,1} (ru|are you|and you|what about you|how about you|you) (BOTN|real|human|too)* Q? >
[sorry 2]
i do (SORRY|apologize|apologise) .{0,3}
[question 2 @73]
excuse ME SEP? (how|what|where|which|who|when|why) .{1,8} Q? >
[none]
(tomorrow|yesterday|next|last|soon|was|on) .{0,3} (my|his|her) birthday .{0,2}
(yesterday|once|earlier|last .|long ago|before|one time|in my last life) .{0,1} i (was|had|played|got|were|been) .{1,4}
myfriend (wont|NEG|always|never|keeps|doesnt) .{0,1} (stop|quit|let|listen|leave|go|shut) .{0,4} >
im (typing|writing|playing|reading) (this|that|it)? (with|on|from|a|very|slow|fast|in|using) .{1,5}
[areyoubot 2]
(you|ur) (must be|gotta be|have to be|sure ur) (a|an)? BOTN
[provoke 2]
ur (clearly|obviously|definitely|only|totally|probably|such) (a|an)? BOTN

[question 2 @85]
why (did|do|are|ru|would|is|you)* (FOLLOWG|CHASEG|FOLLOW|CHASE) (him|HIMP|them) >
why (didnt you|did you NEG) (HELP|HELPG|wait|come|answer|talk|say|tell) (ME|us|for ME|anything|something|back|him)? >
[doing 2 @85]
why (dont you|arent you|ru NEG|you NEG) (move|moving|shoot|shooting) >
[team 2f @85]
why (arent you|ru NEG|you NEG|did you stop|you stop|you stopped|did you NEG) (FOLLOWG|FOLLOW) ME >

[peace 2]
(dont|NEG) do ME (like that|like this|dirty|wrong)

[peace 2 @91]
we NEG (AX|to|need|have|be)* (FIGHT|HARMA|enemies) (!.{0,3} (FRIENDN|TEAMN|TEAMM|friends))
[peace 2 @83]
(FIGHT|HARMA|HARMX|pick on|bother|find|target) (SOME|someoneelse|people|a tank) (who|that) (CAN|is|likes|like|wants|want|AX) .{0,3}
i (AX|have|got|stand|dont)* (no|a|any)* chance (against|vs|withyou|to win|to live)
[provoke 2]
i? (AX)* (HARMA|find|get|FOLLOW|CHASE|hunt) you .{0,2} (wherever|where|everywhere|anywhere) you (go|hide|run|are)
(dont|NEG) need .{1,3} to (HARMA|beat|win|destroy|FIGHT) .{0,4}
[none 0]
(him|HIMP|myfriend|SOME) (is|are|AX|wants to)* join (the|this|later|game|server|soon|tomorrow)+

[provoke 2]
(lets|ill) see (how .{1,2} (you|ur|ru)|if you (CAN|AX))
(respect|fear|worship) ME >
FIGHT like (a|an|my|ur)? .
(i|we) (choose|chose|pick|prefer) (war|violence|FIGHTN)
bites the dust

[peace 2 @83]
(i|ill|we|im) .{0,3} leave you (alone|be|in peace)
(FIGHT|HARMA|FIGHTG|HARMG) .{0,3} (later|another time|another day|tomorrow|next time|when (im|i) .{1,3})
(not|NOT|no) (the|a)? (right|good)? time (to|for) (a)? (FIGHT|FIGHTG|FIGHTN|HARMA|war)
(minute|minutes|second|seconds|wait) .{0,2} then (we|you|i|lets) (can)? (FIGHT|HARMA)
between us >
[peace 2]
my GUNS (is|are) (away|off|back|down|asleep|in)
(sent|called|took|pulled|put) my GUNS (away|back|off|down)
i (AX|have|got)* no GUNS (out)?
(i|ill|we|im) (AX)* NEG .{0,1} (come|go|get|be) (near|close|closer|around) (to)? you
(i|ill|im|we) (AX|will)* (go|going|move|moving|farm|FARMVG) (somewhere else|elsewhere|to another .|away from you|some other .)
im NOT (a|an|any|your|ur)* (hostile|aggressive|dangerous|evil|mean|threat|danger|killer|attacker|hunter|fighter)
im (NOT)? doing (nothing|anything)
im NOT (on|in|part of|from) (him|the|that|HIMP|COLOR)+ (TEAMN|group|side|gang)
i was (HARMG|aiming|FIGHTG|CHASEG) .{0,2} (him|HIMP|FOOD|theboss|NAME)
(NOT|wasnt|werent) my (bullet|GUNS|shots)
(what if|how about) we (FARMV|chill|relax|share|live|stop|dont .)

[none 0]
(him|HIMP|SOME) (AX|NEG|never|always|already)* (want|wants|wanted|made|make|makes|got|had|have|has) (to|a|no|any)* PEACEN
(him|HIMP) (AX|NEG|never|always)* (know|knows|knew) (how|what|where|who|why|about) .{1,4}
(him|HIMP|SOME) (AX|NEG|CANTV|never)+ (see|hear|find|reach|hit|sees|hears) (ME|you|us) (here|there|from .{1,2})*

[peace 2 @83]
STOPV (SEP)? (im|i am) (almost|nearly|about|to be|gonna)* (dying|dead|LOW|hurt|die)
[peace 2]
i (come|came) (here)? as (a)? (friend|FRIENDN|FRIENDLYQ)
i was (typing|writing|chatting)
(release|free|unhand) ME
[attack 2]
we (must|need to|should|gotta|(AX)+ to|(AX)+) stop (him|HIMP|NAME|theboss|captain) (before .{1,5})?
[provoke 2]
^ (where|why|how) .{1,6} INSULTN >

[peace 2]
HARMA not ME
(NEG|stop) (pick|picking) on .{1,3}
im NOT (on the menu|tasty|food|delicious|yummy|edible)
(him|HIMP) started (it|this)
(or|and) (i|ill) cry
i? started .{1,3} ago
[provoke 2]
bring .{0,2} (friends|team|army|squad|gang|crew|everyone|EVERY|TEAMN)
i (CAN|could|will|would) (HARMA|beat|win|destroy|take) you .{0,2} (without|alone|by myself|with one) .{0,3}
(i|we|ill)? wont let you (go|live|escape|leave|get away|pass|run|win|out)
(i|ill|im|gonna) .{0,1} (come back|be back|return|coming back|came back) (for you|and HARMA you|to HARMA you|for .{1,2})
ur luck .{0,2} (out|over|gone|end|ends|ended|today)
nobody (HARMS|touches|messes with|hits) (my .|myfriend|ME|us)
(MERCYN|PEACEN) is (for|only for) .{1,2}
my (map|server|area|base|house|game|place|turf) my rules
i (let|spared|saved|spare) you .{0,3} (before|last time|earlier|once|NUM .) .{0,1} (not|no|never|NEG) .{1,2}
[leave 2]
(close|near) enough
(dont|NEG) come along
(scare|scaring|chase|CHASEG|pushing) .{1,4} away
ru (himp|the one|the guy) FOLLOWG ME
[help 2]
im in (a|big|some|real)+ (trap|mess|trouble|corner|bad .)
[team 2]
i (will|AX|am|can|ill)* (take|have|be in|got) the lead

[none 0]
i? hope (i|we|him|HIMP|SOME) (can|AX)* (HARMA|GETV|get|find|win|kill) .{0,3}
[question 2]
give ME (an|a|some|ur)* (answer|reply|response)
[why 2]
how (could|can|dare) you (do|be|HARMA) (this|that|ME|so .)* (to ME)?
[provoke 2]
(you|ur|ru|do you) (have|got|having)+ (a|any|some)* (problem|problems|issue|beef) (withme|with ME)?
[move 2]
clear the (path|road|way|line)
you (trapped|cornered|blocked) ME .{0,2} (move|go|leave)
[leave 2]
(NOT|no) WANT you here
[team 2]
nobody .{1,6} will you >
(when|if) i (go|turn|move|run|drive) (left|right|up|down|back)
(who|whoever|SOME who|anyone who|EVERY who|if (SOME|anyone|him)) .{0,1} (HARMS|HARMA|HARMG|touches|touch|hits|hit) you .{0,3} (HARMS|dies|die|dead|ME|us|i)
nobody (wants|likes|WANNA) .{0,2} (ME|myfriend|withme)
[team 2 @96]
we (AX)* HARMA (anyone|EVERY|whoever|all|SOME) (who|that) .{1,3}

[peace 2]
(let|lemme) ME (have|get|finish|eat|take|kill|farm|enjoy) (this|that|the|my|one|a|last|first|small|little|these|some|NUM)* FOOD
CAN i (finish|eat) (this|that|the|my|one|last)+ FOOD
CAN i (believe|trust|count on|depend on) (you|ur .)
(ru|you|ur) (a|an|someone|one|SOME)? (i|we)? (CAN)? (trust|believe|honest|loyal|trustworthy)
do you keep ur (word|promise|promises)
give .{1,4} a chance
him .{1,4} not ME >
im (nobody|no one|noone)
my (gun|guns|turret|cannon|bullets|barrel) .{0,2} (dont|doesnt|cant|NEG) .{0,1} (work|shoot|hurt|kill)
pass by
you (see|saw|seen|heard) (nothing|nobody)
(i|ill|im|wont) .{0,4} (never|NEG) (come|coming|be|return) back
lets (forget|drop) (it|that|this|what .{1,2}|about .{1,2}|everything|the .)
be (nice|kind|gentle|good|soft) (to ME)? >
(fighting|war|violence|killing|hate) (is|solves|helps|brings|makes|does|gets) (no|NEG|not)? (bad|pointless|nothing|stupid|useless|dumb|wrong|boring|good|us .|nowhere)
why .{0,2} ME .{0,1} HARMA (him|HIMP|theboss|captain)
im NOT (who|what|the one) you (think|look|looking|want|search) (im|i am|for)?
(mistake|mistook|confuse|confused|mixed up|mixing|mix) (ME|up)+ (for|with) .
you let ME (go|live|be|farm|play)
[provoke 2]
count to NUM
ru (shaking|trembling|crying|sweating|nervous|SCARE|angry)
you (AX)* (need|only|always|bring|with|hide behind) .{0,2} (friends|ur friends|ur team|ur friend|help|a team) to (FIGHT|HARMA|beat|win|face)
(NEG|cant you) FIGHT .{0,2} (alone|solo|fair|on ur own|by urself)
always (with|behind) (ur)? friends
(this|it|that) (will|ill|wont|gonna) (NEG|take|be)* (long|easy|over|short|painless)
(go back|back|return|stay) .{0,2} (school|kindergarten|tutorial|training|practice)
go (practice|train|learn) (on|with|against|how|to|FOOD|bots|FIGHT|play|HARMA)*
((did|do|have)? you (ever)? (skip|skipped|do|finish|play|need|read|forget|watch|miss|missed)|(need|do|play|finish|watch|read)) .{0,1} tutorial
how (INSULTA|LOW|small|tiny) (CAN|ru|is|must) (you|be|it)*
i (know|saw|remember) what you did
like you for (breakfast|lunch|dinner|dessert|a snack)
i (was lying|lied)
nobody .{0,3} (alive|survives|escapes|survive|escape)
im on (him|HIMP|NAME) (side|team)
we (both|all|two)? (hunt|HARMA|HARMG|hunting) you
ur (all|gonna be)? my .{0,1} (meal|lunch|dinner|snack|breakfast|dessert|prey|victim|target|kill)
open ur eyes
(way out|escape|hope|chance|mercy) for you
(toofast|toostrong) for you
(we|i|im) (arent|NOT|wasnt|am not) (done|finished|through) (withyou|yet|here)*
who (told|said|says|tell) .{0,2} (i|we) (was|am|were|are) (friendly|ur .|nice|peaceful|a friend|FRIENDN)
(beg|kneel|bow) (for|down|to|before|ME)+
on ur knees
PRAISEA TANKN .{0,3} (shame|too bad|bad|but|noob|INSULTA) .{0,4}

[move 2]
(move|get|go|step|back) (away|off|out|back) from (the|that|this|there|my .) (FOOD|THING|wall|boss|spot|place|corner|line|door|entrance)

[leave 2]
leave (ME|us) >
stop (HELPG|GUARDG|annoying|following|bothering) (ME|us)
(ur|you) (FOLLOWG|CHASEG|stalking) ME .{0,3} (stop|go|leave|why|dont) >
im FARMVG (here|SEP|TAIL)* (go|leave|go away) >

[peace 2 @84]
SORRY .{1,7} PEACEN >

[team 2]
(give|get|find) ME (a|some|ur|another|new)* (TEAMN|TEAMM|FRIENDN)
(ur|you|stay|be)+ safe with ME

[team 2 @92]
be my (own|personal)? bot
(ME|SEP|TAIL|and|HARMG|HARMA|FIGHTG|FIGHT) (TEAMN|TEAMV) (up)? (withme|ME|us)? >

[peace 2 @91]
NEG (wish|plan|mean|intend|care|came|come|here) (to|for) (FIGHT|HARMA|FIGHTN|war)
[peace 2]
im (no|NEG|not)+ (a|good at|great at|made for|the)? (fighter|killer|FIGHTG|pvp)
((turn|point|aim|move) (that|it|the|ur|this)+ (thing|gun|cannon|barrel|guns|tank)*|(point|aim)) (away|elsewhere|somewhere else)

[attack 2]
(HARMAX|CHASE) (anyone|SOME|EVERY|whoever) (who|that|coming|near|around|you see) .{0,3}
(^|SEP|TAIL|HELLO) HARMA (his|her|their) (FRIENDN|TEAMN|TEAMM|healer|drones|guard|guards)
[help 2]
(give|gimme|need|want|get) ME? (some|more|a|any)* (health|hp|heals|heal|healing|healer)
im (almost|nearly|half|about to be) dead
im (NEG|not) safe
(NUM|some|EVERY|many) of them (on|after|behind|around|HARMG|against) ME
(him|EVERY|himp) (surround|surrounded|corner|cornered|trap|trapped) ME
help ME (get|find a way) out
[none 0]
^ (TAIL|SEP|HELLO)* (him|himp|SOME) is? behind you (TAIL|SEP)* $

[leave 2]
(NOT|no) (farm|FARMV|stay|sit|be|play|camp) (here|there|with ME)
NOT (talk|speak) to ME
(not|no|never) (closer|welcome)
here go (away)* >

[provoke 2]
you should (just)? (quit|uninstall|give up|be scared|surrender|run|cry|practice|train)
(you|ur) .{0,1} worse than
you (never|NEG|wont) learn
you need (some|more|a|to)* (practice|training|lessons|lesson|tutorial|skills|aim|train)
(try (to|and) (stop|escape|catch|HARMA|win|run|hide|survive) .{0,2}|(^|SEP|TAIL|LAUGH) tryna (stop|catch|HARMA) ME) >
(i|ill|im) (will|gonna|AX)* come for (you|ur .)
i (need|want) (some|the|more)* ((xp|points) from you|blood|war|revenge|FIGHTN) >
less (talking|talk) more

[attack 2]
(lets|we|CAN we|time to) (go)? (do|take|get|try|beat|FIGHT|HARMA) (the|that)? (theboss|captain) (together)?
[peace 2 @79]
(HARMA|FIGHT) (ME|us|withme|again)? (later|tomorrow|another time|next time|some other time|another day) >
(later|another time|some other time) (we|i|you)? (CAN|will)? FIGHT
[peace 2]
take my (score|xp|points|FOOD|kills|crown|spot|place)
dont (end|ruin|stop|destroy|HARMA|mess up) my (run|score|game|fun|record|streak|day)
(im|i was|i am|only)+ (aiming|shooting|firing) (at|for)? (only|the)* (THING|FOOD) only? >
i (farm|FARMV) only >
i (cant|NEG WANT to?|dont wanna) die (yet|again|here|like this)
[sorry 2]
my (drones|bullets|minions|autofire|traps) (did|was|were|HARMD) .{0,2} >

[attack 2]
(HARMAX|CHASE|target|focus|rush|hunt|take out|take down|beat|GETV) (the|all|that)* (COLOR|COLOR (TEAMN|side|guys|ones|players)) (first|TAIL|SEP|HELP|together|with ME)* $
FOLLOW him and (HARMAX|finish)
finish (it|HIMO|EVERY) >
[come 2]
come (near|nearer|close|closer) (TAIL|SEP|ME|to ME|here)* $

[leave 2 @91]
go (find|make|get|join|play with|bother) (some|other|another|new|ur|a|real|better)* (FRIENDN|TEAMM|TEAMN|people)
(end|stop|leave|quit|break|cancel|no more|left) (the|this|our|ur|with this)* (TEAMN|teaming)
[leave 2]
leave (the|this|my|our) (area|place|spot|zone|map|server|game|room|land|base|farm|corner)
you creep ME out
why FOLLOWG ME

[peace 2]
no (xp|points|score) (here|for you|on ME|from ME|in ME)
[peace 2 @91]
(until|when|once) .{0,1} im (bigger|stronger|big|grown|level .) .{0,1} (we|you|i)? (can)? FIGHT
(break|rest|pause) from (the)? (FIGHTG|HARMG|FIGHT|war|FIGHTN)
[peace 2]
HARMG .{1,3} is? (NEG|NOT) (PRAISEA|cool|fair|fun|nice)
(done|did|do) nothing (wrong|bad)
[team 2]
(we|EVERY|noobs|friends|TANKN|all|people|players|lets)+ (unite|unify)
(all|EVERY) .{1,2} TEAMV (up)? >
form up (on ME|withme)?

[peace 2 @91]
lets both? (walk|turn|back|move)+ (away|around|apart)
[peace 2]
i (was|im|am)? (only)* (trying|tryna|wanted|want) to? (get|go|pass|cross|reach)+ (to|through|by|past|across|over|home|the|there|NUM|level)+ .{0,3}
i (let|spared|saved|helped) you (live|go|out)? (before|last time|earlier|once|back then|NUM .)
(NEG|NOT) _ (do|like|want|need|into|here for|good at) pvp
[team 2]
(i|we) (need|want|could use) (SOME|a (FOEN|TANKN)) (who|that) (can|CAN|HARMA|knows|is) .
looking for (a|some|ur|new|more|good)* (TEAMN|TEAMM|FRIENDN)
split (the|all|every)+ (THING|xp|FOOD|score|kills|farm|points)
(TEAMN|TEAMM|FRIENDN) wanted
(play|better|fun|easier|stronger|safer) with (a|some)? (TEAMM|FRIENDN)
[none 0]
(COLOR|him|NAME|COLOR TEAMN) (has|have|got|stand) no chance

[peace 2]
let ME have (himp|this|it|the|my) (!TANKN|FIGHTN) .{0,2}
(be|go|take it)? easy (on|with) (ME|us)
[peace 2 @91]
youandme _ NOT (HARMAX|FIGHT|FIGHTN|war)
i have no (TEAMN|TEAMM|FRIENDN) .{0,2} NOT HARMA ME
SIZE for (you|us) (to)? (HARMA|FIGHT)
same team (dont|stop|no) (HARMAX|HARMG)
[team 2]
wont you (FOLLOW|join|come|TEAMV|be .)
need (NUM|one) more (player|guy|person|tank|FRIENDN)? for .{1,2}
(who|SOME) (else)? (WANT|wants|wanna)+ (to)? (FOLLOW|join|TEAMV|TEAMN|be|become)+ (ME|FRIENDN|TEAMM|TEAMN|against|forces|up|us|withme)
(TEAMN|TEAMV) (up)? (against|vs) (the|EVERY|him|himp|captain|leader|theboss|all) .?
hope pls? (TEAMN|TEAMV) >
duo withme
what (if|about) (we|us|youandme|you and i) .{0,2} (TEAMV|TEAMN|vs|against|work together|join|together|FRIENDN)
(^|SEP|TAIL|HELLO) (SOME|you|YOUQ|EVERY)+ (need|want|wanna)+ (a|some)? (healer|heal|healing|HELP|backup|hand|protection)+ (with .{1,2})? (TAIL|SEP)* Q? $
lets go? FOLLOW (him|himp|captain|theboss|NAME|the .)
[areyoubot 2]
(what|who) ru (a|an)? BOTN
[provoke 2]
(what)? (you|ru|ur) gonna do about (it|that|this)
(what)? you (got|have) a? problem
(back|come|coming|here) (back)? for (more|revenge|another round|round NUM|seconds)
hope you enjoyed (ur|being alive|living|life|it while|the view|mytank) .?
late to (run|hide|escape|beg|flee|cry|apologize|quit|say sorry)
1v1 (right|lets|me|then|SEP|see|here)+ >
(my|a) .{1,3} (plays|aims|shoots|fights|drives|moves) better

[doing 2]
what (ru|are|you|we|him|NAME)+ up to
[help 2]
i (got|have) (NUM|a few|many|some|SIZE|him|himp|SOME|a FOEN) on (ME|my (tail|back|six))
[peace 2]
let ME (at least|first)? (reach|hit|get to|make it to|GETV) (level|lvl|NUM)
[provoke 2 @79]
you (shouldnt|should (NEG|not)) have (done|said|come|shot|messed|touched|attacked|started) .{0,3}
[wait 2]
(stay|wait|hold) (there|here|on|up|SEP)* (im|ill be) (on my way|coming|almost there|nearly there|omw) (!withyou|FOLLOW|behind|FOLLOWG)

[keepup 2]
be ur (shadow|follower|sidekick|tail|guard)
[leave 2]
why (do|are|ru|did|must) you? (always|keep)? (stick|sticking|come|coming|go|going|walk|walking|FOLLOWG|FOLLOW) (withme|ME) (everywhere|all the time|always|so much|around)
[provoke 2]
(you|ur) (HARMA|touch|catch|get) nothing
(will|can|could|should|gonna) i HARMA you Q? YES
[help 2]
(player|tank|level|LOW|NUM|small) (needs|need)? help here
[team 2]
hope you (will|can|could|would)? (stay|stick|come|join|team|play|be) (withme|ME|us)

[praise 2 @82]
you (carry|carried) (us|ME|the .|hard|this|EVERY)+ >
PRAISEA style
[doing 2]
what (ru|are|you|we|is NAME|him)+ working on
(which way|where) (ru|are|you|we)+ (going|heading|headed|off to)
whatcha (up to|doing|making|building)
[howareyou 2]
how is (it|ur .|the .|life|EVERY|things|this .) (going|hanging)
[help 2]
(give|send|lend|bring|get) ME? (a|some|more|the)? (backup|healing|heal|healer|support|cover|assistance|reinforcements|protection|help)
(im|i am|we) losing (this|the) (fight|war|battle)

[peace 2]
(can|CAN|lets|why cant) we be (cool|good|chill|nice)
[provoke 2 @79]
you (ran|run|running) (away|off)? like .{1,2}

[team 2 @91]
(wanna|want|like|love|need) _ (play|farm|go|fight|hunt|be) withyou
i (give|offer) you my (help|protection|support|guns|drones)
[question 2 @92]
how (to|do|can|i|you|we|the)* (make|get|join|find|leave) (a|the)? (TEAMN|TEAMM|FRIENDN) .{0,2}
[help 2]
(^|SEP|TAIL|HELLO|and|help) (him|himp|SOME|theboss) (hunt|target|FOLLOW|wanna HARMA|want HARMA|want to HARMA) ME
i have no (health|hp|life|shield)

[leave 2]
^ (TAIL|SEP|i|HELLO|ill)* (want|wanna|prefer|better) (to|be|being|left|play|farm)* (alone|solo) .{0,1} >

[provoke 2 @83]
(surrender|give up|die|run|leave|quit|hide|flee) while you .{0,1} (CAN|can)

[leave 2]
move (somewhere|elsewhere|far|back to ur) .{0,2} >

[help 2]
^ (come|i|we|need|ME)* help (at|near|by|in|around) (the .|my .|our .|theboss) .{0,1} >

[provoke 2 @83]
(nobody|noone|no .) (CAN|could|will|is gonna) (ever)? (HARMA|beat|stop|touch|catch|defeat|hit) me
(let ME|lets) (HARMA|eat|end|finish|delete|hunt) you

[peace 2 @86]
(AX|we|lets|i)* (end|stop) (the|this|all) (fight|fighting|war|FIGHTN|violence|killing)

[sorry 2 @86]
sorry for NEG .{1,3}

[keepup 2 @84]
(let ME|mind if i|(is it)? ok if i|CAN i|could i) (go|come|stay|stick|hang|ride|walk|travel) withyou

[move 2]
you (gotta|should|must|need|better) move

[attack 2]
(lets|we|WANT|EVERY|AX|first|help|someone|together|go|come|and)* HARM (the|that|this|those) (!SIZE? new? (THING|FOOD|lag|mood|time|game|vibe|fun|music|door|base|map|lobby|server|room|place|other|someoneelse)) .{1,2} >
(lets|we|EVERY|AX|go)* GETV (the|that) COLOR .{0,1} >

[praise 2]
(you|ur) getting .{0,1} (good|better|strong|big|PRAISEA)
i (wanna|want|wish) (to|i|was|could|be|play|as|had|gonna)* (like|good as) you >
(that|ur|the) name is .{0,1} PRAISEA

[leave 2]
you BOTHER ME

[come 2 f]
comeon (get|come|move|run|go|hurry) .{0,2} (here|ME|closer)
waiting for you come >

[provoke 2 @91]
(ill|i|we|let ME) AX* HELP you (DIE|lose|fail|respawn|quit)
be (my|our) (next)? (victim|snack|food|dinner|lunch|breakfast|prey|target|meal) .{0,1}
(to|in|at) (the|ur|a) (grave|graveyard|cemetery|coffin)
(!i) (see|meet) you in hell
ur (TANKN|bot|aim|build) looks like .{1,3}
thx for (feeding|the free .|the easy .) .{0,2}

[peace 2 @83]
(no|without) (GUNS|hp|points) .{0,2} to HARMA you .{0,1}
HARMA ME and (you|ur) (get|win|gain|have) (nothing|no .{1,2})
(no|what is the|there is no|without) (point|reason|need|use) (in|of|to)? (HARMG|HARMA|FIGHTG|CHASEG) ME .{0,2}
(twice|double|three times|NUM times|NUM) my size

[peace 2]
you (can|may|could) (FARMV|live) (here|withme|in peace|this|that|the .|my .|HIMO)+ .{0,2}

[none 0]
i enjoy (HARMA|HARMG) (!you) .{1,3}
^ (HELLO|TAIL|but|SEP)* (that|it|this) (isnt|wasnt) what .{1,3} >

[provoke 2 @92]
(FIGHT|come FIGHT) withme .{0,1} INSULTN
i enjoy (HARMA|HARMG) you .{0,1}

[team 2]
let ME (heal|HELP|GUARD|carry|feed|save) (you|us) .{0,2}
someone (i|we) CAN trust .{0,1}

[wait 2]
wait to (!ur|the|my|HARMAX|FIGHT|FOLLOW|TEAMV|HELP) .{1,2} >

[help 2]
HIMO (is|are) everywhere (help|HELP)

[team 2]
(and|with) (ME|i|us) (are|is|be|make) _ (TEAMN|FRIENDN|myfriend)
(ME|i) and (NAME|and)+ (are|is|be|make) _ (TEAMN|FRIENDN|myfriend)

[leave 2]
STOPV (spying|sneaking|breathing|staring) .{0,1} (on|at|around) (ME|my .)

[attack 2]
HIMO is (!gonna|tryna|trying|going|about|AX|WANT|here|HARMG|HARMOG|NEG) .{1,2} (HARMA|GETV) HIMO .{0,1} >

[help 2]
(watch|look|careful) .{0,1} withme >

[provoke 2]
you (should|need to|better) (uninstall|give up)
give up .{0,1} (and|or) (i|ill|you) .{1,5}

[attack 2]
(i|you)? (distract|bait|hold|trap|pin|block) HIMO? (you|i|and|then|while)+ (HARMAX|finish|GETV) >
(after|on) him NEG let him (go|run|escape|get away|live|leave|out)

[help 2]
(a|some|one|two|the|another) .{1,2} (is|are|keeps) (HARMG|CHASEG|FOLLOWG|jumping|coming) (at|after|for)? ME

[team 2]
(nobody|noone) (HARMS|HARMX|touches|touch|mess|messes) with? (you|us|ur FRIENDN) .{0,4}

[none 0]
(i NEG FOLLOW (SOME|EVERY|people|HIMO)|you .{1,3} (by accident|by mistake)) .{0,1}
< last (time|game|round|match) (i|you|HIMO|he|they|we) .{1,7}
(i was (in|on|with) (a|the|ur|his|another|some) TEAMN|(HIMO|he|they) (HELPD|GUARDD) ME|EVERY seems) .{0,5}
((HIMO|he|they|SOME) was (about to|gonna|tryna|trying to|going to) HARMAX ME|OTHER SAYT|(i|we|you) (SAYT|begged|warned) (HIMP|EVERY|SOME|FOENS|NAME)) .{0,6}
((HIMO|he|they) stopped (FOLLOWG|CHASEG|HARMG|HELPG)|(HIMO|he|they|people) NEG (TEAMV|TEAMN|HELP)) .{0,3}
(HIMO|he|they|people|bots) (come|comes) and (go|goes)
((danger|enemy|careful|trouble) .{0,2}|(there is|you got|you have (!a? (human|person|real))|look|watch out|careful|SOME is|HIMO is|theboss is|theboss) .{0,3}) behind you

[help 2]
there (is|are) (a|an|some|two|three|NUM|HIMO) .{0,2} withme >
HARMX ME (help|sos) >
(need|i want) (cover|covering) .{0,1}

[keepup 2]
ill be ur (minion|servant|pet|slave|follower|shadow|student|puppy) .{0,2}

[leave 2]
(i (FIGHT|FIGHTG)|(let|lemme) ME? .{0,2}) (alone|solo)

[provoke 2 @92]
(FOLLOW|come|come with|lead|walk|welcome) ME? to ur (grave|death|doom|funeral|end|demise)
(ill|i|let ME) AX* show you how (a|the) (pro|real .|king|boss|champion) .{0,2}

[peace 2 @85]
(dont|never|not) (HARMAX|FIGHT) ME .{0,1} (HARMAX|FIGHT) (HIMO|EVERY|people|SOME|someoneelse) .{0,2}
only INSULTN (HARMA|HARMX|FIGHT) .{0,3}
(until|when|once|after|before) .{1,4} HARMA ME .{0,1} >
(you|i|ill) STOPV .{0,1} (and|then|if|SEP) (i|ill|you) STOPV .{0,1}
(im|i am) .{0,3} not a? (fighter|killer|warrior|threat|danger)
i? (turned off|turn off|put away|put down|lowered) my .{1,3}
i only HARMA back

[provoke 2]
< (say|beg|cry|pray|kneel) .{0,2} or you? DIE
(HARMG|HARMA) .{1,3} like you >
((FRIENDN|PEACEN|TEAMN|MERCYN) NEG exist|you (have|got) (NUM|few|ten|five) (sec|min) (to|left|until|before)|AX* make sure you (NEG|DIE|lose|regret|cry|quit)|(HARMA|HARMD|FOLLOW|come|touch|say|do|try) .{0,3} (again|more) (and|see|watch) (im coming|what happens|i|ill|ur|you|we|die|dead)|(say|kiss|wave) (BYE|see you)|(HARMG|HARMOG|CHASEG) season|who (taught|teached|showed) you how?|better luck|comeon then) .{0,3}
ur (FRIENDN|TEAMN|mom|dad|dog) .{0,1} (hate|hates|left|leaves|abandoned|dont like|doesnt like) you
thx for (dying|losing|coming closer|DIE|letting ME HARMA you|nothing|(the|xp|score|points|food|kill|kills|lunch|snack)+ (INSULTN|LAUGH)|the? (free|easy) .|ur (xp|score|points|food|kill|kills|lunch|snack|meal|level|TANKN|life|death|mistake))
((nobody|noone|no one) (CAN|is gonna) (HELP|GUARD) you|good luck .{0,1} (surviving|escaping|beating|living|running)|one shot is .{0,1} (all|enough)|(run|flee|hide) (SIZE|TANKN|INSULTN|LOW|level few)+|you? died to ME|.{0,2} (KIN|myfriend) CAN? (aims|plays|drives|HARMS|aim|play|shoot|drive) (better|faster|harder) (!than ME)|(WANT|call|where is|go to|cry to|run to|tell|you)+ ur KIN|(nobody|no .|EVERY) CAN? (survive|survives|lives|escapes|dies|die|gets out)|i HARM my? (friends|EVERY|anyone|people|players|noobs|tanks|myfriend) (and|NEG|or)?|_ (have|got|stand|has|with)+ (no|zero|NEG a|few|little) (chance|hope|skill|skills|brain|aim)|(look|guess) who (is|it is|came)|(ur|this is|that is|its|i warn you)+ .{0,2} (last|final) (chance|warning|words|offer)|(waiting|wait) for (this|that)|(go ahead|go on) (HARMAX|FIGHT|try)) .{0,2}
(do you)? (feel|feeling) lucky
lets see (you (try|do .)|how (long|good) you .{0,3}|if you CAN (HARMA|FIGHT|escape|survive) .{0,2})
< you? WANT to? (lose|get HARMD|cry|respawn|see (how|what) .{1,5}) Q? >

[team 2 @91]
(ill|i|we|im|gonna) AX* (HARMA|FIGHT) _ (EVERY|who|HIMO|SOME|people|noob) .{0,1} (HARMS|HARMX|FIGHT|HARMD|touches|bothers|touch|come|comes|messes|mess) _ (you|myfriend|us|ur FRIENDN)
(nobody|noone) (HARMS|HARMX|touches|touch) (myfriend|my FRIENDN) >
(nobody|noone|they NEG|him NEG) CAN? (beat|stop|touch|HARMX|HARMS|FIGHT|fights|mess with|messes with) us
((i (dare|challenge|double dare) you to|bet you NEG|brave enough to|not SCARE to) .{0,1} (TEAMV|TEAMN|FOLLOW|trust ME|join ME|(be|become) (my .|urfriend|friends|myfriend))|(TEAMV|join|FOLLOW) ME? or (i|ill|im|we) AX* (HARMA|FIGHT)) .{0,2}
((ur|you) (my|our) (BOTN|pet|minion|servant|sidekick|guard|bodyguard|soldier|army|warrior|knight|helper|wingman)|you (FIGHT|work|HARMA|play|GUARD) (for|with|beside|on) (ME|myfriend|my .)|(if|when) you DIE (i|we|ill) .{0,1} DIE|(we|lets) (HARM|take on|beat|own|rule|conquer|dominate|raid|clear|terrorize) _ (whole .|server|map|world|lobby|place|game)) .{0,1}
(ill|i|we|im) AX* (DIE|HARMA|FIGHT|live) for (you|us|ur FRIENDN)
(live|ride|FIGHT|DIE|win|stand|fall)+ (and|or) (DIE|live|win|ride|FIGHT|fall) together
ride or DIE
dont DIE (on ME|myfriend|yet|please|FRIENDN)
lets FIGHT (as one|side by side|back to back|together|withme|with .{1,2}|beside .)
withyou (i|we) CAN .{1,3}
< (you|ur|ru)? SCARE to (TEAMV|join|FOLLOW|trust) .{0,2} >
(i|we) (need|want|got) .{1,3} (in|on|for) (my TEAMN|myfriend|our TEAMN)
(you|i|ill|we) (lure|bait|tank|GUARD|HELP|block|scout) _ (you|i|ill|we) (HARMA|FIGHT|flank|push|lure|bait|tank|GUARD|HELP) .{0,1} >

[none 0]
(HIMP|FOENS|myfriend|he|EVERY) .{0,1} (comes|come|be|is|was|will) .{0,1} back (soon|later|again)
(when|if|because|before|while|that|until) i AX* (HARM|HARMG) $
i (gotta|WANT) .{1,2} (faster|more)
(i|we) (was|were) .{0,2} gonna AX* (HARMAX|CHASE|FIGHT|GETV) .{1,3}
(OTHER|EVERY|HIMP|FOENS) (was|were) .{0,1} (HARMOG|CHASEG|FOLLOWG|FIGHTG|after) ME

[help 2 @83]
(im|i have|on) .{0,2} (hit|hp|health|low|dying|dead|weak) .{0,1} help >

[help 2]
< sos
need (heal|heals|healing|hp|health)
i (have|got) _ problem with (HIMP|SOME) .{0,4}
who (CAN|WANT) AX* (GUARD|HELP) ME

[team 2]
(add|adding|put|putting|taking) you (to|on|in|into) myfriend
(be|is) (nice|good|cool|great|fun) to have you .{0,3}
(CAN i (get|have) (a|some) .{0,1} (TEAMM|FRIENDN|TEAMN)|(hope|wish|know) (we|you) (CAN|WANT|were) .{0,2} (FRIENDN|TEAMV|TEAMN|TEAMM|urfriend)|(alone|lonely) (come|FOLLOW|join)|i know (where|a) .{1,5} (come|FOLLOW)|(hate|tired of|sick of|NEG WANT) (being|be|playing|FARMVG|to|going)* (alone|solo|lonely)) .{0,2}
i need someone (i can trust|to (trust|play|TEAMV|talk|hang|FARMV) .{0,2})
(could|can) .{0,1} use (a|some|ur) .{0,1} (TEAMM|FRIENDN)
(looking for (good|new|nice|some|a|the|real)* (FRIENDN|TEAMM) for|(whoever|if (SOME|they|EVERY|HIMO)|(EVERY|anyone) who) (HARMS|HARMA|CHASES|touches|touch) (you|ME) .{0,1} (i|ill|we)|i (want|need) HIMO (on|in|as|with)) .{1,3}

[peace 2 @91]
(ill|i|we) .{0,1} give you .{1,4} if you (NEG|stop|leave|spare|let) .{1,3}

[leave 2]
< leave (im|i|we|because|before) .{1,6}
(go find (ur|SOME|another)|(its|it is) over (between|with)) .{1,2}
(ur|you) FOLLOWG ME .{0,1} (and|stop|it is|that is) .{1,5}
(place|area|spot|corner|zone|side) is _ for? (ME|mine)
((take|get|keep) ur . (somewhere|elsewhere)|(this|its|that is|this is)+ my (spot|territory|area|zone|farm|place)) .{0,1} >
(you keep (FOLLOWG|CHASEG|coming after) ME|(never|didnt) (asked|invited|wanted|told|called) for? you) .{0,4}
(NO|NEG) enough? (room|space) for .{1,3}

[stop 2]
no more ((TAIL|stop)+ >|of (that|this))

[move 2]
(CAN|let) (i|ME|we) .{0,1} (walk|go|get|move|drive|slip|squeeze|pass|come)? (past|by|thru|through) (you|here|there|ME)? >
(would|do|could) you mind (moving|backing up|stepping .{1,2})

[wait 2 @79]
(wait (here|there|up)|dont move|stay _) (im|ill|i) AX* (coming|come|back) (to you)?

[peace 2]
(call it|its|it is) a (draw|tie|truce)
can you not .{1,3} (to|at|on|with) ME
(i (was|am) .{0,1} (defending|protecting)|i (CAN|had|have) .{0,4} HARMA (you|youandme) .{0,2} NEG|(i|ill|you|we|lets) _ STOPV HARMG? AX* _ STOPV|be? careful (withme|with (ME|GUNS|those|that|ur|this|the))+|(STOPV|dont) SEP? (im|we are|mytank|i have|it hurts|that hurts)) .{0,1}
(HIMP|others|people) to HARMAX Q? >

[praise 2]
you (should|deserve to) be .{0,3} (top|NUM|best|first|leader|king|famous) .{0,2}
you .{0,2} (got|are|get|getting) .{0,2} better (!off|than ME)

[question 2]
(is|are) (this|that|it) (the|a) real (!one|person|player|human|BOTN|ME|you) .
is it (better|good|worth|smart|hard|easy|possible) (!if) .{1,7}

[provoke 2]
who (WANT|is gonna) AX* (DIE|be (next|first))
< ((dodge|catch|taste|eat|enjoy) (this|that|these|my .)|pull up then|run it back|trash (can|bin|bag|tank)|im (him|built different)|(BOTN|noob) (aim|skill|skills|movement)) .{0,1} >
((when|after|once) im (done|finished) withyou|you had (ur|a|PEACEN|MERCYN)) .{0,6}
(you|ur) (.{0,1} NEG .{0,2} (on|at|near|close to) my level|AX* (die|dye|lose|regret|pay|cry|suffer|respawn|fall|burn|be sorry|next|going down|finished|toast)|(made|messed|asked|picked|chose|wanted|broke|betrayed|started|had)+ _ (up|angry|mad|mistake|it|this|WARN|chance|promise|word|truce|wrong|enemy|die|HARMN))
(HARMD|HARMOD) .{1,3} like you
(ill|i|gonna|let ME|im) AX* (show|teach) you (who .{1,4}|a lesson|pain|how it .{1,3})
((did|do) you .{0,1} think you CAN (!HELP|TEAMV|FOLLOW|stop|come|trust)|you thought you CAN|where did you learn|< (can|should|will|may) i HARMA you|you only (win|play|FIGHT|HARMA|alive|won|good) (because|with|when|withyou)|who (ru|you) to|i AX* (win|HARMA) _ with|bet you|you call that|as INSULTA as|nothing without|(tell|show) .{1,3} (i|who) (did|said)|only (INSULTN|cowards)|(belong|belongs) in) .{1,3}
(ill|i|we|gonna) AX* (show|have|give) you? (no|zero) (mercy|pity)
((count|enjoy) ur last|is (that|this) how you) .{1,2}
you (will|gonna) need it >
((i hope|hope) you (lose|fail|DIE|get HARMD|cry)|(ill|i|im|we|gonna) AX* make (you|ur .|EVERY|HIMP|noob) (quit|leave|cry|regret|rage|suffer|beg|run|pay|respawn|sorry|uninstall|DIE|scream|lose)|i NEG (forget|forgot)|did you miss|why would i (TEAMV|trust|HELP|be .{1,2}|join)) .{0,4}
hope you (like|enjoy|love) .{0,1} (dying|losing|respawning|lose|DIE|pain)
(is|was) (that|this|it) AX* (HARMAX|scare|be .{1,2})
you (got|were|are|get) .{0,1} lucky
i .{0,2} (HARMD|HARMOD) .{0,3} (bigger|better|stronger|more) .{0,2} than (you|ur .{0,2})
< dont .{0,1} try (it|this|ME|that|(you|i|ill) .{1,4})? >

< (give|hand|drop|gimme|pay|bow|surrender) .{0,4} or you? (DIE|ill .|i .)

[attack 2]
(if|when) you see HIMO (HARMA|GETV) (HIMO|it)
take down (that|the|this) .{1,2}
light HIMO up
(run|gun|hunt|chase|track) HIMO down
(we|lets) (going|coming|gonna go) (for|after) HIMO (!build)

[bye 2]
im (bouncing|dipping|bailing|heading out)
im (leaving|going|logging off) .{0,1} (it|that|this) was .{1,3}
that is (it|all|enough) for (ME|today|tonight) .{0,2} >
[provoke 2]
(ur|you are) _ easy (to (HARMAX|get|win))?

[team 2]
(if not|otherwise|if you NEG) (join|TEAMV|FOLLOW|come) (ME|withme)

[sorry 2 @83]
(mybad|oops) .{0,2} NEG (see|notice|know|mean) .{0,2} >
[peace 2]
(ill|i (will|can|gonna)) (spare|let) (ur life|you (live|go))

[provoke 2]

[leave 2]

[attack 2]

[peace 2]
i (dont|not) mean .{0,1} (harm|trouble|bad|to HARMA you)

[team 2]
(i|ill|im) AX* HARMA (HIMP|EVERY|NAME) for you

[provoke 2]
you should be (HARMOD|HARMD|banned|ashamed)
(this|it|that) (is|was) ur last (mistake|life|chance|game|day|fight|moment|warning|minute)
STOPV (being .{0,2} (INSULTN|baby|SCARE)|CRYVG|hiding|dodging|being _ INSULTN)
i _ (want|need|take|came for) ur (head|score|xp|life|crown|soul|blood|food)
(ur|you) (.{0,1} (slow|weak|bad|small) for (ME|this .)|(GUNS|TANKN|aim) (is|are) (broken|INSULTA|INSULTN)|.{0,1} in .{0,1} (trouble|danger|my range|my sights)|(like|only)+ level (few|NUM|low|one)|next? on my list)
you . like (a|my) (KIN|INSULTN|baby|kid) >
go and? hide >
meet ur (maker|doom|end|fate)

[leave 2]
< nobody (FOLLOW|CHASE) ME

[none]
(lost|won|played|play|win|lose) (to|against|vs|with) .{0,3} (TEAMN|TEAMM) >
NEG trust (ME|bots|EVERY)

[peace 2]
((one|NUM) more (hit|shot|bullets) (and|;) .{0,1} (i|im)|(dont|never) you dare|(i beg|im begging|beg ME) (!wont|NEG)|nothing to gain|i NEG WANT .{0,2} start|(lets|we)? keep the PEACEN|think (about|of) what (ur|you)|youandme .{0,2} (lose|die)|do you always? HARMA (EVERY|people|anyone)) .{0,3}
nobody ((asked|wants|needs|likes) .{0,2} (WARN|FIGHT)|AX* (HARMX (nobody|anyone|ME)?|.{0,3} (HARMD|HARMOD|HARM|die)))

[team 2]
(CAN you) NEG (leave|go) (ME|;)
nobody WANT .{0,5} (will|do) you >
^ .{0,2} (dont|wouldnt|wont|cant) you WANT to? .{0,2} (TEAMV|TEAMN|FRIENDN|withme|join)

[provoke 2]
ur (tears|fear)
lets HARMA eachother
(my|myfriend|EVERY|theboss) .{0,2} (is|are|will|gonna) .{0,3} (HARMA|GETV) you

[none]
you SCARE .{0,2} (FOOD|THING)
< (him|nobody) ((!ME) .){1,3} together >
you (only|always|never) HARMA (EVERY|SOME|FOENS|THING|THIRD|noob|the .)
come with (HIMO|EVERY)

[praise 2]
(you were .{0,1}|< (that|the|this|ur) (kill|shot|move|play|save|dodge|win) (was|is)) PRAISEA >

[peace 2]
< PEACEN (or (what|not|no) Q? >|((TAIL|withme|withyou|with ME|between us|for .{1,2}|until .{1,3}|or not|yes|myfriend|and (friends|love)|PEACEN|Q|deal)*|(!ISW|never|over|out|of|and|in|or|with|FOLLOW) .{1,3}) $)
dont do (that|this|it) (again|to ME|;)
(im|i am) not _ (strong|good|dangerous|a threat|big|a pro|the enemy|an enemy) (at all|yet|;)

[team 2]
(my TEAMN|myfriend) (need|needs|wants|could use) you

[provoke 2]
you play (INSULTA|like _ (INSULTN|INSULTA|BOTN|KIN|baby|kid))
lets (have|start|begin|get into) _ .{0,1} (FIGHTN|FIGHTG|WARN)
i (NEG|will never) (surrender|give up|back down|run|quit|lose)
^ (TAIL|SEP|you better|you should|time to|or)* surrender (or .{1,2}|to ME|INSULTN)? >
^ (you? (against|vs|versus) ME|(you|better|you better|you should|start|SEP|TAIL)* be SCARE) .{0,2} >
^ .{1,4} (and|SEP) (you will|youll|then)? (see|watch|find out) (what happens|what i do|why|;)
(you look|looks|look) (like _ (snack|lunch|dinner|food|meal|breakfast|victim|target|prey|xp|points)|delicious|tasty|yummy)

[leave 2]
if you (dont|wont|not) (leave|go|move|get out)

[none]
< (HIMP|SOME|FOENS|EVERY) .{1,2} away from (ME|you)
< (HIMP|SOME|FOENS) (is|was|are|WANT|will|would) .{0,2} (HARMAX|FIGHT) you

[peace 2 @86]
(i|you) leave (you|ME) alone? _ (i|you|ill) leave (you|ME)
(i|im|ME) .{0,2} (give|gives|worth) (NEG|only|like|few|zero|nothing)* (NUM|xp|points|score)+
NEG (gotta|have|need)? FOLLOW ME but? NEG (HARMAX|FIGHT) ME?
let ME (live|go|leave|run) .{0,1} (i|ill) (wont|never) .{0,1} (come|be) .{1,2}

[peace 2]
(enemy|enemies|HIMP|target|FOENS) .{0,2} (there|that way|theother .) not (here|ME|this way)
^ .{0,2} (HIMP|NAME) is himp you (want|need|wanted|look|looking)
(HARMAX|HARMS) AT? ME .{0,2} STOPV _ >
(i|im) a (wall|rock|tree|plant|statue|decoration|square|triangle|shape|food) .{0,1} (dont|no|;)
^ (!who|why|what|where|when|how|did|do|come) (!.{0,8} (HIMP|FOENS)) (!.{0,9} (NEG|to|can|will|the|a|bus|i|we|and|then|did|said) stop) (!(NAME|you|TAIL|HELLO|SEP)+ stop) .{3,9} stop >

[team 2 @51]

[team 2]
i go .? you (come|FOLLOW) .{0,1} >

[provoke 2]
(HARMA ME SEP? i (WANT|gotta)|did ur (KIN|eyes|aim|gun)|you should have) .{1,5}
i cant (not|resist|help) HARMAX you

[question 2]
is (HIMP|NAME) _ (BOTN|real) Q?

[peace 2]
i (have|got|own) nothing .{0,5}
(ill give you all? my|you HARMA ME or|dont (ruin|spoil)|my damage|i (cant|dont) (type|taste)|i mind my|leave (some|a|one) .{0,3} for|better things to) .{1,2}
HARMA nobody
mytank is (almost|nearly) (gone|dead|empty|zero|out|done|over|NUM)
(HARMAX|CHASE|CHASEG|go for|go after|go) AT? HIMO (not|instead of) ME

[team 2]
^ you (!attack) .{1,3} (left|right|top|bottom|up|down|north|south|east|west) side? (i|im|ill|me) .{1,4} (left|right|top|bottom|up|down|north|south|east|west) (!.{0,2} BYE)
lets (meet .{0,4}|rock|roll|ride|move out)
(happy|glad|ready|willing|proud) to (TEAMV|TEAMN|HELP)
< (it is|its|come|go|look) this way >
^ (you|ru)? coming or not >

[provoke 2]
how .{0,4} be (INSULTA|INSULTN) >
bring ME .{0,3} (opponent|challenge|fight|enemy|player)
^ (there is)? (no|noway) (way|escape)? out >
^ (yummy|yum|tasty|delicious) .{1,4} >

[leave 2]
(i|im) (!.{0,3} NEG) .{0,2} (WANT|tryna|try|rather) _ (be|play|playing|stay|farm|farming|have|get) .{0,2} (alone|solo) .{0,3}
go that way (i|ill|im) .{0,2} this way
nobody (invited|wants|needs) you
(^ (you|ur) (!lead|first) (!(to|lets|we|i|gotta|CAN|and|want|wanna|you|ME) go) (. (!(to|lets|we|i|gotta|CAN|and|want|wanna|you|ME) go)){1,5} . go|(enough|done|over) (go|leave)|(and|then) (go|leave)) away? >
STOPV .{1,4} and (go|leave) >

[help 2]
mytank is (almost|nearly) . .{0,2} HELP
< HIMP comes >
im? _ down to NUM .{0,2}
im (nearly|almost|half) (dead|gone|dying) .{0,2} (come|HELP)

[attack 2]
go after UNK
(HARMA|CHASE) (the|that|this|those|these) (COLOR|other|whole|enemy|big|bad)? (NAME|TEAMN|guys|tanks|bots) >
^ (HIMP|his .) is (!.{0,3} the corner) ((!gonna|to|tryna|going|about|trying|who|wants) .){1,4} HARMAX >
him is getting away

[none]
^ NAME and (!ME|i|you|we) . (are|is|were) .{0,4} >

[sorry 2 @83]
SORRY .{0,2} (wrong (target|person|one|guy|tank|button)|misclick|accident|by mistake)

[move 2]
CAN (i|we) _ (pass|through|get through|go through|come through|get by) >
coming (through|thru) >

[stop 2]
no (talking|spamming|chatting|trolling|yelling)

[areyoubot 2]
(ru|are youall|are all of (you|youall)|is this (server|map|game|lobby)) .{0,3} (bot|bots|robot|robots|ai) >
do you (.{0,1} (breathe|bleed) >|AX* (feeling|feelings|emotions|a brain|a soul|a heart|parents|pain|a body)+)
what ru made of
.{1,4} to be (human|a human|real|a bot) >

[howareyou 2]

[praise 2]
i wish i (was|were|CAN|had|have|am) .{1,6} (you|ur .) >

[peace 2]
(STOPV (pointing|aiming|waving) ur GUNS|i (got|have) (KIN|children|babies|a family)|mytank has (KIN|feelings|a .)|(tell|make|get) ur (GUNS|myfriend|friend|team) to? (STOPV|leave ME|go away|NOT .)|what is the (point|use|reason|sense) (of|to|in|for) (HARMN|FIGHT|FIGHTG|WARN|HARMG|this)|CAN (i|we) (FARMV|stand|stay|sit|live|rest|hide|park|heal|sleep) (here|there|in|at|near|next to|tooclose|around)+|(didnt|dont) know .{0,3} ur|_ looking around|lets NEG do (this|that|it)|ill be (quiet|good|nice|peaceful)) .{0,2}
(it isnt|NEG) that (serious|deep)
let ME (keep (mytank|my .|it|this|that)|(HARMA|FARMV|get|take) .{1,3} first|(hit|reach|get to) NUM|run|leave alive|off .{0,3}|keep my .|catch my .|escape|get away|have (this|that|it) .{0,1})
(HARMA|FARMV|FIGHT) _ THING not (people|players|tanks|ME|FRIENDN)

[team 2]
< _ (us|we|youandme) (against|vs) (him|the world|EVERY|the rest)
FOLLOW (this way|along|on) >
(invite|add|recruit) ME (to .{1,2}|;)

[leave 2]
(we|im|ur|you|himp) _ NEG .{0,2} (urfriend|myfriend|FRIENDN|TEAMN|TEAMM) (anymore|no more)
< go (there|that way|to .{0,2} other side .{0,3}) >
(dont|not|never) (come|get|be|drive|move|stand|sit) (tooclose|near|here|back)
(dont|never) come ;
STOPV coming .{0,2}
beat it
(you|thx) can go (home|away|;)

[provoke 2]
come and? (get|take|try) (some|it|ME|ur .)
(that is|is that) _ all (you|ur) (got|CAN|have|do) do?
and (lost|died|lose|losing|missed)
< (delete|uninstall|quit) (the|this|ur) (game|account) >
< (PRAISEA|GG) (TANKN|aim|shot|try|one)? not >
i know where (ur|you (live|spawn|are|hide|sleep|go|stay)) >
NUM (sec|second) (RUNV|left|to .{1,2})
(poor|aww) (baby|thing|boy|noob|TANKN)
< ill win >
coming for (you|(that|the|ur) (crown|spot|throne|score|place|title|lead|rank|xp|top|head|life|points))
you made (a enemy|an enemy|a mistake|a big mistake|ME (mad|angry))
< lets dance >
< you (looking|staring|laughing) at .{0,2} $

[stop 2]
i (told|said|asked) you? to? STOPV
< STOPV (trolling|joking|kidding|laughing|(spamming|wasting|flooding) (chat|the chat|time|my time)) >

[attack 2]
< go+ (HARMAX|charge) >

[help 2]
(TANKN|people|players|bots|EVERY|NUM) (are|keep|is) (HARMG|HARMOG|CHASEG|after|on) ME
(!theboss|(the|a) . (coming|is)) (HIMP|SOME) is (coming|back|near) >

[come 2]
come to? where im
comeon (here|there|over)
< (here|there) (im|i am) >

[why 2]
what is (the reason .{0,3}|(ur|wrong|the|matter|with|deal)+ (problem|you|issue|deal|with|matter|withyou|withme)+)

[question 2]
^ _ best (TANKN|build|gun|class|upgrade|way|spot|mode|skill|stats|weapon) Q $

[again 2]
(cant|couldnt|didnt) (read|see|catch) (it|that|;)

[peace 2]
< a? (FRIENDLYA (farmer|player|guy|tank|one|person)? here?|(neutral|begginer|noob|good guy|nice guy|farmer) here) >
(im|i|we) ((NEG (doing|do|did) (anything|something)|(doing|did) nothing) (to .|wrong|bad|against .)|only (AX* (HARMAX|FARMV|FARMVG|after)) _ (THING|FOOD))
(we|you|it) (dont|doesnt) gotta (do (this|that|it)|be (this|that|like|enemies) .{0,1})
(turning|turned|pointing|pointed|aiming|facing|looking|putting|put|moving) _ GUNS? _ (away|down|aside|somewhere else|the other way) (from you)?
my GUNS (_ NEG (pointed|pointing|aimed|aiming|for|on|at)+ you|.{0,3} (loaded|broken|empty|off))

AX* HARMAX AT? (someoneelse|another .)

[peace 2 @76]
lay off (of|ME|my .|BRO)?

[team 2]
NEG PEACEN (but|only|SEP)* (TEAMN|TEAMV) >
< (TEAMM|FRIENDN) _ (from on|forever|again|always|(for|till|until) .{1,3}) .{0,2} $
(invite|inviting|invited|recruit|recruiting) (you|ME|EVERY|NAME)? _ (myfriend|urfriend|(my|our|ur|the|a) TEAMN)
accept _ (myfriend|TEAMN|FRIENDN)+ (request|invite|invitation|offer)
_ (space|room|place|spot|slot) _ (for .{1,3})? (in|on) (ur|the|this|that)? (TEAMN|myfriend|urfriend)
< (TEAMV|TEAMN|together) up? is AX* _ (better|smarter|safer|easier|stronger|fun|good|best) .{0,3} $
(stick|stay|hang|wait) around (and|we|CAN|lets)* (FARMV|TEAMV|HELP|play|hunt)

[leave 2]
(let ME|lets) be (alone|;)
im (done|finished|through) withyou
why NEG you leave ME _
(park|land|rest|chill|hover|drive|live) _ somewhere else

[provoke 2]
ur _ (baby|tiny|little|small) (tank|thing|boy|girl|player|guy|one) >
(that|the|ur) (crown|throne|spot|place|score) (is|will be|belongs to) (mine|ME)
did (i|it|that|this) SCARE (you|ur .)
ur (NEG|barely|hardly)+ _ (challenge|threat|match|problem|rival|danger|opponent|competition) ((for|to) ME)?
(nobody|ur NEG|EVERY NEG) _ (safe|gets away|escapes|hides) (from ME|;)
(small|tiny|no|zero|NUM|smooth|empty|pea|little|less|half) (brain|brains) cells?
(ill|i|let ME|gonna|time to|want ME to|gotta|someone)* teach (you|ur .|noob|EVERY) (a lesson|some .|manners|respect)
who is (ur (daddy|king|master)|SCARE|crying|laughing)
(did|do|you|have|had|are|aim|play|AT)* (close|closed|closing|shut) ur eyes|eyes (closed|closer|shut)

[attack 2]
HELP (HIMO|EVERY) to? HARMA (HIMO|the .)

[move 2]
(withyou|you|ur|you (are|stand|standing)) _ infront ME?

[doing 2]
(where|what) is (NAME|himp) (going|doing|up to)

[praise 2]
dang (that is|ur|what|nice) .{1,4}
(you|NAME) (carried|carrying|carry hard) (ME|the .|myfriend|hard|.|EVERY)?

[bye 2]
im (out|off|gone|done) (see you|later|bye|peace|gn|for .{1,3})+

[areyoubot 2]
(ur|you must be) .{0,2} BOTN (right|huh|arent you|or what|or not|isnt it|SEP|Q)+
(is|are|you have) (there? _ (human|person|someone|people|real .) (playing|controlling|driving|behind|inside) (himp|this .|that .|it|there|the .{1,3}|ur .|here|you)|(anyone|HIMP|people) _ (BOTN|real) Q?)

[peace 2]
NOT AX* ((HARMAX|FIGHT|FIGHTG|HARMD) AT? (ME|urfriend|anyone|anymore|people|noob|new .|eachother)|(HARMX|FIGHT|FIGHTG) AT? (!OBJ))
(FRIENDN|friendly|PEACEN|nice|good) or (FOEN|foe|hostile|WARN|else|mean|bad|FIGHTN) Q?
im NEG ((CHASEG|HARMG|HARMOG|FOLLOWG|(coming|here|going)? (after|for)) you|himp (you .)?|with HIMO)
i (cant|dont|wont|never) (FIGHT|FIGHTN) (back|anymore|well|good|TAIL)* $
(ouch|ow|aw|aaah) STOPV
(must you|(ur|you) (wanna|CAN)|(promise|swear|if) ME? AX* (wont|not|dont)?) HARMA ME
CAN you (HARMAX ME (if|when) .{1,3}|let ME finish .{0,4}|be .{0,2} (nice|friendly|kind|good) .{0,2})
(CAN|let) (i|ME) (keep|stay)? (living|alive|live|breathing)
turn (around|away|off)? _ (ur|that|those|the)+ GUNS
CAN we (start|begin) (fresh|over|again|new)
(save|keep) (it|him|that|ur .|bullets) for (HIMO|SOME|NAME|the .)
NOT AX* (HARMAX|CHASE) (newguy|people|(a|the) (girl|kid|child|baby|noob|begginer))
noproblem withyou
(no|NEG (have|WANT|got)) _ (problem|problems|beef|issue|issues|trouble|quarrel) (withyou|with .)
NEG .{0,1} HARMAX ME (we are|im|i am) .{0,2} (TEAMN|FRIENDN|TEAMM|urfriend|withyou)
.{0,2} side (yours|ur|urs|mine|my) .{0,3} side (yours|ur|urs|mine|my)
you NEG ((see|saw|notice) (ME|anything|nothing|that)|(gotta|need to) AX* (HARMAX|FIGHT|do this))
forget _ you saw ME
im (invisible|a ghost|NEG (here|there)|nobody|NEG ur enemy|on ur (side|team)|in ur team|healing|regenerating|recovering|resting|shaking|terrified|trembling)
(good|bad|nice|mean|evil) (guy|person|one|tank|bot|or)+ _ (good|bad|nice|mean|evil) (guy|person|one|tank|bot)?
^ (ru|you)+ (after|coming for|against) ME Q
((is it (fine|cool|safe)?|mind|ru|you) if (i|we) (!FOLLOW|come|join|tag|team|call|ask|leave|(go|stay|stick|come) withyou)|STOPV or (i|ill)|pretend|act like|i was here first but|i only AX* (!AX|HARMA|be|HELP|FIGHT|FOLLOW|you|TEAMV|TEAMN|ur|FRIENDN)|(HARMG|HARMN) ME (NEG|is)) .{1,4}
^ (im|i|was|we)* NEG (HARMG|aiming|pointing|HARM) at? you
(i|we) ((dont|never|wont) (HARMA|CHASE|FIGHT|HARMG) (!you|ME|HIMO|NAME|theboss) _ (players|people|tanks|noob|noobs|anyone|EVERY|bots|friends|nobody|others)|(give up|surrender|yield|fold|mean no harm|come in|come with) PEACEN?)
NEG ME ((it was|was|its|it is) .{0,1} (HIMO|someoneelse|SOME|NAME)|AX* HIMO)
(SOME|someoneelse) (ur|the) own size
(i|im|you|it|HARMG ME|HARMN ME) (give|gives|get|gets|worth|bring|brings|be worth) you? (from ME)? (no|nothing|zero|few|barely any|little) (xp|points|score|you)?
STOPV (with? _ (GUNS|spam|spamming|firing)|_ or (ill|i|we) .{1,3}|(UNK|(!staring|looking|coming|swinging|yelling) .{0,2} (on|at)|HELPG HIMO (HARMA|FIGHT)) ME)
.{0,3} (you|ur) .{0,2} (HARMD|HARMAX|GETVD) ME .{0,3} (stop|enough|quit|no more)
NUM (vs|on|against|to) NUM .{0,3} (fair|unfair|mean|rude|lame)
NOT ((HELP|join|TEAMV) (HIMO|SOME|NAME|FOENS) (HARMA|against|HARMG|CHASE|GETV) .{0,1}|_ (come|coming|go|going|run|gang|gang up) (for|at|on|against)|(spam|spamming|send|sending|use|using|put|aim|aiming|throw|throwing) _ GUNS .{0,2} (at|on)) ME
HARMA ME (later|tomorrow|next time|another time|(after|when|once) (!you (can|CAN|catch|want)) .{1,4}|in NUM .)
(i|im)? NEG (ready|WANT|gonna|tryna|to)+ (die|lose|respawn|be dead)
(lets|we|CAN we) (_ STOPV _|.{0,4} forget (this|that|about it))
(HARMN|WARN|FIGHTG) (is|are) (INSULTA|wrong|NEG .|pointless|NEG the answer|for .)
(show|have|give|got)+ _ (kindness|MERCYN|heart|soul)
watch (where you (HARMA|aim|point)|ur (aim|GUNS))
no (bad|hard) (feelings|blood|beef)
(STOPV|call off) (sending|using|with)? (ur|those|the)? (THING|guns)
(HARMA the?|(HARMA|FIGHT|GETV|CHASE|pick|aim)+ _) someoneelse
(HIMO|SOME|EVERY) (is|are) a? ((better|easier|bigger|juicier) (target|one|kill) (than ME)?|(easier|juicier) than ME)
i worked hard
dont (do (this|that|it) to|use .{1,2} on|pick on) ME
im a* (good|nice|friendly|peaceful) (guy|one|person|bot|player|tank)
why (ru|are|DO)? (we|NUM|youandme) AX* (HARMG|FIGHTG|FIGHT|HARMA|enemies|enemy)
ru _ (good|bad|FRIENDLYQ) (guy|one|person|bot|tank) (or .{1,3})?
but (i|we) (CANTV|NEG) AX* $
(HARMA|FIGHT|CHASE|GETV|bother) _ (HIMO|SOME|THING|EVERY|NAME) instead
HARMA _ (HIMO|EVERY|NAME) .{0,3} im (nobody|SIZE|weak|low|new|NEG worth|only .|poor)
(turn|call|put|take|switch|keep)+ _ GUNS (off|away|down)
(if we (FIGHT|HARMA)|NEG think about (it|HARMG .)|think twice|(spent|took ME|been playing|been FARMVG|worked) .{0,3} (hour|hours|days|day|long|time|forever)|(KIN|him|myfriend) (will|gonna) be? (mad|sad|laugh|cry|angry)|you NEG? (AX|gain|win|earn)* (gain|get|win|earn) (nothing|anything|much)) .{0,4}
(NO|dont) (ME HARMA|make ME (dead|die|respawn|lose))
(give ME|gimme|need|want|wait) _ (TIMEW|time) to (heal|grow|level|live|regen|FARMV|recover|breathe)
(lets|we|CAN)+ stop (this|it|fighting|the .)
you? (dont|no|not) (HARMX|PUSHG) ME
(DONT|no need|no gotta) _ SCARE (of ME)?
dont gotta (RUNV|worry|be SCARE|leave) (from ME)?
(DO|should|must|am) i AX* (SCARE|careful) (of you|;)
(NOT|end|enough) (the|more|need|to|for|reason|any|all|with|of|this|a|here|looking|in|mood|into|about)* (HARMN|WARN|FIGHT|FIGHTG|pew|spawn|die|dying|blood|guns|hate|bad blood|problems) (withyou|here|between us|from ME)*
(i|im|ill|we) (AX* NEG AX* (HARMAX|FIGHT|FIGHTG|CHASE|CHASEG|FOLLOW|FOLLOWG|do anything|touch|steal|bother|lie|hate|spying on|after) AT? (you|EVERY|SOME|people|noob|ur .)|(dont|wont|not|no|never|didnt|havent) AX* (HARMX|FIGHT|FIGHTG) (!OBJ))
(i|im|ill) (wont|dont|not|never|didnt) CAN? (steal|take|lie|cheat|betray|mess|bother|do (this|that|it|anything|nothing))
(we|lets|youandme|CAN we|should we) AX* NEG AX* (FIGHT|FIGHTG|WARN)
(im|we|we are|ur) _ NEG _ (threat|enemy|danger|target|food|bad|killer|hunter|foe|mean|evil|dangerous|trouble|problem|worth)
((HARMA|FIGHT|CHASE|GETV|go|aim|try) AT? _ (HIMO|THING|the|a|SOME|EVERY|COLOR|SIZE)+ _|OTHER .{0,2}|(was|is) HIMO .{0,3}) (!without) NEG ME
YOUQ (AX|plan|planning|here|coming|sent)* (HARMA|CHASE) AT? (ME|people|noob) Q?
why ME (HARMA|get|go|FIGHT) (HIMO|SOME|EVERY)
you (HARMA|HARMG) ME Q
(do|CAN) you AX* HARM people? ;
(ur|you (keep|always)|keep|always) (HARMG|HARMOG) ME
ur (THING|guns|gun|shots) .? (HARMG|HARM|HARMS)
(why not|how about|what about|lets|i|we|CAN we|make|have|want|wanna|need|say|come in|in|sign|offer|for|a|is it|is this|are we|or|of|some|ask|min|minute|sec|moment|little|NUM|our|give ME)+ PEACEN (withme|withyou|with ME|between us|treaty|for .{1,2}|until .{1,3}|Q|or not|yes)*
PEACEN (withme|withyou|with (ME|EVERY|HIMO)|between us|treaty|for us|deal|Q|for .{1,3})
(PEACEN|friendly) $
< friendly (TAIL|Q|and .{1,2}|tank|guy|player|to|with|ME)* $
(im|we are|be|we all) _ FRIENDLYA (tank|player|guy|one|to|with|ME)*
ru (friendly|peaceful|hostile|nice|safe|mean|dangerous|aggressive|enemy|evil|kind|scary)
(good|nice|friendly|peace|safe) or (not|no|nah) Q?
(are we|we are|we|r we) all? (good|cool|chill|friendly|safe) Q?
(spare|mercy) _ (ME|my .|on ME|noob|people|himp|(SIZE|new|poor|weak) .) (and .{1,4})?
MERCYN (on ME|for .)*
(let|lemme) ME? _ ((live|go (!through|past|out|by|in)|nice|heal|level|grow|breathe|survive|eat|alive|do my .|enjoy|rest|recover) .?|(stay|FARMV|sit|here|in peace|get (xp|big|points|to .))+ _)
(((^|im|i|we) _|all i) (only|want|wanna|tryna|here to|here for|at least|gotta)+|let (ME|people|himp|a noob|myfriend)|lemme) AX* _ LIVE (here|in peace|Q|again|once|today|SEP|NUM|time|this .|NEG .{0,1} (ME|you|people))*
leave (ME|you|eachother) (alive|live|living)
(give|gimme|have|deserve|need|want|one|another)+ (ME|a|noob|one|more|another|last|second|new|small|him)* (chance|break)
i AX* _ (pass|look|HARMA THING|peace and quiet|quiet)
i (dont|no) (wanna|want|like|need) _ (die|respawn|lose|dead|WARN|HARMN|problems)
(im|ill)? _ (FARMVG|minding|collecting) (by|through|around|here|points|THING|xp|SEP|my .)*
(white flag|hands are? up|no harm|good vibes|calm down|chill out|take it easy|cool down|get along|cool it|easy there|go easy|relax|calm|no need|stay calm|be calm)
(be|stay|keep) _ (nice|kind|gentle|friendly|cool|chill|peaceful|civil|calm|merciful|good $) (to ME|with ME|withme|bot|tank|guy|boy|person)*
NOT (be|being|get|a|act|acting|like)+ (mean|bully|rude|bad|evil|angry|mad|cruel|toxic|aggressive|hostile|that|crazy|violent|jerk)
(trust|believe|ignore|dont mind) ME
CAN i trust you
^ (TAIL|no|you|got|have|the|HARMG)* wrong (guy|tank|person|target|one|player|enemy) >
(got|have|im|HARMG) the wrong (guy|tank|person|target|one|player|enemy)
(enough|plenty|room|lots|space) .{0,3} (for|here) .{0,3} (us|EVERY|youandme|NUM)
(we|youandme|EVERY) (AX|EVERY)* (live|survive|share|exist|get along|be friendly|be nice|play nice|FARMV) (here|in peace|this .)*
AX* (we|EVERY)* (get along|chill|be nice|be friendly|calm down|live in peace|stop fighting)+
(you|i|we|ill) (FARMV|stay|go|take|keep) (here|there|left|right|that .|this .) .{0,1} (i|you|ill) (FARMV|stay|go|take|keep) (here|there|left|right|that .|this .| _ yours)
< (chill|relax|calm|settle|(whoo|SEP)+ easy|easy (there|tiger|boy|guys|SEP|himp)+|peaceful) >
(keep|stay|lets|like)+ _ (that way|this way|peaceful|friendly)
(is it|am i|are we|is this|it) safe (withyou|with .|here|near .|to .{1,3})* Q?
(CAN|mind if|is it if|if) i (FARMV|stay|be|eat) (here|there|this|in peace|some .)+
(CAN we|lets|we CAN|we|youandme)* share _ (spot|place|area|farm|food|map|xp)
(half|part) .{1,4} (half|part)
i (didnt|havent|never|dont|did) (do|done|start|did) (it|anything|nothing|you|this|that|to|wrong)+
(i did|you saw) nothing
(i|that|it) (wasnt|isnt|didnt) AX* (HARMG|aiming|trying|aimed|at|ME)+
(call|turn|put|point|aim|keep|lower|drop|hold|cease)+ _ (THING|guns|gun|fire|weapon|weapons|shots|cannon) (away|down|off|somewhere .|elsewhere|up|out)*
(aim|point|shoot) _ (somewhere .|elsewhere|away|over there)
DONT (AX* (point|aim|look) .{0,2} at|hate|be mad at) ME
(dont waste|stop wasting|save) ur? (shots|time|energy|ammo|THING)
why NEG (we|you) .{0,2} (nice|friendly|get along|chill|farm|peace|kind|live|share|stop|calm down)
if i (come|go|get|pass|stay|farm) .{0,3} (DO|will|ru|you) .{0,2} HARM .?
(NEG|is|only|i)* worth (it|the .|ur .|time|anything|much|nothing|less|more|like|NUM .)+
(FRIENDN|we|good .) (dont|no|never) (HARM|FIGHT) (FRIENDN|eachother|urfriend|EVERY)?
(friendship|love|peace) is? not? .{0,2} (over|not|better) .{0,2} (HARMN|WARN)
(HARMN|WARN) _ (NEG (the .|fun|nice|good|worth|solve|a)+|never .|bad|boring|over)
i forgive you
(CAN we|lets)? (start over|start again|forget what happened)
(DONT|dont you) (dare|do it|do that|do this|do) $
(nobody|EVERY|we) (gotta|need to)+ (die|HARMA|FIGHT|lose)
no (reason|need|gotta) _
(find|pick|got|have|go for|go after|there is|there are|HARMA|is)+ _ (better|bigger|real|easier|juicier|stronger|fair) (target|targets|tanks|challenge|FIGHTN|prey|food)
(THING|theboss|himp|FOOD) (is .{1,2})? (!without) NEG for? (you|ME|people)
(THING|guns|that|this|it)+ (hurts|hurt) (.?|(ME|bad|a|lot|like|you know)*) $
(call back|holster|lay down) ur .
^ _ GUNS (down|away|off) >
(NEG|low|zero|NUM) (damage|weapons|armed|offense|harm|threat|bad intentions|serious)
good intentions
(tired of|sick of|done|bored of|hate|NEG (like|feel like)|finished|enough of) (HARMN|FIGHTG|HARMG|WARN|this WARN)
(CAN we|lets|how about|what if|why dont|cant we|we CAN|we should)+ (we|you)? AX* (stop _ |talk _ |work (it|this|things) out|NEG AX* (FIGHT|FIGHTG|HARMAX|HARMN) .{0,1}|chill|be civil) (Q|instead|out|$)*
(is this|is it|is that) _ (trap|ambush|setup)
(DO|should|must) i AX* RUNV (from you|Q)*
am i _ _ (danger|trouble|next|target|food|safe|victim)
(ur|you) (.{0,3} (than|for) ME (dont|stop|SEP)+|.{0,2} (stronger|bigger|better|faster|HARMN) than ME)
im .{0,2} (dead|dying|dye|low) (dont|stop)+
(you|ur) ((scare|scaring|HARMG) ME stop?|(safe|seem nice|seem friendly) (withme|here)*|AX* NEG AX* HARMAX ME (right|Q|will you|ru)+)
ru .{1,3} or .{0,1} (enemy|foe|against ME|hostile|bad)
(same team|we are .{1,3}|friendly fire) (dont|stop) (HARM|HARMG|SEP|ME)*
(im|^) (!ur|you) _ (total|complete|simple|new|only)* (begginer|new (player|guy)|farmer|NUM years old|rock|noob player) _
(im|i) .{0,2} (SIZE|weak|low|tired|new|slow) to (FIGHT|HARMA) (you|anyone|ME)?
i was (HARMG|aiming|FARMVG|only)+ .{0,2} THING (NEG you)?
think of my .
my birthday
((for|in) the (love|name) of|(im|we) .{0,1} here (for|to) (!HARMA|HELP|GETV|FIGHT)|did you come (to|for)) .{1,3}
NOT (farm|level|boop|camp|grind) (ME|my .)
you CAN have _ (THING|FOOD|my .|the .)
i was never here
(on|got) my knees
(i|mytank|mercy|myfriend)* (have|has) _ (wife|family|kids)
^ (no|dont) (no|dont|it|that|stop|FILL)+ $
NEG (you again|like this|again) >

[provoke 2]
^ (TAIL|lets|you|ME|HELLO)* NUM (vs|against|on) NUM >
[peace 2 @76]
im (only|a|like|the|super|half|not|an|and|in|on|my)* (small|tiny|weak|new|little|baby|begginer|low|harmless|young|innocent|poor|child|kid|noob|useless) (here|tank|player|guy|one|at .{1,2}|and .{1,2})*
(im|i|only|am|like|on)+ at? level few
(im|i|play|playing|only)* on _ (phone|mobile|tablet|ipad|trackpad|laptop|controller|touchpad) (its|it is|SEP|and|hard|NEG|give|MERCYN|i cant|be) .{0,3}
i (barely|hardly|NEG|only) have _ (health|hp|life|lives) .{0,1}
(i|im|my|only|barely|almost|have|got|at|on|NUM|no|percent|like|one|little|zero|half|few)+ (health|hp|life|lives) (is|left|almost|gone|low|empty|NUM|percent|only|nearly|any|SEP|few)*
im (typing|eating|afk|reading|answering|writing|chatting)
im (scared|afraid) of? (you|ME|him)?
(NUM|no|low|half|little|one|last)+ (hp|health|life|lives|heart|hit) left?
(i|we|have|myfriend)* justcame
first (time|day|game) (here|playing|today)* $
im on _ (phone|mobile|laptop|trackpad|ipad|tablet)
[peace 1 @74]
you wont HARMA ME
NEG (cool|nice)
[peace 2]
i cant (fight|shoot|hurt|harm|attack) (!you|HIMO|withyou)
i cant hurt a? fly
myfriend .{1,4} (NEG|STOPV) HARMA him
(aiming|HARMG) at ME (dont|stop)
^ (you|ru) (gonna|will|about to|here to) HARMAX Q? $
should i be SCARE (of|about|;)? (you|;)
be _ good (to ME|bot|tank|boy|_)
< not ME >
im only NUM
one? (sec|another|last) chance >
friendly fire >
i (didnt|havent|never|dont) AX* (HARMD|HARMOD|touch|touched|HARMA) (you|ur .|anyone|EVERY|him|people)
i NEG .{0,3} (trouble|problems|drama)
^ (NAME|captain|theboss|SEP)* you (win|won) (stop|SEP|theboss)* $
(HARMA|FIGHT|pick|go)+ (SOME|people|EVERY|on|a|the)* ur own? (level|size)
ru _ (my|a|an) (enemy|foe)
^ (CAN|cant) you (not|dont) >
we are equal
(im|i|am) .{0,4} (farmer|pacifist)
if i die .{1,5}
bygones
(ME|you|i) (good|friend|nice|peace) and? (ME|you|i) (good|friend|nice|peace)
NEG _ (enemy|enemies|foe)
i (NEG have .{0,2}|have no .?) (tank|aim|gun|guns|upgrades|score|points|skills|xp)
i CAN explain
(swear|promise) .{0,3} NEG .{0,1} HARM ME?
(easy|careful|slow) with (that|the|ur) .
you (wouldnt|dont) HARMAX (a|the|SIZE|people|noob|new)+ .
(we|youandme) .{0,3} (happy|friends|fine) here
keep (ur|the) (score|crown|spot|throne|xp|kill)
i NEG (want|need|care about) (ur|the) (score|crown|xp|spot|kill|points)
(why|how) CAN i (HARMAX|FIGHT) you
(isnt|is) (that|it|this) enough
put .{1,3} away
i thought we (were|are) (cool|good|friends|TEAMN)
(i|ME|im) NEG bad (me good)?

[provoke 2 @92]
youandme (FIGHT|FIGHTN) (!HIMO|together|EVERY)
DONT AX* (mess|play|joke|FIGHT) withme
.{0,6} but (you|ill|i|im) AX* (die|dead|HARMA (you|EVERY)|HARMAX you)
if you (dare|want to die)
[provoke 2 @88]
(i|we)? (NEG (do|make|want|wanted|need|accept|care|believe|a|in|for|about|any|ur|to|be|my|the|wanna|more|here|give|have|i|CAN)* (PEACEN|MERCYN|friends|friend|friendship|treaties|friendly) (for|with|here|only|today|i|you|noob|war|between|in|this|PEACEN)*|(dont|never) (make deals|do deals))
with (that|this|ur) (aim|skill|build|brain)
((good job|nice|nice job|well done|great job|GG|good) _ (dying|losing|missing|death|miss|failing|failure|feeding)|(ill|i|we) AX* (find|GETV|HARMA) you (wherever|everywhere|anywhere)) .{0,2}
_ (leave|leaving|left|gave|give) ME no (choice|option|other .)
((.{1,2} (isnt gonna|NEG gonna|NEG) (save|GUARD|help|hide)|(nobody|nothing|no .{1,2}) AX* (save|GUARD|help|hide|saves|HELPG)) you|wait (until|till) (im|i get|i have|i am|i reach|i hit) _ (big|bigger|strong|stronger|better|max|TANKN|new|full|huge)+) .{0,1}
_ (one|NUM) of (us|youandme|we) .{1,4}
(map|server|place|area|spot|town|world|game|here) (!dont) (NEG|is|small|big|enough)+ .{0,1} (for|youandme|us|both|two|we)+
(talking|SORRY|RUNVG|CRYVG) (NEG|isnt gonna) (help|save|work|GUARD) you?
(ill|i|im|we) AX* (HELP|HELPG) (HIMO|NAME|SOME|FOENS|myfriend) to? (HARMA|CHASE|GETV|FIGHT) you
(no|i|have|got)* FRIENDN only (targets|enemies|prey|victims|FOOD)
_ be a shame .{0,5}
no (PEACEN|MERCYN|deal|FRIENDN|friendship|chance|survivors|escape|friendly)
(forget|late for|end of|no time for|time for|break|broke|goodbye|against)+ _ (PEACEN|MERCYN)
(PEACEN|friends|MERCYN|friendly|friendship) (Q|is|was|are)+ (NEG|LAUGH|over|for .{1,2}|noob|dead|broken|a lie|lame|cancelled|gone|done|finished|boring)
(PEACEN|friends|MERCYN|friendly) (LAUGH|over|cancelled|noob)
(but|and|then) (ill|i) (will|(AX)+ to|must|HARMAX|GETV|FIGHT|win|laugh|$) .{0,2} $
to (HARMA|win against) you
< INSULTN (come|ur|you|SEP|where|get|watch|look)

[provoke 2]
I1 AX* (HARMAX|FIGHT|FIGHTG) AT? (you|ur TANKN|noob|ur .)
(i|ill|im) AX* (HARMAX|FIGHT|FIGHTG) AT? EVERY
((ill|im|gonna|will|wanna) AX* FARMV|im hungry .{0,2}) (you|ur)
BOTN (behavior|brain|moves|play)
(no one|nobody) (CAN|here) .{0,2} (STOPV|HARMA|FIGHT|GETV) ME
learn (how to|to)? (aim|shoot|play|drive|dodge|FIGHT|the game)
(go|do|play|need|back|finish|watch|read|try|you|ur|the|a|to|in|SEP)+ tutorial (again|first|noob)*
that is ((NUM|two|twice) times?|what (you|happens) .{1,6})
(enjoy (being|death|level .|respawn|ur .|respawning|dying|hell|the respawn)|im NEG (nice|friendly|peaceful|kind|ur FRIENDN|urfriend)|(ME|i|we) (vs|against) (you|ur .|EVERY)|AX* HARMA (every|EVERY) (one|single|last)* of (you|youall|them)|(died|dead|gone|lasted|killed) in? (NUM|one|a|few|only)+ (sec|min|seconds)|.{0,5} and (cry|die alone|cry about it)) .{0,1}
start (RUNVG|praying|crying)
^ hate (you|ur .) >
you NEG (.{0,2} (alive|survive|escape|get away|get out)|dare|_ (good|strong|pro|smart|great) (player|tank|at .{1,2})?)
^ make ME (leave|stop|go|move)? then? >
^ (SCARE|poor) little? (TANKN|people|INSULTN|baby|boy) >
(who|NEG) said .{0,2} (friendly|PEACEN|nice|FRIENDN)
< WANT (go|some|beef|smoke|problems|trouble) (Q|INSULTN|SEP)+ $
^ (some|what a|nice) (pro|king|leader|hero|player) (ur|you) >
^ ((NUM|SEP)+ (dead|go|boom|bye|die|rip|ur dead)|(ur|ya) (KIN|momma)|(and|then|come|go|time to|must|EVERY|prepare|ready|get ready|to)* (DIE|perish|suffer)|(that was|it was|this is|its|way)* (late|weak)|you (mad|jealous|salty|triggered|crying|SCARE|shaking)|MISSED) .{0,2} $
(have|HARMA|want|get) you (for|as) _ (breakfast|lunch|dinner|snack|food|dessert)
(you|ur|himp|that) AX* (a|my|the|nice|good|great|tasty|free|easy|perfect)* (snack|meal|lunch|dinner|breakfast|prey|target|xp|points|dessert|victim)
show ME? (what you (got|have|CAN do|CAN|made of)|ur (skill|skills|moves|power|best))
.{0,2} big mouth
did you (start|begin) (playing|today|this game|yesterday)+
(ru|you|ur) new _ or (INSULTA|INSULTN)
(its|it is|all|game)+ over (for you|little .|INSULTN|kid|SEP)+
^ need (ur friends|urfriend|ur team|help) .{0,4} (huh|Q)
(you|SEP)? cant .{1,4} (alone|without (ur .|urfriend)|solo|by yourself) (huh|Q|LAUGH)
i (was|am|did)? (lying|lied|lie|joking) about .{0,1} (PEACEN|TEAMN|that)
(try|tryna|go|come|HARMA|FOLLOW|CHASE|SEP|and|ME|it|do)+ i dare you
right? back at you
((gonna|wanna|will|tryna) AX* (HARMAX|FIGHT|GETV) AT?|i (HARMD|HARMOD)) (you|ur .|EVERY)
(im|ill) AX* (GETV|GETVG|CHASEG|CHASE|end|coming back? for|coming to get|going for|coming after|hunting|watching|onto) (you|ur .|EVERY|noob)
i AX* (HARM|HARMG) $
i (HARMD|HARMOD|found|see|CAN? smell|will find|remember) (you|ur .|ur? fear) (SEP|$|RUNVG|SCARE|there|behind .{1,2}|again|once|twice|before|NUM .)
(it is|its|game|all)+ over (for you|LAUGH|INSULTN)* $
im (a|the) danger
you AX* (be? (RUNV|SCARE|worry)|(want|wants|back|came|here)+ (for|some|more|another .|it)+ (!help))
im a (boss|king|best|champion|god|goat|legend|nightmare) (of .{1,3}|TAIL)* $
welcome to (hell|the end|ur .{1,2}|my .{1,2}|the jungle|pain|death)
(obey|bow|kneel|pay|worship|fear) (ME|to ME|the .|or .{1,3})+
< try (it|ME|that|and .{1,3}|to .{1,3})? >
i .{0,1} (dare|challenge) you .{0,4}
sucks to be .
(snack|lunch|dinner|feeding|die) time >
such a (baby|INSULTN|INSULTA)
(ru|you|im)? AX* (looking|asking|begging) for _ (FIGHT|FIGHTN|beating|WARN)
watch out .{0,3} coming
((got|have|keeping|keep) _ (eye|eyes)|going easy) on you
(looks|look|better|good) on ME
(bad|terrible|wrong) (idea|choice|move|decision) .{0,1} $
(get|bring|call) ur (!own) . (friends|team|army|squad|clan)
^ _ INSULTA (bot|bots|TANKN|people|players) >
((KIN|square|squares|triangles|pentagon|pentagons|walls|bots|babies)+ (is|are) .{0,3}|better|bigger|stronger|faster|smarter|more .) than you
_ (got|have)? _ problem (with ME|INSULTN|TAIL|Q)*
no more (talking|running|games|hiding|chances|mercy)
have some of (this|that)
_ my turn
next (victim|please|one $|time .{1,4})
(how .{1,4}|what .{0,4}) INSULTN >
(you|ME|i) (vs|versus) (ME|you|i)
you think (you|ur|that|this|i|im|the|a) .{0,2} (CAN|is|are|HELPS|GUARDS|good|scares|SCARE|win|strong|better)?
(show ME|lets see) what you (got|have|CAN)
you (HARMD|HARMA|got) (nothing|air|NEG .)
ur NEG _ (pro|good|strong|special|scary|funny|tough|great|dangerous|big)
(is|are) (it|himp|baby|someone|you|the baby) (SCARE|crying|jealous|triggered)
how ru _ (INSULTA|small)
you (miss|missed|cant hit) (EVERY|every|the|a)* (shot|shots|ME|everything|again)
< (what is wrong)? (SCARE|mad|jealous|salty|triggered|upset|crying) (cat|SEP|TAIL|ME|noob|much|or what)* Q? $
< (small|tiny|little|mini|baby|cute|poor|sad|slow|scared)+ (TANKN|baby|boy|kid|one|thing|guy|bot|fella|himp|you) >
^ (baby|kid|HARMOD|destroyed) >
< (give up|surrender|yield|submit) (or .{1,3}|TAIL|noob|to ME)* $
^ beg >
^ (or what|you? (want|wanna) some) Q? $
(that is|that was|this is|ur) INSULTA >
(i|ill|we) (never|wont|not) .{0,2} (urfriend|friends withyou|be friends)
^ (go|comeon|you can|TAIL|CAN)* tryna (HARMA|GETV|find|FIGHT) ME
(BYE|sleep well|sweet dreams) (SIZE|INSULTN|INSULTA) (TANKN|one|guy)?
(bot|SEP|TANKN|PRAISEA|INSULTN|YES|HELLO|BYE|friend|and|gonna|then) DIE >
(ur|is it|is this|this is) ur? first (time|day|game|try|match) (TAIL|playing|Q)* 
i (challenge|hate|warned|warn|own|NEG like|will find|curse) (you|noob)
^ (!.{0,2} never)(go|and|then|NAME|NO|YES|SEP|comeon|do it)* (HARMA|FIGHT|catch) ME
((come|comeon|go|try|then)+ _ (HARMA|FIGHT|GETV|find|face|CHASE)|(come|comeon) (at|get|for|to get)) (ME|it)
(why dont|why wont|CAN) you FIGHT ME? back?
(this|it) (will|wont|ill|gonna) .{0,3} (HARM|be (over|easy|painless))
i HARMA .{0,4} (like you|for (breakfast|lunch|dinner|fun|free))
im NEG (done|finished|through) withyou
you died toofast
(HARMA|CHASE|catch|FIGHT) ME (then|if you CAN)
i? (NEG|AX)* NEG AX* TEAMV with (INSULTN|INSULTA|you)
you (no|not) can HARMA .?
(get|bring|call|go get) (urfriend|ur (FRIENDN|TEAMN|KIN|brothers))
PRAISEA . bad .{1,7}
(you|EVERY|nobody|bots) (cant|couldnt|never|CAN never) AX* (HARMA|FIGHT|GETV|CHASE|WINW|escape|hide|run|outrun|stop|survive|handle|aim|save|see|do|dodge|play) (ME|from|away|it|anything|this|against|a .)*
(you|nobody) (wont|will not|wouldnt|never) AX* (escape|get away|survive|make it|win|beat|catch|stop|touch|outrun|hit|get|find|last|live|see|grow|get to)
CANTV AX* (GETV|beat|stop|outrun|see|hit|handle|find|dodge) (ME|this)
nobody (AX* (HARMA|stop|save|escape|protect|help) (ME|you|this)|HARMS|HARMOS|escapes|likes|asked|cares|loves|wants)+
< FIGHTN (TAIL|ME|you|Q|then|NUM|1v1|time|or .{1,2})* $
(lets|wanna|want|ready|you|time|come|i|looking|here|down|up|DO|to|a|for|and|who|wants|go|have|CAN|we)+ _ (FIGHTN|FIGHT) (ME|you|Q|then|NUM|again|time|here)*
(you|ur|NAME) (as good as|all|a|an|the|my|next|about to be|ur)* (dead|dying|lost|done|toast|history|goner|doomed|dead meat|gone|mine|over|target|prey|victim|food|snack|enemy|nothing|HARMOD) (.|to ME)? $
(ur|you|NAME|(what|such) (a|an)|ru|look at|always|bots|youall|(bots|EVERY) (is|are))+ _ (INSULTN|INSULTA|SCARE) (TANKN|of ME|ME)?
ur _ BOTN $
^ (a|the|big|you|such|what|little|this|ha|NAME|aww|get|TANKN|HELLO|TAIL)* (INSULT|INSULTN|INSULTA) (INSULT|INSULTN|INSULTA|team|player|aim|tank|at|this|game|kid|bot|you|ur|tanks|is|alert|detected|spotted|NAME|FILL)* $
(coward|loser|chicken|clown|trash|noob|scaredy|weakling|traitor|crybaby|bozo) $
ur SIZE? (!tooclose) .{1,2} (is|are|look|looks|will be|soon|all|a|wont)* (INSULTA|INSULTN|mine|small|tiny|HARMOG)
ur (time|luck|score|run|reign|game|life|fun|turn|TANKN) (is|are|soon|all|will be)* (over|up|gone|finished|ended)
_ (KIN|myfriend|square|triangle|pentagon|baby|potato|UNK|bot|bots)+ (CAN|plays|play|aims|aim|shoots|drives|dodge|FIGHT|is)* ((better|harder|smarter|faster) than you|beat you)
why (!did) (ru|you|DO you)* AX* (RUNV|RUNVG|CRYV|CRYVG|SCARE|shaking|camping|INSULTA) (SIZE|one|ME|noob|away|TAIL)*
[provoke 2 @59]
STOPV RUNVG
[provoke 2]
< (run|flee|hide) (INSULTN|away|from ME|for|little|run|while|you|boy|from|FILL|NAME|SEP|before|i|can|get|catch|coming)* $
(run|hide|RUNVG|go (hide|cry|home)) (away|and|to|hide|cry|in|home)* (while .|INSULTN|little|boy|for ur life|cry|mommy|ur .)+
(keep|better|you better|you gotta|go) (RUNV|RUNVG|CRYV|CRYVG|dreaming)
(NUM|ready|set) run
DONT AX* (CRYV|be? _ INSULTN|(test|underestimate|try|anger|play with|mess with) (ME|fire|(the|my|this|a) .)|push ur .|make ME (HARMA|FIGHT|angry|mad|laugh|come|do .)|run away? .{0,1} INSULTN)
(nowhere|no place|cant)+ to? (run|hide|go|escape)
(ez|easy|free)+ (kill|xp|win|food|points|target|score|kills|shapes|dub|prey|noob|game|snack)
(get|got|git) (good|rekt|owned|better|ready|a life|gud|HARMOD|HARMD)
(rekt|owned|pwned|outplayed|skill issue|(cry|cope|seethe) (about it|more|baby|harder)|cope|seethe|stay (mad|down)|sit down|take (the l|that)|(eat|catch|hold) this|crybaby|touch grass|go outside|cry|ratio|go to bed)
ru (SCARE|crying|jealous|salty|a noob|blind|dumb|trying)
we _ (enemy|enemies|foes|rivals)
(im|i am) ((_|way|much|far|top)* BRAG|theboss (here|around|of (the|this) (map|server|game|town|place))* >)
(i|we) wont (stop|let|make (peace|deals|friends)|spare|forgive|show|run|lose|give|miss|stop until .)
you (lost|missed|miss|lose|fail|failed|choked|died|die) (to ME|again|twice|NUM .|$|INSULTN|LAUGH)
found you
enjoy this
come to (papa|mama|daddy)
one down
waited .{0,3} for this
(play|find|try) .{0,2} (easier|another|different) game
stop . start (FIGHTG|HARMG)
(is that|was that|that is) a? threat
(did|does) (that|it) hurt
ur (aim|try|attempt|shot|shots|attack|bullets|gun|TANKN|threats|threat|confidence) (is|are) (cute|adorable)
is ur .{1,3} (broken|blind|off)
feel (sorry|bad) for you
death (sentence|warrant|wish)
(try|tryna) to? keep up
who let you .{1,6}
hunt (begins|is on|starts)
dont blink
you and .{1,2} army
NEG SCARE of (you|u|ur .|noob|anyone|EVERY)
be waiting? at ur .
imagine .{1,4}
(fall|fell) for (it|that|my .)
(HARMAX|do it|go) .{0,2} what ru waiting for
ur (time|end|day|turn) (has|is)? (come|coming|here|up)
ill? have ur (!back) .
challenge accepted
^ i (win|won) >
practice more
^ (got|HARMA) you >
what ru AX* do about (it|that|this)
(dont|NOT) (run|RUNVG) and? (FIGHT|INSULTN)
ill be back (stronger|for (you|revenge)|bigger|and .{1,2})
best of NUM
^ you again >
(gotcha|here i come|look (behind you|withyou)|going somewhere|death wish|poor you|(ready|prepare|prepared) _ (trouble|die|lose|FIGHTN|FIGHT|respawn|grave|HARMOD|HARMD|cry|RUNV|suffer|burn|fall|pain|rekt)|head start|rest in (peace|pieces)|run .{0,2} run|waste of|where .{0,2} think you .{1,3}|who .{0,2} think .{1,3}|NEG (tough|brave) .{0,3}|you talk much|talk is cheap|(all|big|less|enough|only) (talk|words|bark)+ .{0,4}|shut (it|ur .)|didnt ask|(no|zero|NUM) (skill|skills|aim|brain|talent)|NEG match|no deals|you NEG (scare|impress|fool|HARM) ME|you NEG have _ (guts|courage|nerve|skill|chance)|i (NEG lose|always win)|wrong move|(bad|poor|terrible) (move|choice|decision)|settle this|(want|wanna|back for|came for) (some|more|a piece|smoke|problems|WARN) (more|of .{1,2}|Q)|(looking for|want) _ WARN|(that|it) (didnt|doesnt) (HARM|feel)|didnt (hurt|feel .)|that (tickles|tickled)|(nice|good) miss|pew pew|why .{0,3} (you|ru) .{0,2} (die|alive)|fresh meat|time to (DIE|suffer|pay|end (this|it|you))|let the . begin|(declare|its|it is|this is|means|want) war|war (it is|then|is on|begins)|eat (my .|lead)|you belong to ME|ur . (belong|belongs) to ME|i (own|run|rule) (this|the|EVERY|you|it) .?|watch ur back|fear ME|peekaboo|surprise|boo|bring it|square up|step up|try ME|prove it|night night|dream on|you wish|in ur dreams|(say|kiss) (goodbye|bye|ur .)|last (words|chance)|game over|time is up|tick tock|hunting season|shutup|shush|silence|(nobody|who) (asked|cares|is next)|npc|bow down|(bow|kneel) (to ME)?|worship ME|sorry not sorry|look at you|nothing personal|(dinner|lunch) (time|is .)|is that all|(you|i) warned you?|i dare you|round NUM|rip you|rip INSULTN|revenge|payback|try harder|try again|come closer noob|sleep tight|ur turn|(its|SEP) my turn|ur next|you next|ur fault|hello (prey|food)|stay dead|i (didnt|wasnt) (try|trying)|with NUM hand|make ur move|call urfriend|on sight|ur loss|and stay out|beg for (mercy|mytank|ur .)|think again|target (locked|found|acquired|spotted)|locked on|ur (end|doom|days|death|time) (is|are) (near|coming|here|up|over|numbered)|in my (sight|sights|scope|range)|(big|huge|bad|fatal) mistake|fight back|see who (is|wins) .?|who is better|show ME ur (skills|moves|best|worst|aim)|_ .{0,1} best you (can|got|have)|_ all you (got|have|can)|mad (cause|because|cuz) bad|you need more (practice|training)|no more mr? nice .|(come out)+|stop RUNVG away? (from ME)?|dont tryna RUNV|gonna do about .|you call yourself .|run (then|for ur life|little .)|(that is right|yes|better|go on|keep) run|(go on|go ahead|do it|comeon|SEP) HARMA ME|bots are .{0,1} (INSULTA|INSULTN)|cry about it|learn to play|ill be back for .)
(enjoy|back to|see you (in|at)|send you|go back? to|have fun in?) _ (respawn|respawning|dying|losing|spawn|lobby|menu|level|graveyard|start|death|hospital)
(give|gimme|drop|hand over|want|need|i AX* (take|taking|stealing|get|steal)|ill (take|steal|get)) ME? (ur|all ur|that) (score|xp|points|crown|spot|kill|throne|place|life|soul)
this (is|means|server|map|town|place|game|isnt)+ _ (WARN|mine|my (server|town|map|world|kingdom|house|turf)|small|over|us|end|ur end)
(good|nice|great) (try|aim|luck|one|job|work|shot|play)+ (NEG|INSULTN|INSULTA|dying|missing|but .)
(ill|i) AX* (remember (you|this|that)|get revenge|find you)
(play|plays|aim|aims|shoots|HARMA|drive|drives|run|move|FIGHT) like .{0,2} (bot|baby|INSULTN|KIN|girl|snail|square)
that .{0,1} is mine
NEG (stand|have)? a chance

[provoke 1]
^ (run|bad|boom|slow|kid|baby|and|weak|l|boring) Q? $
you (look|smell|taste) (weak|small|lost|SCARE|yummy|tasty|delicious|like (lunch|food|dinner|xp|a snack)|good to eat|low|slow)
guess who

[team 2 f]
(why dont you|YOUQ|NAME|EVERY|AX|let us|if you)* FOLLOW (ME|my lead|the leader|along|mr)
FOLLOW ((FILL|EVERY|LAUGH|SEP|here|today|then)* $|.{1,5} (that|this) is ME|ME? (close|closely|behind) ME? >)
(CAN i be|AX* AX* (play|work|FARMV|FIGHT|TEAMV|hunt)+|(im|ill|i) AX* TEAMV) withyou
(PEACEN|friends) and (TEAMN|TEAMV|FOLLOW)
ur my (last|only|best) (hope|chance|friend)
dont (leave|go away) >
come (with >|(on|to|in|into|join) (myfriend|(my|the|our) (side|base|team|farm|squad|army|gang|spot|place|house))|along|withme|we go)
[keepup 2]
(ill|i|we) AX* FOLLOW >
(ill|i|im) AX* (come|coming|near you?) >
i go (where|wherever) you .
(you|ur) (_ (leader|boss|captain|guide)|AX* (take the lead|lead|leader|first|in front|leading|captain|guide|boss) (the way)?)
i AX* (FOLLOW|FOLLOWG) only? you
on my way (to .)?
[team 2 f]
(AX|lets|NAME|EVERY|FRIENDN)* (TOGO|TOGOG|lets be|always) withme (or not|Q|friend)*
(lets|WANNA|CAN we|we|WANT|AX|youandme|us|both|all|who|anyone)* (TOGO|GUARD) (NUM|the|THING|some|this|map|and|it|up|out|here|level|farm|for|withyou|spot|be|a|as|get|big|base|stick|stay)* together
(stay|stick|keep|be) (close|together|withme|near) (to ME|and .{1,3}|Q)*
(lets|CAN we|comeon lets|shall we|should we|we (CAN|gotta)|comeon) (!(AX|both|all)* (for|after|GETV) AT? HIMO) (AX|both|all)* (PLAYV|FARMV|HELP|do this|do it|leave|get|attack together|take|group up|show him|2v1|build|share|protect|hold|own|find .{1,3}|eat|split|link|join|hang out|make a .{1,2}|swim) (there|here|out|up|the|some|to .{1,2}|that way|this way|withyou|big|THING|FARMV|it|eachother|all|map|level|people|a .|for .{1,2}|on .{1,2}|high|xp|points)*
^ (come|move|over|lets go|its)* (this|my) way >
i AX* (show|know) (the|a|you|us|good|safe|better|secret|best)* (way|spot|place|route|exit|where to go|farm)
(im|ill|let ME) _ (leader|captain|guide|chief|commander) _ (of .{1,3}|TAIL)*
together we .{1,4}
(united|we are (TEAMN|family|united)|we need eachother|scratch my back)
(come|comeon) and? (join|play|hang|hunt|level|roll|ride|swim|FARMV) (withme|ME|this .|the .|some .|together|here|around|out|SEP)*
(dont|leave|NOT|forget|ditch) .{0,2} (HIMO|THING|EVERY) and? (FOLLOW ME|HELP ME|come withme|come|be withme)
(wanna|want) (a|SIZE|new|another|good|some)* FRIENDN
((i|ill) (do|shoot|hold|bait|tank|FARMV|HELP|GUARD) .{0,3} _ you (do|shoot|hold|bait|tank|FARMV|HELP|GUARD)|we are going to|(im|you|ru|who is) (down|in|up|game) (to (!(today|here|there|Q|TAIL|tonight))|for|if|with)) .{1,3}
(have|has|got) (room|space|a spot|a place) for (you|one|NUM|ME)
be (my|our) (!next|leader|boss|captain|guide|guest|victim|target|food|prey|lunch|snack|dinner|enemy) .
adopt ME
(PRAISEA|PRAISEN|TANKN|points|yes|SEP) (TEAMN|TEAMV) Q? $
hold my hand
lets show (HIMO|EVERY|FOENS|SOME) .{0,5}
(need .{0,3} (people|guys|tanks|players|members|soldiers) (for|in|on)|all (solo|alone)) .{0,3}
loyal
(why .{0,2} you leave .{0,3} come back|(need|have|got|room for|spot for|looking for)+ one more|< come (TAIL|SEP)* (there|i found|i know|its|it|the|this|before|we|NUM|let)) .{0,4}
(NUM|two|heads|we|together|youandme) .{0,1} _ better than (NUM|one|solo|alone)
(someone|friend|TEAMM) like you
(stay|stick) (on|to|by) (ME|my .)
ANYONE .{0,2} (play|hang|farm|go|hunt) withme
_ ANYONE .{0,3} TEAMV up?
(stay|stick|keep) (with|in) the? (group|team|EVERY|pack|line|formation|squad)
(dont|never|NOT) (split|separate|wander|scatter) _
(we|us|youandme)* (together|youandme) _ (strong|stronger|unstoppable|better|safer)
you (go|come|FOLLOW|stay) (where|wherever) i (go|am)
AX* (i|ME|we) AX* join (you|ur .|in|myfriend|ME|the .|SEP|Q)*
im recruiting|(making|building|starting|forming|creating|recruiting|collecting) _ (TEAMN|army|members|people|for myfriend) .{0,2}
(i|ill|we|im|let ME|^) (got|watch|watching|cover|guard|AX)+ (ur|eachother|ur .) back
i got you $
(EVERY|SOME|CAN SOME|NAME|wont you|you|any)* (be|any) _ (myfriend|urfriend|TEAMM|TEAMN|FRIENDN) >
< (TEAMV|TEAMM|TEAMN) (work|time|allowed|in crime)+ >
keep (FOLLOWG|ME company|up withme|close|near)+ (to ME)?
(dont|never) AX* go (away|without ME|from ME|far)+
(CAN|you|SOME|EVERY|come|need|i|to|want)+ help ME _ (level|grow|find|build|reach|become|get|be|collect|FARMV)+ (_ .{1,2})?
(let ME|ill|i|im the one|me)+ lead (_ way|you|us|the .)*
(ill|i|let ME|want ME to) AX* (show|take|bring|teach|guide|lead|carry|heal|feed) (you|ur .) (to .{1,2}|around|how .{1,2}|the .|there|home|everything|out)*
(dont|never|cant) AX* (leave|abandon|lose|ditch|forget) (ME|my side|the team|myfriend|yet|withme) (here|alone|behind|yet|again|all|by myself|this time)*
(where i go|wherever i go|where i am|i lead|im going)+ .{0,2} you (go|come|FOLLOW)
you FOLLOW ME
(copy|shadow|accompany|join|GUARD|back|carry) (ME|my back|my .) (up|and .{1,4}|while .{1,3})*
(watch|got|have|cover|guard|protect) (my|eachother) (back|side)
(im|ill|i|let ME|lemme) (coming|here|come)? AX* (HELP|GUARD|back) (you|ur .|EVERY) _
(HELP|GUARD) eachother
let ME (lead|be _ (leader|boss|captain|himp))
why (wont|dont|not|cant) (you|we) (FOLLOW|come|join|HELP|TEAMV|be|play|farm) (withme|ME|FRIENDN|together|myfriend)*
how about being (FRIENDN|TEAMM)
help ME (AX* ((farm|level|grow|find|build|reach|become|make|upgrade|collect|eat|win|push|move|carry) (big|to .|a .|some .|my .|THING|up|xp|points|stronger|this|the .)*|(get|be) (big|bigger|up|xp|points|stronger|out|strong|NUM|to .|some .|more .))|with (my|this|the|these|some) (THING|farm|xp|level))
tag along
< on ME >

[team 2]
(i|we|you|NAME)* (wanna|want|need|lets|let ME|CAN|how about|what about|what if|why not|why dont|why cant|make|join|form|start|be|looking for|find|build|create|do|gotta|up for|down for|on|in|say|play|same|lf|any|get|hop on|get on|new|best|NUM|as)+ (we|i|you|a|an|the|my|our|ur|NUM|best|same|good|new|one|big|strong|some|up|as|ME|in|to|with|be|together|into|any|another|both|real|great|wanna|CAN|all|for|my own|make|do|form|start|become|on|this)* (TEAMV|TEAMN|TEAMM) (up|with|together|withme|withyou|ME|you|here|Q|or not|TEAMV|TEAMN|TEAMM|yes|for .{1,2}|NAME|again|against .{1,2}|EVERY)*
(CAN|let|WANT|i|ME|we|you|NAME|who|anyone|someone)* join _ (TEAMN|TEAMV|side|army|ME|mine|forces)
(dont|never) ((get|be) lost|(leave|go|STOPV) .{0,2} (stay|FOLLOWG|withme|TEAMN))
(any|SOME) .{0,3} (for|in|to) a? (TEAMN|TEAMV|join)
together (forever|always)
(dont worry|relax)* im here (for you|to help|withyou)
dont worry im here
im (coming|on my way|here) to HELP _ .{0,1}
(i|ill) carry (you|us|the team)? >
.{0,1} (nobody|no one) (touches|HARMS|HARMA|bothers|beats|stops) us
if i go .{1,2} you go .{1,2}
(catch|keep) up (withme|friend|slow|INSULTN|NAME|ME|SEP|to ME)* $
(WANT|lets|CAN we) (play|hang|chill|roll|ride|run) (out|together|withme|SEP|Q|us)* $
((share|split|half) _ (score|kills|loot|FOOD)|you (HARMA|FIGHT|FARMV|GUARD|HELP|lead|aim|be|tank|distract) (!ME) .{0,3} (i|ill) (GUARD|tank|HELP|block|FARMV|watch)) .{0,3}
(watch|look|looking) (out|after)? for ME .{0,6}
(TEAMN|TEAMV) (until|till|for|before) .{1,5}
(quit|leave|drop|ditch|forget) (HIMO|that|his|ur|the|NAME) TEAMN? .{0,1} (come|join|TEAMV|be) (to|withme|ME|mine|my .|with|and)+
(its|it is|only)+ (us|youandme|the NUM of us) (left|vs EVERY)?
WANT (join|tag along|come along) $
(you|ru|DO you) (need|want) _ (help|backup|hand|healer|bodyguard|protection|support|friend|partner)
(ru|you) _ (alone|solo|lonely|on ur own) _ Q?
^ (ru|you) (coming|joining|in|down|interested) (withme|along|Q|or not|or what|NAME)* $
< (TEAMN|TEAMV|TEAMM|tea) (TAIL|up|with|ME|you|withme|withyou|for .{1,3}|to .{1,3}|or not|or no|TEAMN|TEAMV|Q|together|then|yes|anyone|NUM|NAME|ip|i mean .{1,2})* $
(we|i|you|EVERY|bots) TEAMV (up|with|together|withme|withyou|ME|you|Q|again)*
((join|enter|hop on|get on|back in) (ME|my|the|our|forces|in|hands|a|myfriend)+ (TEAMN|army|,)*|(be on|be in) _ (TEAMN|army|myfriend))
(i|we|you|ME|CAN|lets|NAME)* (wanna|want|be|become|make|are|ur|ru|ill be|need|new|best|gonna|find|looking for|say)+ _ (FRIENDN|TEAMM|urfriend|myfriend) (forever|Q|with .{1,2}|withme|withyou|for .{1,2}|again|right|or not|or what|here|yes|then|NAME)*
< (FRIENDN|TEAMM|best friends) (or (not|no|what)|TAIL|FRIENDN|Q|forever|withme|yes|then|me|you|NAME|for .{1,2})* $
(ill|i|im|let ME) AX* (ur|the)+ (guard|bodyguard|healer|team|shield|protector|soldier|knight|helper|backup|guardian|TEAMM|tank|sniper)
(i|we)? (need|want|looking for|searching|find|look for|search|get|recruiting|wanted|anyone|lf) _ (TEAMN|TEAMM|FRIENDN|members|soldiers|company|guard|bodyguard|army|players)
i _ (need|want|have) _ you (!to|here|back|close|dead|gone|away|off|AWAYW|stop|leave|NEG) (only|as .{1,3}|on .{1,3}|for .{1,2}|withme)*
youandme (vs|against|is|are|and|TEAMV|together|FRIENDN|Q|ME|lets|CAN|make|best|same|the|a|forever|army|rule|strong|good|FARMV|TOGO|on|in|partners|unstoppable|EVERY|deal|him|himp)*
(you|i|ill|we) (GUARD|HELP|tank|show|give|be|FARMV|bait) (!.{0,2} if) .{0,2} and? (you|i|ill|we) (GUARD|HELP|tank|FARMV|HARMA|FOLLOW|come|go|be|give)
keep you (safe|alive|company)
< (TEAMN|TEAMV|TEAMM) (TAIL|Q|SEP)* (im|i|we|you|ill|and|or|before)
(together|we|youandme)+ (is|are|CAN|be|much|make|a|more|EVERY|have)+ (strong|stronger|unstoppable|rule|dominate|own|better|safer|the best|take over|win|great|good .)
(its|is|more|way|safer|better|stronger|dangerous|not good|bad|boring|fun|easier|funner)+ (fun|if|in|when|as|to|be|a|for|go|farm|it|is)* (together|team|duo|as a team|with friends|with NUM)
(lets|we|CAN we|and)* (split|share) _ (xp|points|score|kills|food|it)
(lets|we|youandme) AX* (dominate|rule|conquer|take over|win|own|run|protect) (EVERY|the|this|it|map|server|together|eachother|base|our .)*
(TEAMN|join|FOLLOW|friend|friends|come|TEAMV|myfriend|withme|join ME)+ or (ill|i|die|else|im|you|get|be|HARMA|nah|no|leave)
i (have|got) (nobody|no friends|no team)
im _ (alone|lonely) .{0,3} (friend|join|come|be|FOLLOW|you|help|lets|TEAMV|wanna)
(welcome to (myfriend|the team|the .)|serve ME|obey ME|work for ME|side by side|back to back|same (side|team)|friends not food|as a team|(best|dream) team|FIGHT (for ME|withme|alongside .)|stronger together|good duo|we ride|all for one|squad up|wanna Q)
(who|anyone|someone) (WANT|is|up|down|else|CAN|to|a|for|be|in|my|here)* (TEAMN|TEAMV|myfriend|friends|friend|play|join|TEAMM|FOLLOW|withme|farm|together)
(only|instead|but) (TEAMV|FOLLOW|TEAMN|FRIENDN|TEAMM)
CAN you be one

[team 2 @81]
im all? lonely
(ru|you) in or out
[team 2 f @81]
(withme|together) >
[team 2 @81]
(we are|we|ur|you are|im) (on|in|my|a|the|ur|all|good)* (FRIENDN|TEAMN|TEAMM|urfriend|myfriend) (!is|are|was|has|left|died|lost|won|never|always|HARMD|INSULTA)

[team 1]
^ (friend|buddy|join|comeon|pal|together|better|go go|go go go|interested|deal) Q? $

[keepup 2]
(CAN|do you mind if|mind if|is it if|let|WANT|if) (i|ME|we) AX* (FOLLOW|FOLLOWG|come|tag along|join you|hide|stick|walk|hang|go withyou|be withyou|come withyou|stay) (you|withyou|along|around|behind .|EVERY|ur .|with .)*
(im|ill|i|let ME|ME|we) AX* (FOLLOWG|FOLLOW) (you|EVERY|ur .|along|behind) (wherever .{1,2}|everywhere|anywhere|around|Q)*
im FOLLOWG $
.{1,5} (i|ill) follow >
(im ur (biggest|number)? NUM? fan|(is there|got|have|any) room _ (ME|one|another)) .{0,4}
(at ur (service|command)|as you (command|say|WANT)|urs to command|yours to command)
i wont leave (you|ur side|ur .)
AX* (right|close)* behind (you|urfriend) >
^ (after|behind) you (NAME|VOC|SEP|theboss)+ $
^ (coming|going|FOLLOWG|riding|rolling)+ (withyou|you|along) .{0,1} $
< FOLLOWG >
(im|ill|i|we|and)+ AX* (go|come|walk|move|run|stay|stick|tag|hang|going|coming|walking|staying|sticking|be|right|always)* (withyou|to you|along)
coming with >
(where|wherever) you .{0,2} (i|ill) .{0,1} (FOLLOW|come|go)
(ill be|im|i am) (ur|the) (shadow|follower|tail) .?
(show|take|bring) ME _ (good|best|secret|safe) (spot|spots|place|places|way|farm)
be in ur shadow
< (guide|lead|escort) ME >
(lead|show|guide|take|bring|carry|give) (ME|a)+ (the way|way|where .|withyou|there|along|to .{1,2}|around|ride|home|path)+
(lead|show) (on|the way|way)
^ after you $
be (my|our|the) (leader|guide|captain)
(wait|slowdown|not toofast|toofast) (!myfriend) .{0,3} im? (FOLLOWG|FOLLOW|coming|behind)
(i|ill|im) .{0,2} (where|wherever) you go
< (on my way|coming) (!Q) >

[keepup 1]

[leave 2]
leave (ME|here) (alone|be|in peace|here|then|and .{1,2})*
(you dont (need|have|gotta) to? .{0,2} (FOLLOW|withme|stay|be here)|NEG helping|better off (without|alone|solo)|i (want|need|like|gotta) you to? (go|leave|gone|out|away|stay away)+|i NEG (want|wanna|need|like) _ see you|(ur|you) NEG (welcome|belong|wanted|invited|needed|myfriend|TEAMM)|(ur|you) always withme) .{0,2}
im NEG (urfriend|ur FRIENDN) (anymore|go .|leave .|and .{1,2})
WANT? a? break (from|withyou) you?
(i? NEG WANT* (play|be|TEAMV|go|hang|stay|work|FARMV) withyou|(keep|WANT|give ME|some|a|ur|more)+ distance|(ru gonna|will you|why|you) FOLLOW ME (all|everywhere|the whole|forever)+|i (was|got|came) here first) .{0,1}
(go|play|continue|carry)+ on? without ME
STOPV (being|always|RUNVG|TOGOG|looking)+ (after|behind|for|at) ME
NOT (come|go|run|coming) (after|behind) ME
(^ (i|we)? NEG need you|< (go|get) .{0,3} (side|corner|base|home|spawn|place|spot|area|server|else|came|map|way)) .{0,2} $
you FOLLOWD ME (enough|long|SEP)+
STOPV with? _ (FOLLOWG|CHASEG)
(i|im|we|have|had|got)* (enough|tired|sick|bored|fed up) (of|withyou) you?
(FOLLOW|bother|annoy) (SOME|someoneelse) ur own size
NOT AX* (FOLLOW|FOLLOWG|CHASE|CHASEG|BOTHER|BOTHERG) (ME|people|everywhere|around)
STOPV (TOGOG|FIGHTG|circling) _ (withme|tome)
STOPV .{0,2} (tooclose|orbiting|circling) .?
((our|we) .{0,2} (part|(split|separate) (!.{0,2} (THING|FOOD|score|kills|farm)))|(ur|you|EVERY|always|come)+ .{0,2} tooclose|(find|go|get|FOLLOW|bother|join) .{0,1} someoneelse) .{0,3}
(get|go|stay)? (out of|off|outta) my (house|zone|land|lawn|yard|base|territory|area|spot|farm|turf|room|garden|property) NAME?
(this|that) (side|half|part) is (mine|urs|ours|taken)
somewhere (else|better) to (be|go)
NEG working out
no followers
i CAN (do|make|handle|win) (this|it|that) (without you|alone|solo|by myself)
(give|need|want|like) .{0,2} privacy
i NEG (need|want) _ (babysitter|bodyguard|shadow|follower|nanny)
no _ FOLLOWG .?
(lets go|our|we|AX)* (separate|own) ways
go (FOLLOW|with|bother|annoy|play with|chill with|talk to|find|copy) (HIMO|captain|EVERY|myfriend|the .|SOME)
(find|get|pick|choose|try) (ur own|another|SOME) (spot|place|area|farm|server|corner|FRIENDN|FOOD|base|side|room)
(stay|keep|get|go) (on|to|in|back|back to|over)+ ur _ (side|half|area|base|corner|spot|own) (of .{1,2})?
(keep (walking|moving|going)|move on|step off|nothing to see) .{0,5}
(end of|out of|off|leave) _ (TEAMN|myfriend|friendship)
CAN you mind leaving
(ur|you) ((BOTHERG|in my (spot|area|base|farm|zone|corner|place|space)|on my .) (ME|again|here)?|fired|dismissed|free|kicked|out (!of (the (map|world|way|game|wall|maze)|range|sight))|off|NEG (in|on|part of|with)|banned|no longer)
(this|that|these|those|the|it) (spot|place|area|zone|farm|corner|FOOD|THING) (is|are) (mine|taken|occupied|private|ours)
^ (this|that|it|these|those|is|are|SEP)* my (spot|place|area|zone|farm|corner|squares|land|base) (NEG .|SEP|go .{0,2}|find .{0,2}|leave)* $
you? FOLLOW ME (much|everywhere)
(NOT|you (no|dont)) AX* (FOLLOW|FOLLOWG|CHASEG|BOTHERG) (!OBJ|EVERY|you|NAME)
NEG (come|get|go|stand|stay|be|walk|move|stick|approach|stare|look|sit|run) _ (ME|withme|near|closer|close|here|over|back|tome)+ (again|anymore|ME)*
STOPV (coming|getting|being|looking|staying|sticking|staring|sitting|walking|crowding|following) _ (ME|withme|near|closer|close|here|over|back|that|tome)*
(go|get|fly|run|drive|walk|stay|keep|back) AWAYW (from ME|from (here|my .|THING)|of here|here|and .{1,3}|bot|NAME|,)*
^ (you|CAN you|you CAN|and|then|TAIL|please|bye|SORRY)* go (TAIL|to .{1,2}|do .{1,4}|play .{1,4}|bother .{1,4}|then|ur .{1,2}|over there|farm .{1,3}|somewhere .|home|on ur .{1,2}|alone|please|that way|back|other way)* $
< (leave|shoo|scram|begone|dismissed|unteam|unfriend|bug off|buzz off|beat it|kick rocks|get out|take a hike|back off|get lost|off you go|run along|vamoose) (FILL|you|noob|then|this .{1,2}|my .{1,2}|the team|here|forever|SEP|or .{1,3})* $
i (dont wanna (TEAMV|be|play|FOLLOW|help) .{0,4}|(dont|no) (need|want) .{1,2}) anymore
(go .{1,3}|(go|find|bother|FOLLOW|play|look|CHASE)+ _|FOLLOW) someoneelse
(release you|NEG close)
leave >
(stay|keep|get|back|hold) (away|back|out|ur distance|distance|far|over there)
(you|ur) AX* (leave|stop FOLLOWG|go home|be free|go away|go TAIL* $) (TAIL|home|back|away|and .{1,2}|do .{1,3}|ur .{1,2})*
(we|i|ur|im|you|they)+ (NEG|longer)+ _ (TEAMM|urfriend|myfriend|FRIENDN|TEAMN|TEAMV|together) (SEP? (go|leave|get lost|stay away)|anymore|any more|any longer)
no longer (a team|TEAMN|FRIENDN|need .{1,2}|want .{1,2})
i (dont|no) (need|want|like) (you|ur .|a (bodyguard|follower|shadow|tail)|company|followers|withme|anyone|FOLLOWG|to be FOLLOWD)+ (anymore|here|withme|followed|around|near .|to .{1,3}|on .{1,2}|FOLLOWG .|go away|help)*
(i|im|ill|we) (wanna|want|need|prefer|play|playing|farming|work|working|go|going|like|better|rather|gotta|am|better off) _ (alone|solo|by myself|on my own|my own way|own way|lone wolf)
(im|i|we|going|better|play|go)* solo (only|today|from here|is .|player)*
(we|friendship|friends|the|TEAMN|partnership|partners|teaming|this|our|myfriend)+ _ (over|ended|done|finished|not working|isnt working|ends|broken|cancelled|off|no more)
(im|i|we|ill|lets) AX* (leave|leaving|breaking|break|quit|quitting|end|ending|part|done|split) _ (the|this|ur|our|ways|with|being|up|you|here)+ (TEAMN|friends|friendship|you)*
(release you|be free|set you free|part ways|split up|(mission|job|work) is? (done|complete)|we? are done|we done|its over between us|mind ur own?|not close|personal bubble|get off my .{1,2}|find ur own .{1,2}|get ur own .{1,2}|do ur own .{1,2}|bye go|shoo|that is over|end the .{1,2})
(find|go|get|play|make|FOLLOW|bother|choose|look for)+ (ur|somewhere|another|someoneelse|new|a|own|other|different|with|to)+ (own|spot|place|area|corner|FRIENDN|leader|else|way|TEAMN|farm|THING)+
(HIMO|INSULTN|friend|anymore|over|done|SEP|alone|ur .|friends) _ go >
enough FOLLOWG
i (no|not|NEG WANT) you (here|near|around|with ME|withme|on my .|in my .)
i AX* (play|do it|be|walk|good|fine|work|better|FARMV|happy|safer|handle .)* (alone|solo|by myself|on my own|without you|without help)
FOLLOW (HIMO|EVERY|SOME) _ NEG ME
why (ru|you|do you|always|keep|is NAME|NAME)+ (FOLLOWG|CHASEG|CHASE|FOLLOW|near|withme|copying|staring at|behind) (ME|around|everywhere)?
(you|ur|keep) (keep|always|scare|take|steal|scaring|stealing|taking|eat|eating|ruining|blocking|robbing|HARMG)+ (away|all|my|the|every)+ (FOOD|kills|kill|farm|spot|THING|game|score)

[leave 1]

[come 2 f]
^ (AX|TAIL|then)* (come|cmere) (faster|over|on|back|a|little|more|up|down|closer|close|nearer|to ME|to my .{1,2}|to the .{1,2}|to us|to him|to here|in|inside|this side|see|look|there|TAIL)* $
(come|cmere) _ (here|closer|close|nearer|ME|my .{1,2}|over|back|inside|side|see|look|tome) (again|NAME)*
(get|move|be|go) tome
come (on|over|back)* to (himp|theboss|the .|NAME)
i AX* show you (something|smth|this|a|NUM)* (something|secret|place|thing)
(get|move|run|go|hurry|swim|roll|drive|return|be|jump|walk|step|slide|fly|hop|crawl) (over|up|ur (butt|tank|self)|right|a|to|in|out|down|back|inside|little)* (here|closer|nearer|ME|my side) EVERY*
(CAN|could|will|would) (SOME|EVERY|anyone|you) (come|get) (over|to)? (here|ME) .{0,1}
(hurry|hurry up) (and|SEP)? come .{0,1} >
^ find ME .{0,2} >
^ (return|back|cmere|here|to ME|over here|gather|regroup|assemble) (TAIL|NAME|SEP|myfriend|come|ME|to ME|around)* $
^ (over|im|come|to|look|TAIL|NAME)+ (here|to ME) (TAIL|look|come|NAME|SEP)* $
i (need|want) you (here|over here|close|closer|back|to come .{0,2})
meet ME
come say .
^ come (in|into|inside) .{1,3} $
im (at|in|on|near|by) .{1,4} come
swing by .{0,3}
(to|on) my (position|location|place)
(bring|get|drive) (ur TANKN|yourself|ur self|it) (here|over|to ME)+
(gather|regroup|group) (up|on ME|withme|here)+
(turn|come|look) (around|back)
come AX* (show|see|look|check)

[come 1]
[come 2]
^ coming Q $

[wait 2]
wait (for .{1,2}|ME|a .|here|there|until .{1,3}|till .{1,3}|on|up|right|NUM .|TIMEW|with .|by .{1,2}|at .{1,2})+
STOPV RUNVG .{0,2} (slow|wait|stay)
i (cant|CAN NEG) (keep up|catch (you|up)|FOLLOW you? .{0,1}) .{0,1}
(!never|would|NEG) . wait >
hold it
(guard|camp) here
< wait (im|i|let|ME|you|dont|SEP|(TAIL|NAME|SEP|wait|for|ME|TIMEW|a|NUM)* $|(SEP|TAIL)* stop >)
(stay|stand|remain|sit|keep|hold|chill|park|camp|freeze) (here|there|right|where|ur|this|in|place|on|put|behind|outside|position|ground|the|spot|down)+ (until .{1,3}|for .{1,2}|you .{1,2}|and .{1,3}|with .|TIMEW|a)*
< (stay|freeze|pause|hold|slower|slowdown|stand|slow|easy) (TAIL|there|down|a|NAME|for .{1,2}|your .|ur .)* $
(dont|not|never|no) AX* (move|go|leave yet|run|run away|speed|hurry|FOLLOW yet) (there|anywhere|until .{1,3}|toofast|without ME|for .{1,2}|TAIL)*
(slowdown|(slow|slower|slowly) (down|there|a|little|for .)) _
(ur|you|go|move|drive|going|run)+ toofast (for ME|for .)*
^ toofast (for ME|TAIL|SEP|wait)* $
stop (there|right there|moving $|here|and wait|going $|walking|RUNVG (around|away|there)?|for .{1,2})
NEG toofast
(give|gimme|need) ((ME|i|a|NUM|one|some)+ TIMEW|(ME|_)+ time >)
let ME (upgrade|catch up|pick|choose|finish .{0,2}|get ready|think|check .{0,2}|do .{1,2}|find .{1,2}|see .{1,2})
(guard|watch|hold|defend) (this|here|the|that|our|my) (spot|place|base|area|position|door|corner|gate|line|food|farm)
(im|ill) (almost|be right|be|back|right)+ (there|back|ready|in .{1,2})
(brb|be right back|back in .{1,2}|be there soon)
(gonna|ill|im) be afk .{0,3}
stand by
^ (time out|timeout|time) >
[wait 2 @78]
dont .{1,2} without ME
[wait 2]
(almost|nearly|not) ready
(dont|not) rush .?

[stop 2]
^ (TAIL|you|CAN|and|better|time to|i said|told you to|NAME|SEP|please)* STOPV (it|that|this|TAIL|doing|what|you|ur|are|there|everything|STOPV|the|being|like|please|with|spam|spamming|talking|annoying|weird|then|NAME|SEP|bot|THING|or .{1,2})* $
^ AX* (quiet|silent|silence|shush|shh|hush) >
< (enough|quit|cease|halt|cancel|abort) (is enough|TAIL|of .{1,2}|that|with .{1,2}|it|SEP)* $
(stop|quit) (it|doing .{1,2}|that|this|spinning|spamming|talking|yelling|making .{1,3})

[move 2]
< move (over|a|little|away|back|aside|to|the|side|or|die|out|TAIL|ur|tank|there|from here|left|somewhere|further|forward|up|ME|move|butt|along|himp|it|NAME|SEP|one|step|THING|faster)* $
move (over|aside|out|away|back|a|a little|to the side|ur .{1,2}|from .{1,2}|left|right|off)
AX* ((out of|outta|off|from) (my|the) (bullets|room|screen|door|exit|entrance|corner)|(out of|outta|off|from|in) (my|the) (face|view|shot|line|fire|path|sight)) (!i|ill)
NOT AX* (stand|standing|sit|sitting|walk) (on|infront|over|against|there|intheway)+ (ME|of ME)?
< (step|slide|shift|scoot|scooch|back|move|get) (away|over|aside|off|up|left|right|down)+ >
i cant (pass|get by|see ;|see (withyou|because (ur|you|of)|(ur|you) (ur|HARMG|blocking)))
^ (space|room) >
(EVERY|you|ur|himp|get|move|out|go|keep|stay|please|dont|be|stand|standing|THING|is|are|clear)* intheway (EVERY|NAME|or .{1,3})*
(clear|make) _ (way|room|path|space)
(ur|you|EVERY|THING|himp|NOT|always|keep|ur .)+ AX* (blocks|infront|PUSH|PUSHG|sitting on|standing on|hugging|on top of|stand|squish|leaning|rubbing|pin|pinning|hogging|trapping) (ME|the .{1,2}|my .{1,2}|into .{1,2}|on .{1,2}|there|here|in .{1,2}|against .{1,2})*
(get|take) off (ME|my .)
im (stuck|trapped) (because|between|behind)? of? (withyou|you|ur|move)
i (cant|couldnt) (move|pass|get out|get through|turn|breathe|leave) (withyou|because|ur|you|through|past|by|in|around)+
(CAN|give|need|want|make|more|leave|some|a|ME|little|i|get|have|my|own|personal|for|elbow)+ (space|room|way)
(coming through|step (aside|back)|back up|scooch|scoot|budge|excuse ME|watch it|watch where (ur|you) .{0,1}|hands off|dont touch|off ME|spread out|dont push|< too? crowded)
(let|lemme) ME? AX* (through|pass|out|by|past|in|squeeze|(get|go|come) (through|past|out|by|in))
(i|im|we) (cant|couldnt|tryna|gotta)+ (get|pass|squeeze|fit) (out|through|past|by|in|around)
(get|keep|take) _ (THING|FOEN|butt|guns)+ (off|away|out|from)
CAN you move
(step|move|slide) _ (side|left|right|back)
^ (give ME)? _ air >

[help 2 f]
^ (TAIL|and|i|need|want|NAME|SEP|come|please|a|little|some|of|god|no|any|CAN)* (help|sos|mayday|medic|healer|backup|emergency|assistance|assist|heal|rescue|protection|support) (TAIL|help|ME|needed|over here|over|wanted|Q|im .{1,3}|i .{1,4}|out|withme|with this|sos|NAME|SEP|against .{1,3}|on ME|on my .{1,2}|mayday|(him|HIMP|theboss|SOME) (is|are) .{1,3}|before .{1,3}|or .{1,3}|somebody)* $
(the|a|this|that|some) (!lag|game|ping|map|wifi|heat|music|sound|sun|school) . (is|keeps|are|wont stop) (CHASEG|HARMG|HARMOG|FOLLOWG|on|after) ME
((hope|wish) (SOME|EVERY) (HELPS|comes|CAN)|(CAN|you)* help ME (get|run|go) (away|out)|(HIMP|SOME|FOENS) (has|got|have|jumped|ganked|cornered|trapped|surrounded|found|catch|caught) ME) .{0,3}
((him|SOME|FOENS|NAME|theboss) (is|are|comes|come|came)? (here|behind ME|withme)|SEP|NAME|^|need|send|want|some|please|coming|ME|Q|him|himp|withme|dying|die|dead|toofast|THING|gone|here|percent|left|health|hp|stuck|trapped|low|aaah) help >
theboss _ (behind ME|withme|after ME|on ME|CHASEG ME) .{0,1}
(TAIL|im|we are|being)* under attack
(hurry|SEP|aaah)+ (FOENS|HIMO|SOME) (is|are) (here|coming|close|near|tooclose|on ME|at ME)
i NEG AX* die .{0,1} (help|save ME)
(make sure|see that) i NEG die
i (cant|CAN NEG) (get away|escape|run away|run|lose him)
(him|himp|SOME|FOENS) (come|comes|came|coming|is here|here) _ (HARMA|GETV|FIGHT) ME
(CAN|DO|why|wont) (you|someone|anyone|EVERY|NAME) (NEG|come)? HELP (ME|out)? _
(i|we|need|want|send|call|request|get|calling|requesting)+ _ (help|backup|healer|medic|healing|heal|assistance|support|reinforcements|saving|rescue|protection) (here|from .{1,2}|over here|please)*
ill die _ $
make (HIMO|SOME|EVERY) (stop|go|leave) (away|HARMG ME|SEP)*
^ _ hand >
AX* (HELP|HELPS|to HELP|come HELP) ME
(OTHER|EVERY|INSULTN)+ (all|keeps|keep|always|BE|gonna)* (HARMOG|CHASEG|FOLLOWG|FIGHTG|HARMX|CHASE|after|onto|jumping|ganging|teaming|coming|spamming|coming for|coming after|coming at) _ (ME|myfriend)
((HIMP|SOME|FOENS|EVERY) (WANT|is|are|AX|always)+|NAME (is|wants|wanna|gonna|will|keeps|tryna)+) (HARMAX|CHASE|GETV|FIGHT) ME
(OTHER|EVERY|boss)+ _ (coming|running|heading|right|close|closing in|behind|on|after|around|everywhere|almost|chasing|right behind|got|near)+ (for|to|after|behind|at|on|towards|near|around)* (ME|my tail)
im (being|getting|under|in|gonna|almost|all|about to be|about to get|got)* (HARMD|HARMOD|CHASED|jumped|attack|fire|siege|surrounded|outnumbered|trouble|danger|overrun|stuck) (by .{1,3}|here|in .{1,2}|on .{1,2}|and .{1,3}|help)*
(i|we)? (got|am|get|was|have|are|being)+ (trapped|cornered|surrounded|outnumbered|ambushed|jumped|attacked|ganged up on)
(dont|never) let (OTHER|EVERY|it)? AX* (HARMA|CHASE|FOLLOW|GETV|win) ME
dont let ME (die|dead|alone|go|down)
(get|keep|make|pull|push|drag|lure|distract|scare|draw|chase|stop) (HIMO|EVERY|SOME|these .|those .|this .|that .|FOENS) (off|away|out|from|busy|leave|to stop)+ (ME|from ME|of ME|of here|my .{1,2})*
(HIMO|EVERY|SOME|FOENS) (is|are) .{0,3} (to|and|gonna|tryna) HARMA ME
(stop|block|distract|slow|hold|scare) HIMO (from HARMG ME|before .{1,3}|for ME|off)
(give|lend|need|want) (ME|i)* a hand
(GUARD|save|help|rescue|hide) ME (from|against|before) .{1,3}
keep ME (alive|safe)
((HIMP|NAME) (wont|doesnt|never)|HIMP NEG) (stop|leave|let|give) .{0,2} (ME|alone|go|up|FOLLOWG|CHASEG|HARMG)
(im|ill|i)+ AX* (die|dying|dead|HARMOD) (here|alone|soon|and .{1,3}|help|if .{1,3}|without .{1,2}|again|where .{1,3}|come .{1,3}|save .)
i (cant|wont) ((make it|survive|do this|escape|hold|get out|get away|outrun|beat|take|handle|do it|fight|win) .{0,2} (alone|much|help|longer|on|HIMP|out|here|by myself|without .|this)|(make it|survive|last|live) >)
OTHER _ (strong|big|toofast|many|much|good|hard) (for ME|for us|help|i cant .{1,2})+
(who|anyone|someone) AX* HELP ME?
im (dying|almost dead)
< i (cant|couldnt) (move|get out|escape|breathe) >
HELP ((a|an) (BRO|FRIENDN|noob|girl|sister|poor .) out?|ANYONE|asap)
im (bleeding|burning|fading|falling) out?
i cant (shake|lose|get rid of|escape) HIMO .?
(someone|EVERY) do something
i CAN use _ (hand|help)
< hide ME >
(HIMP|SOME|FOENS) (WANT|WANNA)* ME (dead|die|gone)
OTHER (wont|doesnt|never) (stop|leave) (HARMG|CHASEG|ME|alone|FOLLOWG)* >
im being (FOLLOWD|CHASED|HARMD|HARMOD)
big trouble

[help 1]
^ (him|himp|someoneelse) is (coming|here|close|toofast) $
^ aaah $

[attack 2]
(lets|we|WANT|EVERY|AX|first|help|someone|youandme|together|who|NAME|lets go|withme|FRIENDN|myfriend|team up and|be friends and)* (HARMA|CHASE|FIGHT|GETV|surround|avenge|take (out|down|care of)|get rid of|deal with|go (for|after|get)|finish off|gang up on|team up on|2v1|flank|circle|charge|hunt down|aim (at|for)|focus? fire (at|on)|focus on|team on|push|bait|jump on|rush|sic|attack on) AT? (HIMO|HIMP HIMO) (dead|down|with .{1,2}|withme|withyou|together|for .{1,2}|first|before .{1,3}|from .{1,2}|or .{1,3}|and .{1,3}|NEG ME|hard|out|out there|instead|over there|NAME|EVERY)*
(lets|we|CAN|you|go|start|keep|we are|were|im|help|need|i|need you|need help|want help|wanna)+ AX* (HARMG|HARMOG|FIGHTG|CHASEG) AT? (HIMO|HIMP HIMO)
HARM AT? (EVERY|noob|the (others|rest|enemies|other .)|everything|FOENS)
(HIMO|NAME) is ((almost|half)? (LOW|one shot) (go|get|HARMA) .{0,1}|one shot)
one shot (HIMO|NAME)
finish (job|the job|HIMO|NAME)
help ME AX* (HARMAX|FIGHT|GETV|CHASE|deal|with|against|on|take down|out) AT? _ (HIMO|EVERY|the .{1,2}|COLOR .?|SIZE .?|these .|those .|some .|FOENS)
(help|need|want|looking for|come)+ (some|a|ur|you|to|help|hand|backup|more|ME|i|we|someone|people|anyone|and)* (HARMAX|FIGHT|with|against|GETV|for)+ AT? (HIMO|EVERY|FOENS|COLOR) (!homework)
OTHER (must|gotta|should|needs|need|deserves|will|gonna)+ _ (die|destroyed|stopped|killed|pay|go down|punished)
i (hate|want) HIMO (dead|gone|killed)
(HARMA|take out) _ (drones|traps|minions|drone)
HARM it
make HIMO (pay|suffer|cry|bleed|dead|die)
(send|use|put|aim|point) .{1,3} (at|on) HIMO
teach HIMO .{1,3}
(wipe|clear|blow|bring|cut|burn|shut|ambush|crush|smash|trap) HIMO _
(blow up|wipe out|bring down|wipe|ambush|crush|smash) all? HIMO
(EVERY|guns|fire|eyes|(EVERY|together)+) on HIMO
HARMA my (enemy|enemies|target|rival)
(HARMA|raid|capture|take) (the|ur|HIMO|COLOR|their|his|enemy) base
let (nobody|HIMO) (pass|through|escape|die|bleed)
HARMA (that|this|the) thing
(TEAMV|gang|FRIENDN) up? (on|against|vs|versus) HIMO
i (want|need) you to HARMA (HIMO|SOME|EVERY|FOENS|the .)
lets AX* (attack|kill|charge|hunt|raid|fire) >
(< (after|on)|distract) HIMO >
fire at will
(i|ill|you|NAME) (distract|bait|tank|lure|hold|flank|take) (HIMO|.) and? (you|i|ill) (HARMA|flank|GETV)
(you|i|ill|we) (HARMA|GETV) (HIMO|EVERY|COLOR|(!ME) .) and? (you|i|ill|we) (HARMA|GETV|distract)
i (cant|couldnt) (HARMA|GETV|FIGHT|handle) HIMO (alone|by myself|solo|without .|myself)
dont let (HIMO|EVERY|FOENS) (go|escape|get|run|leave|live|heal|pass|away|flee|survive|win) .{0,1}
< (charge|get HIMP|HARMA back|open fire|HARM|HARMA HIMP) (TAIL|together|him|at once|with ME|withme|the|NAME|SEP|attack|kill|for ME|go|back)* $
(lets|we|wanna|CAN we) AX* (HARMA|HARMG|CHASE) (noob|the others|some .{1,2}|the enemy|players|tanks|someone|someoneelse|at .|anyone|FOENS)
revenge (on|for|against) (HIMO|EVERY|ME|myfriend|my .)
(avenge|HARMA HIMO for) (ME|my .|myfriend)
OTHER (HARMD|HARMOD|stole|insulted|HARMS|took) (ME|my .|myfriend) .{0,3} (HARMA|get|help|avenge|revenge|lets)

[attack 2 @79]
(stop|block|slow) HIMO

[attack 1]
(you|i|ill|we) HARMA (from|on|at|the)* (left|right|behind|front|side|top|below|bottom)
^ (him|himp|there) is? (over there|right there|there) $

[bye 2]
(BYE|gotta go|off to bed|bed time|time for bed|logging off|signing off|(got|have) school|head out|heading out)
good night
see (you|NAME|youall) (later|soon|tomorrow|around|next|again|then|on .|in .|tonight)
^ (TAIL|SORRY|well|and|GG|THX)* (im|ill be) (out|off|leaving|gone|done|logging off|quitting|heading .) (TAIL|bye|for .{1,2}|to .{1,2}|soon)* $
(gotta|gonna|must|time to|(i|im|ill|we) AX*) (go|leave|sleep|run|eat|log off|get off|quit|stop playing|going) (sleep|bye|home|to (bed|sleep|school|work|eat|dinner|the .|do .)|eat|soon|bed|dinner|off|school|mom .{1,3}|myfriend .{1,3}|for .|its .{1,2}|do .{1,2}|and .{1,2}|sorry|EVERY)
^ (i|im|ill|we|sorry|TAIL|think|and|guess|gotta|NAME|must)* (off|out|leaving|going|logging off|quitting|done|quit|leave|go|heading .) (TAIL|home|to|bed|sleep|for|out|off|bye|school|soon|eat|then|tonight|the|game|NAME|a|while|sorry)* $
time (to|for) (go|bed|sleep|school|leave|dinner|eat|lunch|homework)
^ _ last (game|round|one|match) >
(take care|until next time|talk (to you)? later|(one|this is|its|my) last (game|round|one)|have (a|fun)+ (good|nice|great|fun|day|night|one|evening|time|rest|week|weekend)+|good (game|games) (bye|night|EVERY)|enjoy ur .|farewell|sweet dreams|catch you later|safe travels|rest well)
i (should|gotta|must|need to|wanna) (sleep|rest|study|leave|go) >
(gotta|gonna) go? (eat|sleep|shower|study|work|run) .{0,1} >
last (game|round|one|match) (then|and) .{1,2}
until next time .{0,2}
nice (playing|talking|meeting|teaming|chatting) (withyou|you|with .)
(myfriend|dinner|food|mother|lunch|breakfast) (says|time|calling|needs|wants|called|calls|ready|yelling) .{0,2} (bye|gotta go|go|gn)
ill? AX* back (later|soon|tomorrow|in .{1,2}|tonight)

[why 2 @85]
why (did|would) you (leave|quit) (ME|the|ur|my|our) .{0,2} $
why (did|would|have|has|do)? you (!AX* (stop|go|leave|turn|stand|spin|move|come|wait|pick|stay|run|hide|TEAMV|FOLLOW|CHASE|FOLLOWG|NEG|always|keep|RUNVG|SCARE|INSULTA)) .{1,7}
why (HARMA|HARMD|HARMOD) ME .{0,2}
[why 2]
why (DO|ru|you|EVERY|must|always|keep|people|no|the|have|was|bother|ME|like|do you|every|would|ur|being|acting)* AX* (HARMAX|HARMD|HARMOD|FIGHT|FIGHTG|hate|mean|angry|mad|lie|lied|do|CHASEG|CHASE|like this|against|rude|evil|aggressive|cruel|toxic|upset|hostile|NEG friendly|did|treat|this|that) (AT? ME|this|that|it|at ME|to ME|with ME|withme|noob|friendly|innocent|SIZE|new|Q)*
why (ME|always|the hate|hate|mean|mad|angry|do that|do this|would you|this|that) (ME|Q|always|not .|and not .|TAIL)*
why (HARMA|HARMG) .{1,2}
what (was|is) (that|this|it) (about|for)
^ .{1,8} why $
(what|why) (did|have|was)+ (i|we) (do|done|deserve|say|wrong) (to|you|wrong|that|ME|deserve|SEP|bad|this|it)*
what .{0,3} (that for|(against|problem with) (ME|people|tanks))
(was|is) (that|this) (necessary|needed|fair) Q?
(for what|what for|what reason|whats the reason) (Q|you|did|for|TAIL)*
(what (is|was) the point|_ (reason|motive) (you|for|why|to)) .{0,3}
(how|why) (could|dare) you (do .{1,3}|HARMA ME|this|that|NAME|betray .)*
(did|do) you AX* (HARMA|HARMD|HARMOD|FIGHT) ME (for|because|why|Q|like that)*
for what you AX* (HARMA|HARMD) ME
why (you|ru|is|the)* (no|not) (!moving|spinning|coming|FOLLOWG|leaving|doing|TOGOG|RUNVG) .{1,3}
why (!lonely|ru|DO|you) . >
why (ru|you|did you|DO you)+ (doing|do|did) (this|that|it) (to ME)?
why ru _ (after|mad at) ME
(any|the|a|one|good|what|for what|give ME)+ reason

[areyoubot 2]
(ru _|(tell ME if|DO you know) (ur|you|ru)+ .{0,2}|am i the only) (BOTN|real)
(is|does) (there|a|an|SOME)+ .{0,2} (BOTN|controlling|playing|inside|driving|behind) .{0,3} (you|this|that|TANKN|there|ur)
((do|am) i (talk|talking|speak|speaking|play|playing|FIGHT|FIGHTG|chat|chatting)|(i think|i bet|i know|sure|i feel like|must be)+ (ur|you)+|you (move|talk|look|act|sound|type|speak) like) _ BOTN
^ (TAIL|you|ur|a|u|real|or|is|himp|NAME|HELLO)* (BOTN|real|fake) (or|a|not|BOTN|real|fake|TAIL|you|ur|no|himp)* Q $
(BOTN|real|fake) or (a|real|not|BOTN|fake)+
((ur|you) NEG _ (real|BOTN)|there _ real)
any real .{1,2}
(prove|show|tell) .{0,5} (BOTN|real|alive|NEG .{1,2})
(say .{0,4} (BOTN|real)|(is|are) there _ (person|people|human|player|humans|players)) .{0,3}
do (bots|robots) .{1,3}
_ (this|that|EVERY|it|you|these|those)+ _ _ (BOTN|real) (or .{1,3}|in .{1,2}|here|playing|typing|behind .{1,2}|controlling .{1,2}|talking|inside)*
(CAN (bots|robots) (talk|chat|speak|think|feel|understand|read|see)|BOTN CAN (talk|chat|speak|type)) .{0,2}
ru (alive|real|programmed|automated|controlled)
(ru|you|ur) .{0,3} (code|metal|wires|circuits)
how .{1,4} (ur|you) .{0,1} BOTN

[doing 2]
what (ru|is|are|EVERY|you|we|ur|DO you|DO we)+ (doing|do|FARMVG|up|planning|looking|waiting|CHASEG|HARMG|HARMOG|building|tryna|gonna|making|upgrading|going|goal|plan|after|playing|busy) _
whatcha (doing|do|up)?
where (ru|you|are|we|DO|to|CAN|go|have|been|were|the)+ (headed|heading|off|next|to|leading|taking|go|run|RUNVG|TOGOG|been) (to|next|then|TAIL)*
where (were|have|was) you _ $
what is (the|ur|our) (plan|goal|mission|next move|move)
^ where (to|next|TAIL|we|you|go|NAME|SEP)* (to|next|go) >
(who|what) (ru|you|is NAME|do you|are we|HIMO)+ (HARMG|HARMOG|FIGHTG|CHASEG|FARMVG|FOLLOWG|waiting|looking|RUNVG|after)
any plans
what (will|gonna) you do .{0,2}
ru .{0,1} gonna (stand|sit|stay|wait|sleep|camp) .{0,2}
ru (FIGHTG|HARMG|CHASEG|going) (SOME|himp|theboss|to (the .|HIMO)|after .) >
what AX* we AX* (do|doing|play|build) (first|next|then|TAIL)*
what (do you|you) (wanna|want) (do|play|to do)
why (ru|arent|you|we|do)+ (always|not|all|here|keep)* (spinning|stopping|leaving|waiting|afk|turning|circling|stopped|alone|there|spin|move|stop|quiet|frozen|lost|stuck|TOGOG|not moving|here)
ru (going|heading) (to|home|left|right|there|somewhere) .{0,2}
why (did|do) you (stop|go|leave|turn|stand|spin|move|come|wait|pick|stay|run|hide) (there|away|back|moving|running|around|TAIL|like that|to .{1,2}|. $)*
^ (ru|you) TAIL* (afk|stuck|lost|busy|FARMVG|leaving|waiting|there|HARMG|looking|here|awake|sleeping|done|ready|TOGOG|winning) (somewhere|for (!.{0,2} (TEAMN|TEAMM|FRIENDN)) .{1,2}|Q|TAIL|or .{1,2})* $

[howareyou 2]
^ .{0,2} how (ru|you|is|do|have|has|was|did|been|goes|things|life|ur|are)+ (it|life|everything|things|ur|day|you|the|game|doing|feeling|feel|NAME|going|himp|TAIL|been|school|night|morning|team|farming|there|with you|withyou|SEP)* $
ru (fine|well|hurt|injured|tired|happy|good|bored|sad|hungry|having fun|enjoying|sleepy|sick|doing (good|well|fine|great))
im doing* (good|fine|great|well) (thx|SEP|and|how about|what about|how|you|ru)* (you|ru)
^ (everything|all) (good|well)? (over|there|with you|withyou|Q|FILL)* $
(whatsup|what is (new|good|happening|going on)|(how|what) about you|and you Q|(having|have) a? (good|nice|fun) (day|time|game)?)
doing (well|good|fine)
how did you sleep

[again 2]
what (do|does|did|you|ur|that|it|this)+ (mean|say|said|tell|type|write|talking|saying|talk)
what ru (saying|say|talking|on|typing)
^ (i|ME|wait|sorry|but|im|and|NAME)* (dont|no|not|didnt|cant|couldnt|never) (AX|quite)* (understand|get|understood|got|hear|read|catch|speak|know what|see (what|ur|that)) (you|it|that|what|this|ur|a|word|of|bot|language|english|ME|one|did|said|say|mean|the|message|NAME)* $
missed (that|what you .)
(repeat|type|explain|speak|SAY)+ _ (again|slower|one more time|slowly|once more|twice|in .|better|clearly|simpler|louder)+
< (repeat|explain|once more|one more time|again|speak clearly|rephrase|english|translate) (TAIL|that|yourself|it|this|what|for|ME|Q|the|once|more|SEP|please)* $
CAN you (repeat|say|explain|rephrase|type)
^ what (do you)? (want|need) Q? $
^ (im|this|that|ur|is|SEP|what)* (confused|confusing|unclear|lost Q) .{0,2} $
(makes|make|made|zero|NEG)+ sense (to ME)?

[laugh 2 @97]
(!STOPV) (im|i was)? (jk|kidding|joking|trolling|messing withyou|playing around|april fools)
(it|was|is|that|this)+ a (joke|prank)

[laugh 2]
(that|this|you|ur|it|is|was|make|made|making|cracking|got|im|HARMG|its|had)+ (LAUGH|funny|hilarious|ME laugh|ME up|laughing|crazy|insane)
(we|NAME) _ (did it|won|made it|got it|did that|survived|escaped|almost died|HARMD him|win)
i (did it|made it|survived|escaped|leveled up|finally .{1,2} >|almost died)
you (make|made|crack|cracked|keep)* ME (laugh|up|laughing)
.{0,2} (dying|crying|dead) (of|from) (laughter|laughing|LAUGH)
_ was? a* close (one|call)
finally .{1,4}
(this is|im having|its|having|much|such|this game is|that was|was)+ _ (fun|happy|epic|best|awesome)
(i|we) .{0,3} JOY+ $
im (happy|excited|glad|proud|clumsy|dumb|lucky)
(new record|best day|my best score (!is|was)|high score|im a pro|im pro|rip ME|oof|clumsy ME|silly ME|my heart|i cant breathe? LAUGH|good one|funny|dying of LAUGH)
im _ a INSULTN >
cant stop? laughing
look at HIMO .{0,3}

[sorry 2]
SORRY _ (i AX* (HARMD|HARMOD|HARMA|PUSH|bumped|pushed|blocked|touched|did|do|said|thought|took|stole) (you|ur .|that|it|this|you .{1,2})|wrong .)
(its|it|was|by|that|an|a|my|all|pure)+ (accident|mistake|mybad|accidentally|misclick)
(SORRY|mybad) (for (that|the last|HARMOG|the|my|taking|stealing|TAIL) .{0,3}|wrong (tank|target|guy|person|one|button)|(i|autofire|my) (HARMD|HARMOD|NEG see|NEG mean|was on) .{0,3})
(dont be|ru|you|stop being|NEG)* (mad|angry|upset) .{0,2} SORRY
i? NEG .{0,3} (on purpose|mean (it|to|that))
.{0,3} (HARMA|HARMD|PUSH) you by (accident|mistake|accidentally)
(not|wasnt|didnt|never|no|dont)+ _ (purpose|mean|intentional) (to .{1,2}|it|that|TAIL)*
i (didnt|never|not) (mean|see|notice|want|wanna) _ (HARMA .)?
(forgive ME|i feel bad) .{0,2}
((wrong|pressed|hit|slipped) _ (button|key|click)|my (hand|finger|mouse|KIN|key) (slipped|pressed|did|clicked|jumped|hit))
i thought (you|ur|it|you was|you were) _ (someoneelse|enemy|FRIENDN|theboss|bot|him|bad|HARMG .|mad|different .)
(wasnt|not) meant for you

[thanks 2]
THX (for _ .?|you .|much|NAME|EVERY)*
you (saved|helped|save|rescued) (ME|my .)
i owe you
NEG AX* (done|made|won|do|win|did) _ (alone|without you|solo|by myself)
(much|lots of|big|all my) love .{0,1}
(bless|love) you
i needed that
[thanks 2 @96]
THX (for NEG|not|for? NEG HARMG) ((!lets|but|CAN|interested|now|needed|today) .){1,4}
[thanks 2]
(how|that|is|ur|was|its|you|a)+ (kind|sweet|helpful|generous|lifesaver|angel) (of you|person|guy|one|to ME)?
(kind|nice|sweet|good|generous) of you

[praise 2]
GG
(ur|you|such|we)+ (TANKN|PRAISEN|crown)? (a|an|the|such|quite|like|my|super|real|are|was|is|looks|look|good|one|of|most|much|at|be|that)* (PRAISEA|big|huge|unstoppable|favorite|toofast|well) (PRAISEN|TANKN|at .{1,2}|with .{1,2}|for .{1,2}|and .{1,2}|you .{1,2}|bot|guy|EVERY|,)*
(PRAISEA|not bad|NEG bad) .{0,2} for (a|an|such a) .{1,2}
big (brain|iq|w)
how (do|did|ru|CAN) you .{0,2} (NEG die|survive|alive)
(PRAISEA|well) (PRAISEN|TANKN|brain|respect|played|done|fought|aimed|deserved|stuff|defense|HARMG|HARM|bot) TAIL*
(i|we|do|ME)* (like|love|jealous of|admire|respect|adore) (ur|how|the|you|this|that) (tank|name|build|style|play|you play|drones|guns|aim|color|skill|skin|gameplay|score|bullets|moves|way|skills|look|crown|team)
impressed
(GG|good job|PRAISEA PRAISEN) (on|with|against) .{1,3}
you (deserve|earned|deserved)
(you|ur) (play|HARMA|FIGHT|aim|drive|move|look|playing|did|played|have|got|dodge|handled|FARMV)+ _ (good|well|great|pro|amazing|king|god|nice|skills|skill|perfect|awesome|cool|insane|smart|better|big|strong)
(you|NAME|himp|EVERY|him) (HARMD|HARMOD|took|solo|did|carried|survived|made) .{0,3} (alone|solo|nice|respect|insane|crazy|amazing)
(how ru (PRAISEA|toofast|alive)|you (know|knew|learned) how to (play|FIGHT|HARMA|farm|aim)) .{0,2}
(we|EVERY|you)+ (did|played|play|make|made|are) _ (good|well|great|awesome|perfect|nice)
(what a|such a)+ .{0,2} (shot|play|save|beast|legend|player|move|pro|game|king|hero|god|kill|build|dodge|monster|goat|aim|team|combo|tank|round|fight)
(that|this|it) was a? (intense|PRAISEA)
(look at (that|ur|those)|mad) PRAISEN
you FIGHTD (well|PRAISEA)
you (saved|made) (the|my) (day|life|game)

[no 2 @83]
^ (NO|thx|NEG)+ (thx|SEP)* .{0,1} i (play|work|better|to|playing|WANT)* (alone|solo|by myself) .{0,1} $
[no 2 @81]
(NO|i|NEG|im)* NEG (need|want|wanna|like|do|in|a|be|for|to|any|join|into|the|more|interested in|with|your|ur|looking)* (TEAMN|TEAMV|help|TEAMM) (thx|sorry|today|with .{1,2}|withyou|here|allowed|SEP|for .{1,2})*

[no 2]
im NEG (interested|teaming|in|into|down)
^ (hard|big|strong|solid|def|absolute) (no|pass) >
no interest
(im|a|little)* busy
i (refuse|rather not|decline|pass)
(another|some other|next|not this)+ (later|time|next time|tomorrow|day)
^ (hard|ill)? pass .{0,2} $
im (good|fine|cool) (thx|alone|on my own|without .{1,2}|no .|for|like this|,|SEP)+
NEG (interested|for ME|a chance|happening|notnow|this time|yet|again)
< (not|obviously not|def not) >
< im (good|fine|cool) >
i NEG AX* (want|wanna|think|feel like it|trust (you|bots|anyone|that)|like (you|that|it)) (to|to .|join .{0,2}|it|that|TAIL)* $
i? (cant|wont) >
^ (TAIL|that is|thats|that|it is|this is)* (wrong|false|NEG true|incorrect|not right|a lie|lies|nonsense) >
heck no
no (thx|way|deal)

[yes 2]
(count ME in|im (in|down) $|got it|copy that|sounds (good|great|fine|cool|like .{1,2}) tome?|(good|great|nice) (idea|plan)|agreed|deal|why not|works for ME|fine by ME|accepted|understood|will do|on it|lets do it|as you wish|i do|true that|fair enough|exactly|true|correct|ur right|you are right)

[nobody 2]
(nvm|forget (it|about it|that))
wrong (chat|window|person|channel)
(i|im|was|we)* NEG (talking|talk|speaking|speak) _ (you|withyou)
(talking|talk|speaking) to? (solo|myself)
(dont|never) (listen|mind) to? ME
^ ignore (that|it|ME|this|what i .) .{0,1} $
(im|i was|was)+ (talking|speaking|thinking) _ (myself|loud|myfriend|someoneelse|my .|HIMO)

[hello 2]
^ (HELLO|SEP|Q)+ _ SOME (there|here|home|around|listening) .{0,1}
anyone (here|there|around|online)

[question 2]
^ (ru|you) (sure|serious|joking|crazy|kidding|for real|telling the truth|okay with that) >
CAN (we|you|i|people|EVERY|one|players) _ AX* _ (TEAMN|TEAMV) (here|in|on) .{0,3}
^ (HELLO|SEP|Q)* (answer|reply) (to|ME|my .|SEP|Q)* $
why (is|are|do|does|did|was|cant|doesnt|isnt|arent|wont) (the|this|that|there|HIMP|THING|my|it|i|bots|people|SOME) .{0,6}
.? (is|are) .{1,3} allowed (here|Q|in .{1,3})*
any (tips|advice|ideas|suggestions) .{0,4}
(teach|tell|show|explain) ME? (how|where (!to go)|what|about|the (rules|game|controls)) .{0,5}
^ (did|does|has) (you|we|i|.) .{1,5} $
is it safe over? there
ru (good at .{1,2}|in a (team|clan|squad)|coming back (!for (more|revenge)) .{0,2})
(did|have|do|you)+ you (HARMA|HARMD|see|seen|meet|found|find|HARMOD) _ (HIMO|SOME|EVERY|NAME|THING)
(CAN you explain (the|that|this|how|it)|whatsup with) .{1,3}
(do|does|did) THING .{1,4}

[none]
(i dont know|idk|i AX* know) (!_ (good|better|secret|safe|best)|you WANT to? (TEAMV|TEAMN|friends)|.{0,5} (come|FOLLOW|withme)) ((!pls|let) .){0,6}
((saw|seen|watched|heard) (HIMO|SOME|EVERY|NAME)|(i|we|you) used to) .{1,4}
((HIMP|SOME|FOENS) (let|lets) ME|im _ (leader|captain|boss|king) of the?|(HIMP|SOME|EVERY|people) LIKES) .{1,3}
STOPV (steal|stealing|taking|eating|ruining) (my|ur|the|EVERY|all) .
((HIMO|SOME|KIN|myfriend|FOENS) WANT to? (play|TEAMV|join)|(used to|CAN|WANT)+ be .{0,2} good) .{0,2}
((it is|its|HIMO is|is|THING|theboss) in (the|a)|let HIMO) .{1,2}
that is (how|the way|what) (it|things|life) (is|go|goes)
ill be .{1,3} (one day|someday)
^ _ was worth .{1,2} $
nobody AX* (HARMA|FIGHT|FOLLOW|HELP) .{0,3}
NEG go in? there
NOT AX* ((HARMAX|touch) (that|it|those|them) >|(HARMAX|FIGHT|FIGHTG|FOLLOW|FOLLOWG|CHASE|CHASEG|HELP|HELPG|GUARD|GUARDG|GETV|trust|bother|believe|listen) AT? (the|my|that|those|SOME|a|his)* (HIMO|EVERY|myfriend|THING|SOME|FOENS|NAME))
(HIMP|SOME|EVERY|FOENS) NEG .{0,3} (TEAMN|TEAMV|FRIENDN)
(NAME|HIMO|EVERY|TANKN) (is|are|was|looks) _ (PRAISEA|big|FRIENDN|myfriend|TANKN) (tank|player|guy|TAIL|name)* $
(you SAYT (you|we|i|ur|im|NEG)|(i|we|HIMP|SOME|EVERY) (got|get|was|were|been)+ (HARMD|HARMOD)) .{0,4}
(!(NAME|EVERY) NOT HARMA (ME|my .))((you|ur) (HARMD|HARMOD|FIGHTD|FOLLOWD|CHASED|HELPD|GUARDD|GETVD|PASTV|didnt|never)|(OTHER|EVERY|i|we) (NEG|always|almost)* (HARMD|HARMOD|FIGHTD|FOLLOWD|CHASED|HELPD|GUARDD|PASTV|GETVD)) (AT? (ME|HIMO|EVERY|NAME|THING)|(a|the|my|ur|some|NUM|all) .|it|that)?
i AX* (FOLLOW|CHASE|HELP) (HIMO|SOME|myfriend|THING)
(HIMP|EVERY|SOME|myfriend|FOENS|NAME) (is|are|was|were) AX* (HARMG|HARMOG|FIGHTG|FOLLOWG|CHASEG|HELPG) (HIMO|EVERY|SOME|myfriend|THING|you)?
((him|himp|someoneelse|EVERY|SOME|FOENS|theboss (doesnt|wont|cant)) NEG? AX* (NEG|HARMAX|FIGHT|FOLLOW|CHASE|HELP|SAY|like|want|need)|you NEG AX* (HELP|SAY|like|want|need|know|get|understand|care|listen|answer)) (HIMO|EVERY|SOME|myfriend|THING|ME|you)?
(i|we|you|HIMO|EVERY) (was|were|had)+ _ (TEAMN|friends|TEAMM|friend|enemies|enemy|myfriend)
(run|get|go|stay|keep|move) AWAYW from (HIMO|the .|SOME|EVERY|THING)
hope (i|we|you|it) .{1,5}
my .{1,2} (is|are|was) _ (INSULTN|INSULTA|lagging|weird)
(HIMP|SOME|NAME) justcame
AX* (HARMAX|FARMV|FARMVG|GETV|find) AT? (the|this|that|those|these|all|some|a|my|more|COLOR|SIZE|NUM|other)* (THING|FOOD)
leave (HIMO|EVERY|myfriend|my|the|THING|FOENS|SOME)+ (alone|be|for .{1,2})?
(HIMP|SOME|myfriend|FOENS) (ISW|HAS|LIKES|wants|plays|looks|seems|thinks|knows|always|never|keeps)+ _ (withme|myfriend|friendly|INSULTN|INSULTA|PRAISEA|(!WISHW) .)?
(i|im|need|want|help|with|my|the|in|for|on|at|have|do|doing|got|weak|bad|good|to|play|watch|a)* OFFL

`;

export const SMALL = `
[laugh 2]
^ .{0,8} (ME|my|i|im|omg|this) .{0,8} LAUGH+ $
[praise 2]
^ (you|ur) .{1,8} wow $
[question 2]
< (what|who|where|when|how|which|why|whose) .{0,14}
[stop 2]
< STOPV (!lag|lagging|the) . .{0,3} $
[question 2]
(do you (have|know|like|love|play|think|see|remember|speak|hate|live|got|feel)|(tell|show|teach) ME) .{1,6}
(where|what|which|who|how|when) .{0,2} (is|are|does|did|was|do i|can i|CAN i|i|the|much|many|far|long|old|big|best|to) .{0,8}
^ (FILL|HELLO|and|but|then|sorry|SEP|NAME SEP)* (is|are|am|was|were|did|do|does|has|should|ru|could|would|can|have|will) (i|you|HIMO|EVERY|it|this|that|there|the|we|NAME|my|ur|FOENS|SOME|a|TANKN|THING|bots|ever|NEG|these|those|our|school|noob) .{0,12}
(talking|speaking|talk) to ME
(you|ur|EVERY|NAME|any|got|have|need|ever|this|from|it|that|only|there|really|NUM|the|my|so|people|HIMO|we|they|i|SOME|want|new|first|still) .{0,8} Q
^ ru .{1,6} $
^ you (know (the|where|how|who)|from|speak|new|ok|ever|seen|play|live|like this) .{0,6} $
^ (seriously|really|isnt it|right|for real|lost|first time|new here|you sure|noway) Q? $
^ ((got|have|is there|are there|you)* any|ANYONE) .{1,4} $
guess (my|what|who|how) .{0,3}
^ (!.{0,2} FOREIGN|bro Q) .{1,3} Q $
[hello 2]
^ .? HELLO .{0,4} $
[laugh 2]
^ (LAUGH|JOY) .{0,7} $
^ (!.{0,3} (sorry|thx)) (TAIL|HELLO|SEP|and|but|so|LAUGH|NAME)* (im|i|my|mytank|we) .{0,6} (LAUGH|JOY) $
[sorry 2]
SORRY
[thanks 2]
[yes 2]
^ YES .{0,4} $
[no 2]
^ NO SEP .{0,4} $
[name 2]
`;
