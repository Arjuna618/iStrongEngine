type Rule = readonly [RegExp, string | ((w: string) => string)];
const RULES: readonly Rule[] = [
  [/^(?:(?:(?:ok |now )?my turn(?: now)?|now me|i have one|ive one|i got one|heres one|(?:one more|(?:a |one |just a |just one |another |the )?(?:quick|small|serious|real|honest|random|dumb|stupid|weird|next|last|important|simple|fun)) (?:question|thing)|(?:i (?:have|got)|ive|(?:can|may) i ask (?:you |u )?|let me ask you) (?:something|(?:a|one|another|1) (?:quick |small |serious |random |weird )?question)|be honest|(?:tell me )?honestly|tell me the truth|seriously|for real|no joke|im serious|(?:im )?just (?:asking|wondering|curious)|im curious|i(?: was)? (?:wonder|wondering)|i (?:wanna|want to|need to) know|listen|question) )+(?=(?:what|whats|where|wheres|who|whos|why|how|hows|when|which|is|are|do|does|did|can|could|would|will|have|has|if|whens|whys)\b)/, ''],
  [/^(?:(?:can|could|would|will) (?:you|someone|anyone|somebody|anybody|any of you) (?:please |pls )?(?:tell|explain|show|teach) (?:to )?(?:me|us)|(?:please |pls )?(?:tell|explain|show|teach) (?:to )?(?:me|us)|(?:do|does) (?:you|anyone|someone|anybody|somebody|any of you) (?:even )?know|you know|any idea|i (?:wanna|wanted to|want to|would like to|need to) know|id like to know|idk|i wonder|just wondering|quick question|one question|question) (?=(?:how|whats?|wheres?|whos?|which|when|why|if)\b)/, ''],
  [/ (?:please|pls|plz|exactly|actually|in this game|in the game|in game|ingame|in here|around here|at the moment|atm|right now|rn|anyway|again|for me|man|bro|dude|lol|tho|though)$/, ''],
  [/^where (?!do\b|did\b|can\b|does\b)(.+?) (?:is|are|at)$/, 'wheres $1'], [/^(how(?: [a-z]+)?|what [a-z]+|who|where|why) ur$/, '$1 are you'], [/^what ur ([a-z]+(?: [a-z]+)?) is$/, 'whats ur $1'], [/^what (this|that) is$/, 'whats $1'], [/^who (this|that|he|she) is$/, 'whos $1'],
  [/^what its$/, 'whats it'], [/^(what [a-z]+|how [a-z]+) its$/, '$1 is it'],
  [/^(what|where|who|why|how) you ([a-z]+ing|from|at)\b/, '$1 are you $2'], [/^you (?=from [a-z])/, 'are you '], [/^what ur (?=[a-z])/, 'whats ur '],
  [/^you (?=(?:want|wanna|need|think|play|speak|eat|sleep|drink|watch|remember|believe|understand|live|work|know)\b)/, 'do you '],
  [/^(?:could|would) you (?!rather\b|like\b)/, 'can you '], [/^will you (?=(?:be|help|join|come|follow|team|stop|go|give|tell|play|stay|wait|protect|marry)\b)/, 'can you '],
  [/^(?:do you wanna|would you like to|do ya wanna|do you feel like|ya wanna|care to)\b/, 'wanna'], [/^(?:lets|shall we|can we|could we|should we|may we|why dont we|cant we)(?: just)? (?=(?:team|be|get|duo|play|fight|race|kill|go|farm|chill|hang|talk|trade|stop|make|start|work|stick|stay)\b)/, 'wanna '],
  [/^(?:i feel|im feeling|i am feeling)\b(?! like)/, 'im'],
  [/^(?:how (?:to|can i|could i|do you|can you|could you|can we|do we|could we|does one|can one|do people|do they|would i|would you|should i|you|i|must i)|whats the (?:best |fastest |easiest |right |quickest )?way to|(?:best|fastest|easiest|quickest) way to|any (?:good )?way to|is there (?:a|any|an easy) way to|what (?:do|must|should) i do to|what do i (?:have|need) to do to|what do i need to|what does it take to|how do i manage to|how is it possible to)\b/, 'how do i'],
  [/^how do i (?:have to|need to|get to)\b(?= [a-z])/, 'how do i'],
  [/^(?:where (?:can|do|could|should) (?:i|you|we) (?:find|get|see|look for|search for)|where (?:are|is|r|have you seen)|wheres|did you see|have you seen|where do i have to go for)\b(?! (?:you|ur|we|i|me)\b)/, 'wheres'],
  [/^whe?res (.+?) (?:at|located|hiding|now)$/, 'wheres $1'],
  [/^which\b/, 'what'], [/^(?:what|whats) (?:kind|type|sort) of\b/, 'what'], [/^what (?:are|r)\b(?! (?:you|we|they)\b)/, 'whats'],
  [/^(?:is there|are there|theres|do we have|is there any|are there any|you see|do you see)\b(?: (?:any|a|an|some))?/, 'is there'], [/^any (?=[a-z]+(?: [a-z]+)? (?:here|around|nearby|near|on the map)$)/, 'is there '],
  [/^(?:you like|ya like|do ya like|did you like|are you into)\b/, 'do you like'], [/^(?:you got|have you got|did you have|you have|u got|got)\b(?= (?:a|an|any|some) )/, 'do you have'], [/^(?:ur|you|so ur|so you) (?=(?:a|an) [a-z]+$)/, 'are you '],
  [/^(?:may i|could i|am i allowed to|is it ok (?:if i|to)|is it okay (?:if i|to)|can i please|is it possible to)\b/, 'can i'], [/^(?:could we|may we|cant we|why dont we)\b/, 'can we'],
  [/^(?:can ive|can i (?:have|get)|can you give me|(?:please |pls )?give me|gimme|i(?:d| would) like to have)\b/, 'can i have'],
  [/\b(?:the|a|an|any|some|really|very|so|just|even|actually|also|please)\b ?/g, ''],
  [/^(how do i) (?:obtain|receive|reach|unlock|gain|earn|achieve|make|become|be|evolve to|evolve into|upgrade to|turn into)\b/, '$1 get'],
  [/^(how do i) (?:defeat|beat|destroy|take down|take out|win against|win vs|fight|stop|handle|deal with|counter)\b/, '$1 kill'],
  [/\b(?:tank|square|triangle|pentagon|hexagon|egg|shape|drone|trap|portal|bot|player|friend|point|kill|level|wall|base|bullet|enemy|stat|skill|mode|team|map|game|question|crasher|corner|bubble)s\b/g, (w) => w.slice(0, -1)],
  [/\bbosses\b/g, 'boss'], [/\benemies\b/g, 'enemy'], [/\b(?:xp|exp|experience)\b/g, 'xp'], [/\b(?:quick|quickly|faster|quicker|rapidly)\b/g, 'fast'], [/\b(?:greatest|strongest|most op)\b/g, 'best'],
  [/^what (tank|level|rank|class|team|color|stat|score) (?:are you|you|do you have|you got|you have|ur|you on|are you on)$/, 'whats ur $1'],
  [/^how (?:much|many) (score|point|xp|kill|level) (?:do you have|you have|you got|have you got|have you|do you got)$/, 'how much $1 do you have'],
  [/^(?:tell|say|make|can i have|do you know|you know|do you have|got|have you got|know)(?: me| us)? (joke|riddle|story|secret|fact|poem|song|advice|tip)s?(?: for me)?$/, 'tell me $1'],
];
export function framed(W: readonly string[]): readonly string[] {
  const s = W.join(' ');
  let t = s;
  for (const [re, to] of RULES) t = (typeof to === 'string' ? t.replace(re, to) : t.replace(re, to)).trimStart();
  t = t.replace(/ {2,}/g, ' ').trim();
  return t === s || t === '' ? W : t.split(' ');
}
