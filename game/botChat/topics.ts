import { PRI } from './rules';
import type { Mood } from './style';

export type BcFact = 'name' | 'tank' | 'shape' | 'rare' | 'side' | 'n' | 'dir' | 'me' | 'his' | 'home' | 'fav' | 'x' | 'lv' | 'hislv' | 'score' | 'hisscore' | 'top' | 'topscore' | 'boss' |
  'mode' | 'stat' | 'stat2' | 'path' | 'next' | 'means' | 'sum' | 'time' | 'day' | 'date' | 'game' | 'said' | 'rule' | 'killer';

export type BcStill = 'flee' | 'chase' | 'trap' | 'pal' | 'peace' | 'near' | 'far' | 'calm';

export interface BcTopic {
  id: string;
  title: string;
  group: 'own' | 'you' | 'friend' | 'match';
  when: string;
  pri: number;
  mood: Mood;
  heat: 0 | 1 | 2;
  min: number;
  cases?: readonly string[];
  facts?: readonly BcFact[];
  still?: BcStill;
  calm?: readonly string[];
  only?: true;
  names?: true;
  talk?: true;
}

const T: BcTopic[] = [];
const t = (row: BcTopic): void => { T.push(row); };

t({ id: 'run.tank', title: 'Runs From A Tank', group: 'own', when: 'It runs away from another tank.', pri: PRI.STATE, mood: 'scared', heat: 1, min: 100, cases: ['low'], facts: ['name', 'tank'], only: true, still: 'flee' });
t({ id: 'run.boss', title: 'Runs From A Boss', group: 'own', when: 'It runs away from a boss.', pri: PRI.STATE, mood: 'scared', heat: 2, min: 100, cases: ['low'], facts: ['name'], only: true, still: 'flee' });
t({ id: 'run.dread', title: 'Runs From A Dreadnought', group: 'own', when: 'It runs away from a dreadnought.', pri: PRI.STATE, mood: 'scared', heat: 2, min: 100, cases: ['low'], facts: ['name'], only: true, still: 'flee' });
t({ id: 'lost', title: 'Lost Its Target', group: 'own', when: 'The tank it hunted got out of its sight.', pri: PRI.ACTION, mood: 'calm', heat: 0, min: 100, cases: ['gone'], facts: ['name'], only: true });
t({ id: 'far', title: 'Gives Up, Too Far', group: 'own', when: 'It lets a tank go because it is too far away.', pri: PRI.ACTION, mood: 'calm', heat: 0, min: 100, facts: ['name'] });
t({ id: 'chase', title: 'Chases A Tank', group: 'own', when: 'It chases a tank that runs from it.', pri: PRI.ACTION, mood: 'funny', heat: 1, min: 100, facts: ['name', 'tank'], still: 'chase' });
t({ id: 'trap', title: 'Trapped In A Dead End', group: 'own', when: 'It is stuck in a dead end with somebody dangerous at the way out.', pri: PRI.STATE, mood: 'scared', heat: 1, min: 100, still: 'trap' });
t({ id: 'trap.long', title: 'Trapped For Long', group: 'own', when: 'It has been stuck in that dead end for a long time.', pri: PRI.STATE, mood: 'sad', heat: 0, min: 100, still: 'trap' });
t({ id: 'betray', title: 'Betrays A Tank', group: 'own', when: 'It was at peace with a tank and now attacks it.', pri: PRI.STATE, mood: 'funny', heat: 1, min: 100, facts: ['name'], names: true, talk: true });
t({ id: 'betrayed', title: 'Was Betrayed', group: 'own', when: 'A tank it was at peace with attacks it.', pri: PRI.HURT, mood: 'angry', heat: 1, min: 100, facts: ['name'], names: true, talk: true });
t({ id: 'rare.shiny', title: 'A Shiny Shape', group: 'own', when: 'It sees a shiny food shape and goes for it (sees), or it just got one (got). Calm and glad.', pri: PRI.ACTION, mood: 'happy', heat: 0, min: 100, cases: ['sees', 'got'], facts: ['shape'], only: true });
t({ id: 'rare.legendary', title: 'A Legendary Shape', group: 'own', when: 'It sees a legendary food shape (sees) or just got one (got). Clearly excited.', pri: PRI.ACTION, mood: 'happy', heat: 1, min: 100, cases: ['sees', 'got'], facts: ['shape'], only: true });
t({ id: 'rare.shadow', title: 'A Shadow Shape', group: 'own', when: 'It sees a shadow food shape, which is nearly invisible (sees), or just got one (got). Excited, and about how hard it is to see.', pri: PRI.ACTION, mood: 'happy', heat: 1, min: 100, cases: ['sees', 'got'], facts: ['shape'], only: true });
t({ id: 'rare.rainbow', title: 'A Rainbow Or Trans Shape', group: 'own', when: 'It sees a rainbow or trans food shape (sees) or just got one (got). Super hyped. {rare} is the word rainbow or trans.', pri: PRI.RARE_TOP, mood: 'hype', heat: 2, min: 100, cases: ['sees', 'got'], facts: ['shape', 'rare'], only: true });
t({ id: 'rare.solid', title: 'A 3D Shape', group: 'own', when: 'It sees one of the 3D shapes that turn in space (sees) or just got one (got). The most hyped of all.', pri: PRI.RARE_TOP, mood: 'hype', heat: 2, min: 100, cases: ['sees', 'got'], facts: ['shape'], only: true });
t({ id: 'nofight', title: 'Wants No Fight', group: 'own', when: 'It shows another tank that it does not want to fight. It is not running away.', pri: PRI.WAG, mood: 'calm', heat: 0, min: 100, facts: ['name'], still: 'near', names: true, talk: true });
t({ id: 'wag.no', title: 'Refuses A Peace', group: 'own', when: 'A tank showed that it wants no fight. This one wants to fight anyway.', pri: PRI.WAG, mood: 'angry', heat: 0, min: 100, facts: ['name'], still: 'near', names: true, talk: true });
t({ id: 'wag.yes', title: 'Accepts A Peace', group: 'own', when: 'A tank showed that it wants no fight. This one agrees.', pri: PRI.WAG, mood: 'calm', heat: 0, min: 100, facts: ['name'], still: 'near', names: true, talk: true });
t({ id: 'kill', title: 'Destroyed A Tank', group: 'own', when: 'It just destroyed another tank.', pri: PRI.ACTION, mood: 'happy', heat: 1, min: 100, facts: ['name', 'tank'] });

t({ id: 'peace.yes', title: 'Peace: Yes', group: 'you', when: 'You asked it not to fight you. It agrees. It does not follow you.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 100, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'peace.no', title: 'Peace: No', group: 'you', when: 'You asked it not to fight you. It refuses.', pri: PRI.ANSWER, mood: 'angry', heat: 0, min: 100, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'team.yes', title: 'Play Together: Yes', group: 'you', when: 'You asked it to play with you. It agrees and follows you.', pri: PRI.ANSWER, mood: 'happy', heat: 1, min: 100, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'no.weak', title: 'Play Together: You Are Too Weak', group: 'you', when: 'You asked it to play with you. No: you are much weaker than it is.', pri: PRI.ANSWER, mood: 'funny', heat: 0, min: 60, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'no.meh', title: 'Play Together: Not Interested', group: 'you', when: 'You asked it to play with you. No: it does not feel like it.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'no.busy', title: 'Play Together: Not Now', group: 'you', when: 'You asked it something while it runs (flee) or fights somebody (fight). Not now, maybe later.', pri: PRI.ANSWER, mood: 'scared', heat: 0, min: 100, cases: ['flee', 'fight', 'why'], facts: ['name'], only: true, talk: true });
t({ id: 'no.trust', title: 'Play Together: No Trust', group: 'you', when: 'You asked it to play with you. No: it does not trust you.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'no.dread', title: 'Play Together: A Dreadnought Says No', group: 'you', when: 'You asked a dreadnought that is stronger than you to play with you. It is too proud for that.', pri: PRI.ANSWER, mood: 'angry', heat: 0, min: 80, cases: ['why'], facts: ['name', 'tank'], only: true, talk: true });
t({ id: 'no.full', title: 'Play Together: Your Team Is Big Enough', group: 'you', when: 'You asked it to play with you. No: you have friends with you already. {n} is how many. With one friend (one) it says nothing about crowds.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 80, cases: ['one', 'why'], facts: ['n', 'name'], only: true, talk: true });
t({ id: 'no.spin', title: 'No: My Tank Shoots Everywhere', group: 'you', when: 'Its tank shoots to all sides, so nobody near it is safe: it says no when you ask for peace or to play together (ask), or it was your friend and has to leave you because of its new tank (leave).', pri: PRI.ANSWER, mood: 'sad', heat: 0, min: 100, cases: ['ask', 'leave', 'why'], facts: ['name'], only: true, talk: true });
t({ id: 'no.again', title: 'Said No Already', group: 'you', when: 'You ask it the same thing again right after it said no.', pri: PRI.ANSWER, mood: 'angry', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'who', title: 'Who Are You Talking To', group: 'you', when: 'You wrote something and more than one tank could be meant. It asks who you talk to.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 100, cases: ['why'], only: true, talk: true });
t({ id: 'who.none', title: 'Nobody Here Has That Name', group: 'you', when: 'You answered with a name nobody near has.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 60, cases: ['why'], only: true, talk: true });
t({ id: 'what', title: 'Does Not Understand', group: 'you', when: 'It did not understand you and asks you to say it in a different way.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 150, cases: ['why'], only: true, talk: true });
t({ id: 'what.help', title: 'Asks: Peace Or Team', group: 'you', when: 'It did not understand you twice. It asks whether you want peace or want to play together.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 80, cases: ['mate', 'enemy', 'why'], only: true, talk: true });
t({ id: 'what.stop', title: 'Gives Up Understanding', group: 'you', when: 'It did not understand you three times and gives up in a funny way.', pri: PRI.ANSWER, mood: 'funny', heat: 0, min: 60, cases: ['why'], only: true, talk: true });
t({ id: 'mad', title: 'Provoked: Angry', group: 'you', when: 'You provoked it. It is angry and ready to fight.', pri: PRI.ANSWER, mood: 'angry', heat: 1, min: 100, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'scared', title: 'Provoked: Scared', group: 'you', when: 'You threatened it. It is scared of you.', pri: PRI.ANSWER, mood: 'scared', heat: 1, min: 100, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'whatever', title: 'Provoked: Does Not Care', group: 'you', when: 'You provoked it. It could not care less.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'already.team', title: 'We Are Friends Already', group: 'you', when: 'You ask for peace or to play together, and it is your friend already.', pri: PRI.ANSWER, mood: 'happy', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'already.peace', title: 'We Are At Peace Already', group: 'you', when: 'You ask for peace, and it is at peace with you already. It does not follow you.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'hello', title: 'Hello', group: 'you', when: 'You said hello. It fights you (foe), it runs from somebody (run), it is your friend (pal), your team mate (mate) or on another side (enemy), it is at peace with you (calm), or nothing of that.', pri: PRI.TALK, mood: 'happy', heat: 0, min: 100, cases: ['foe', 'run', 'pal', 'mate', 'enemy', 'calm'], facts: ['name'], only: true, talk: true });
t({ id: 'called', title: 'Yes?', group: 'you', when: 'You wrote only its name. It asks what you want.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 60, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'cya', title: 'Bye', group: 'you', when: 'You said goodbye, and it does not walk with you. It fights you (foe), it was your friend (pal), it is your team mate (mate), or nothing of that.', pri: PRI.TALK, mood: 'calm', heat: 0, min: 100, cases: ['foe', 'pal', 'mate'], facts: ['name'], only: true, talk: true });
t({ id: 'welcome', title: 'You Are Welcome', group: 'you', when: 'You thanked it. It is your friend (pal), your team mate (mate), or nothing of that.', pri: PRI.TALK, mood: 'happy', heat: 0, min: 100, cases: ['pal', 'mate'], only: true, talk: true });
t({ id: 'laugh', title: 'Laughs With You', group: 'you', when: 'You laughed or made a joke.', pri: PRI.TALK, mood: 'funny', heat: 0, min: 100, cases: ['why'], only: true, talk: true });
t({ id: 'gg', title: 'Good Game', group: 'you', when: 'You praised it or said good game. It fights you (foe), it is your friend (pal), your team mate (mate), or nothing of that.', pri: PRI.TALK, mood: 'happy', heat: 0, min: 100, cases: ['foe', 'pal', 'mate'], only: true, talk: true });
t({ id: 'howareyou', title: 'How Are You', group: 'you', when: 'You asked how it is. It fights you (foe), it runs from somebody (run), it is nearly dead (low) or it is your friend (pal), or nothing of that.', pri: PRI.TALK, mood: 'calm', heat: 0, min: 100, cases: ['foe', 'run', 'low', 'pal', 'why'], only: true, talk: true });
t({ id: 'doing', title: 'What Are You Doing', group: 'you', when: 'You asked what it is doing. It fights you (foe), it runs from somebody (run), it fights somebody else (fight), it is nearly dead (low), it shoots food (farm), it is your friend (pal), or nothing of that.', pri: PRI.TALK, mood: 'calm', heat: 0, min: 100, cases: ['foe', 'run', 'fight', 'low', 'farm', 'pal', 'why'], facts: ['tank'], only: true, talk: true });
t({ id: 'why', title: 'Why Did You Attack Me', group: 'you', when: 'You asked why it attacks you or others. It fights you (foe), it is your friend and hit you (pal), your team mate (mate), at peace with you (calm), it destroyed you a short while ago (slew), or nothing of that.', pri: PRI.TALK, mood: 'funny', heat: 0, min: 100, cases: ['foe', 'pal', 'mate', 'calm', 'none', 'slew'], only: true, talk: true });
t({ id: 'areyoubot', title: 'Are You A Bot', group: 'you', when: 'You asked whether it is a bot. A joke, never a serious yes or no.', pri: PRI.TALK, mood: 'funny', heat: 0, min: 100, cases: ['why'], only: true, talk: true });
t({ id: 'dunno', title: 'Has No Answer', group: 'you', when: 'You asked it a question it has no answer to.', pri: PRI.TALK, mood: 'calm', heat: 0, min: 80, cases: ['why'], only: true, talk: true });
t({ id: 'itsok', title: 'It Is Ok', group: 'you', when: 'You said sorry. It fights you and takes it (foe), it is your friend (pal), your team mate (mate), or nothing of that.', pri: PRI.TALK, mood: 'calm', heat: 0, min: 100, cases: ['foe', 'pal', 'mate'], only: true, talk: true });
t({ id: 'spam', title: 'Stop Spamming', group: 'you', when: 'You wrote the same thing again and again.', pri: PRI.TALK, mood: 'angry', heat: 0, min: 60, cases: ['why'], only: true, talk: true });
t({ id: 'same.team', title: 'We Are One Team', group: 'you', when: 'In a team mode, to your own side: you asked for peace or for a team, which you are already (team), or you told it to follow or help you, and it stays with its own plan (follow), or is in a fight already (fight).', pri: PRI.ANSWER, mood: 'funny', heat: 0, min: 100, cases: ['team', 'follow', 'why', 'fight'], facts: ['name', 'side'], only: true, talk: true });
t({ id: 'other.team', title: 'We Are Enemies Here', group: 'you', when: 'In a team mode, from the other side: you asked for peace or to play together.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 80, cases: ['why'], facts: ['name', 'side'], only: true, talk: true });
t({ id: 'nofightzone', title: 'Nobody Can Fight Here', group: 'you', when: 'You ask for peace or provoke it in a place where nobody can hurt anybody.', pri: PRI.ANSWER, mood: 'funny', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'has.group', title: 'It Has A Team', group: 'you', when: 'You ask it to play with you, and it plays with others (Duos, Squads, clans).', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });

t({ id: 'ask.peace', title: 'You Mean Peace?', group: 'you', when: 'It is not sure what you mean and guesses that you want peace. It asks you; a yes from you is enough.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 60, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'ask.team', title: 'You Want Me To Come?', group: 'you', when: 'It is not sure what you mean and guesses that you want to play together with it. It asks you; a yes from you is enough.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 60, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'mercy', title: 'You Let It Live', group: 'you', when: 'It begged you to leave it alone, and you said yes. It is grateful.', pri: PRI.ANSWER, mood: 'happy', heat: 1, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'keepup', title: 'You Follow It', group: 'you', when: 'You said that you follow it, or asked whether you may. That is fine with it, and it does not fight you.', pri: PRI.ANSWER, mood: 'funny', heat: 0, min: 80, cases: ['why'], facts: ['name'], only: true, talk: true });
t({ id: 'onesec', title: 'One Moment', group: 'you', when: 'It comes with you, but first it needs a moment: it just came into the game or picks its next tank.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 60, cases: ['why'], only: true, talk: true });
t({ id: 'nod', title: 'Nods', group: 'you', when: 'It said something and you answered with a few words that ask for nothing. It nods. After it said sorry, your words forgive it (sorry). A small remark right after its own answer (hm).', pri: PRI.TALK, mood: 'calm', heat: 0, min: 60, cases: ['sorry', 'why', 'hm'], only: true, talk: true });
t({ id: 'only.one', title: 'Only One Can Win', group: 'you', when: 'You asked it for peace or to play together in a place where everybody fights for himself and only one can win.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 60, cases: ['why'], facts: ['name'], only: true, talk: true });

t({ id: 'bye.leave', title: 'Leaves You In Peace', group: 'friend', when: 'It was your friend for a while and goes its own way now, in peace.', pri: PRI.HURT, mood: 'calm', heat: 0, min: 80, facts: ['name'], talk: true });
t({ id: 'bye.sent', title: 'You Sent It Away', group: 'friend', when: 'You told your friend to stop following you. It goes, in peace.', pri: PRI.ANSWER, mood: 'sad', heat: 0, min: 80, facts: ['name'], talk: true });
t({ id: 'portal', title: 'Came Through The Portal', group: 'friend', when: 'Your friend just came out of a portal after you.', pri: PRI.HURT, mood: 'happy', heat: 1, min: 100, facts: ['name'], talk: true });
t({ id: 'wait', title: 'Wait For Me', group: 'friend', when: 'You get too far away from your friend, and it is on its way to you.', pri: PRI.HURT, mood: 'scared', heat: 1, min: 120, facts: ['name'], still: 'far', talk: true });
t({ id: 'where', title: 'Where Are You', group: 'friend', when: 'Your friend cannot see you any more and looks for you (you still see it: your view is wider than its own, or you are hidden).', pri: PRI.HURT, mood: 'sad', heat: 0, min: 80, facts: ['name'], still: 'pal', talk: true });
t({ id: 'sorry', title: 'Sorry, My Mistake', group: 'friend', when: 'Your friend hit you by mistake.', pri: PRI.HURT, mood: 'sad', heat: 0, min: 80, facts: ['name'], still: 'pal', talk: true });
t({ id: 'hit.soft', title: 'You Hit Me, Careful', group: 'friend', when: 'You hit your friend by mistake for the first time in a while: with a shot, with your auto turret (turret) or with your body (ram). It takes it well.', pri: PRI.HURT, mood: 'sad', heat: 0, min: 100, cases: ['turret', 'ram'], facts: ['name'], only: true, still: 'pal', talk: true });
t({ id: 'hit.annoyed', title: 'You Keep Hitting Me', group: 'friend', when: 'You hit your friend again and again. It is annoyed, a last warning.', pri: PRI.HURT, mood: 'angry', heat: 1, min: 100, cases: ['turret', 'ram'], facts: ['name'], only: true, still: 'pal', talk: true });
t({ id: 'hit.leave', title: 'Enough, It Leaves', group: 'friend', when: 'You hurt your friend too much. It leaves you and does not fight you.', pri: PRI.HURT, mood: 'angry', heat: 1, min: 80, facts: ['name'], talk: true });
t({ id: 'hit.fight', title: 'Enough, It Fights You', group: 'friend', when: 'You hurt your friend too much. It turns on you.', pri: PRI.HURT, mood: 'angry', heat: 2, min: 80, facts: ['name'], talk: true });
t({ id: 'careful', title: 'Watch Out', group: 'friend', when: 'Your friend warns you: a boss (boss), a dreadnought (dread) or a strong tank (tank) comes at you. {dir} is where from.', pri: PRI.HURT, mood: 'scared', heat: 1, min: 120, cases: ['boss', 'dread', 'tank'], facts: ['name', 'tank', 'dir'], only: true, still: 'pal', talk: true });
t({ id: 'kill.friend', title: 'Nice, You Got One', group: 'friend', when: 'You destroyed a tank and your friend saw it.', pri: PRI.ACTION, mood: 'happy', heat: 1, min: 100, facts: ['name'], still: 'pal', talk: true });
t({ id: 'walk', title: 'Small Talk On The Way', group: 'friend', when: 'Your friend walks or farms with you, and something of this is true right now: it just got a new tank (up), you did (hisup), a big shape lies near (food), a boss is near (boss), nobody was near for a while (quiet), you have little health (hurt), you are the leader now (lead), you two are together for long (long).', pri: PRI.SMALL, mood: 'calm', heat: 0, min: 120, cases: ['up', 'hisup', 'food', 'boss', 'quiet', 'hurt', 'lead', 'long'], calm: ['quiet'], facts: ['name', 'tank', 'his', 'shape', 'dir', 'n'], only: true, still: 'pal', talk: true });
t({ id: 'he.died', title: 'You Died', group: 'friend', when: 'You were destroyed and your friend saw it. It may go after the one who did it (fight).', pri: PRI.HURT, mood: 'sad', heat: 1, min: 80, cases: ['fight'], facts: ['name'], only: true, talk: true });
t({ id: 'he.back', title: 'You Are Back', group: 'friend', when: 'You came back after you were destroyed, and your friend sees you again.', pri: PRI.HURT, mood: 'happy', heat: 1, min: 80, facts: ['name'], still: 'pal', talk: true });
t({ id: 'there', title: 'There You Are', group: 'friend', when: 'You and your friend lost each other for a while, and it found you again.', pri: PRI.HURT, mood: 'happy', heat: 1, min: 80, facts: ['name'], still: 'pal', talk: true });
t({ id: 'me.back', title: 'Your Friend Is Back', group: 'friend', when: 'Your friend was destroyed, came back and is with you again.', pri: PRI.HURT, mood: 'happy', heat: 1, min: 80, facts: ['name'], still: 'pal', talk: true });
t({ id: 'ok', title: 'Ok, Doing It', group: 'friend', when: 'You told your friend something and it does it: it waits where it is (wait), it gets out of your way (move), it helps you in a fight (help), it comes to you (come).', pri: PRI.ANSWER, mood: 'happy', heat: 0, min: 120, cases: ['wait', 'move', 'help', 'come'], facts: ['name'], only: true, still: 'pal', talk: true });
t({ id: 'stay', title: 'It Does Not Leave You In Asgard', group: 'friend', when: 'In Asgard, a realm of giant bosses nobody can leave alone: you told your friend to go, and it stays with you until it is over.', pri: PRI.ANSWER, mood: 'funny', heat: 0, min: 60, facts: ['name'], still: 'pal', talk: true });
t({ id: 'ask.leave', title: 'You Want Me To Go?', group: 'friend', when: 'Your friend is not sure whether you send it away. It asks you; it goes only when you say yes.', pri: PRI.ANSWER, mood: 'sad', heat: 0, min: 60, facts: ['name'], still: 'pal', talk: true });
t({ id: 'warned', title: 'You Warned It', group: 'friend', when: 'You warned your friend of something. It thanks you or asks where.', pri: PRI.ANSWER, mood: 'scared', heat: 0, min: 60, facts: ['name'], still: 'pal', talk: true });
t({ id: 'seats.full', title: 'No Room For The Others', group: 'friend', when: 'Your friend came with you into a mode with small teams (Duos, Squads), and there is no room for your other friends. They wait for your next match.', pri: PRI.HURT, mood: 'calm', heat: 0, min: 60, facts: ['name'], still: 'pal', talk: true });
t({ id: 'stay.near', title: 'It Stays With You', group: 'friend', when: 'You told your friend to go somewhere without you. It stays with you.', pri: PRI.ANSWER, mood: 'calm', heat: 0, min: 60, facts: ['name'], still: 'pal', talk: true });

t({ id: 'luck', title: 'Good Luck', group: 'match', when: 'A team match starts. To its own side: good luck, let us win this.', pri: PRI.MODE, mood: 'happy', heat: 1, min: 100, facts: ['side'], talk: true });
t({ id: 'luck.back', title: 'You Too', group: 'match', when: 'Somebody of its side wished good luck. It answers.', pri: PRI.MODE, mood: 'happy', heat: 0, min: 100, talk: true });

t({ id: 'won', title: 'We Won', group: 'match', when: 'The match is over and its side won it.', pri: PRI.MODE, mood: 'happy', heat: 2, min: 100, facts: ['side'], talk: true });
t({ id: 'defeat', title: 'We Lost', group: 'match', when: 'The match is over and its side lost it.', pri: PRI.MODE, mood: 'sad', heat: 0, min: 100, facts: ['side'], talk: true });
t({ id: 'mate.fell', title: 'My Mate Fell', group: 'match', when: 'Duos, Squads, clans: a tank of its own small group was just destroyed.', pri: PRI.MODE, mood: 'sad', heat: 1, min: 100, facts: ['name'], talk: true });
t({ id: 'flag.took', title: 'We Have A Flag', group: 'match', when: 'Capture the Flag: its side just took a flag of the other side, which has to be brought into its own base. It carries the flag itself (me), or a mate does (mate).', pri: PRI.MODE, mood: 'happy', heat: 1, min: 100, cases: ['me', 'mate'], facts: ['name'], only: true, talk: true });
t({ id: 'flag.gone', title: 'They Took Our Flag', group: 'match', when: 'Capture the Flag: a tank of the other side just took a flag of its side and runs for its base with it.', pri: PRI.MODE, mood: 'angry', heat: 1, min: 100, facts: ['name'], talk: true });
t({ id: 'flag.home', title: 'We Brought A Flag Home', group: 'match', when: 'Capture the Flag: its side just brought a flag into its base, so an Outpost of the other side is gone for good.', pri: PRI.MODE, mood: 'happy', heat: 2, min: 100, talk: true });
t({ id: 'flag.scored', title: 'They Brought A Flag Home', group: 'match', when: 'Capture the Flag: the other side just brought a flag into its base, so an Outpost of its own side is gone for good.', pri: PRI.MODE, mood: 'sad', heat: 0, min: 100, talk: true });
t({ id: 'goal.us', title: 'We Scored', group: 'match', when: 'Soccer: its side just scored a goal.', pri: PRI.MODE, mood: 'happy', heat: 2, min: 100, talk: true });
t({ id: 'goal.them', title: 'They Scored', group: 'match', when: 'Soccer: the other side just scored a goal.', pri: PRI.MODE, mood: 'sad', heat: 1, min: 100, talk: true });
t({ id: 'wave.come', title: 'A Wave Comes', group: 'match', when: 'Siege: a new wave of bosses comes at its team.', pri: PRI.MODE, mood: 'scared', heat: 1, min: 100, talk: true });
t({ id: 'wave.done', title: 'A Wave Is Beaten', group: 'match', when: 'Siege: its team just beat the whole wave of bosses, the next one comes soon.', pri: PRI.MODE, mood: 'happy', heat: 1, min: 100, talk: true });
t({ id: 'post.gone', title: 'We Lost A Sanctuary', group: 'match', when: 'Siege, Assault: a Sanctuary of its side, a big building it has to protect, was just destroyed.', pri: PRI.MODE, mood: 'scared', heat: 1, min: 100, talk: true });
t({ id: 'post.back', title: 'Our Sanctuary Stands Again', group: 'match', when: 'Siege, Assault: its side just got a destroyed Sanctuary back.', pri: PRI.MODE, mood: 'happy', heat: 1, min: 100, talk: true });
t({ id: 'post.took', title: 'We Destroyed A Sanctuary', group: 'match', when: 'Assault: its side attacks and just destroyed a Sanctuary of the other side.', pri: PRI.MODE, mood: 'happy', heat: 1, min: 100, talk: true });
t({ id: 'last.stand', title: 'The Last Stand', group: 'match', when: 'Siege: no Sanctuary stands any more. If its team does not get one back within a minute, it has lost.', pri: PRI.MODE, mood: 'scared', heat: 2, min: 100, talk: true });
t({ id: 'dom.ours', title: 'We Took A Dominator', group: 'match', when: 'Domination, Assault: its side just took a Dominator, a big gun that stands still and now fights for it.', pri: PRI.MODE, mood: 'happy', heat: 1, min: 100, talk: true });
t({ id: 'dom.lost', title: 'We Lost A Dominator', group: 'match', when: 'Domination, Assault: its side just lost a Dominator to the other side.', pri: PRI.MODE, mood: 'angry', heat: 1, min: 100, talk: true });
t({ id: 'ship.ours', title: 'Our Flagship Is Gone', group: 'match', when: 'Mothership: the Flagship of its side, the giant tank it had to protect, was just destroyed.', pri: PRI.MODE, mood: 'sad', heat: 1, min: 100, talk: true });
t({ id: 'ship.theirs', title: 'A Flagship Of Theirs Is Gone', group: 'match', when: 'Mothership: the giant Flagship of another side was just destroyed.', pri: PRI.MODE, mood: 'happy', heat: 2, min: 100, talk: true });
t({ id: 'tag', title: 'I Am On Your Side Now', group: 'match', when: 'Tag: it was destroyed and plays for the side of the one who did it from now on. It says so to its new side.', pri: PRI.MODE, mood: 'funny', heat: 0, min: 100, facts: ['side'], talk: true });
t({ id: 'dead.rise', title: 'The Dead Rise', group: 'match', when: 'Outbreak: whoever dies comes back as a zombie that hunts the living. Zombies are close to it.', pri: PRI.MODE, mood: 'scared', heat: 1, min: 100, talk: true });
t({ id: 'dead.few', title: 'Only A Few Living Left', group: 'match', when: 'Outbreak: nearly everyone is a zombie now, only a few living tanks are left, and it is one of them.', pri: PRI.MODE, mood: 'scared', heat: 1, min: 100, talk: true });
t({ id: 'dreads', title: 'Dreadnoughts Come', group: 'match', when: 'Modes with Dreadnoughts: a Dreadnought of the other side, a huge and very strong player tank, comes near its side. A warning to its mates.', pri: PRI.MODE, mood: 'scared', heat: 1, min: 100, facts: ['name'], talk: true });
t({ id: 'nexus', title: 'In The Nexus', group: 'match', when: 'Small talk in the Nexus, a small peaceful place full of portals to all the other games. Nobody can hurt anybody here.', pri: PRI.SMALL, mood: 'calm', heat: 0, min: 80, talk: true });
t({ id: 'forge', title: 'In The Forge', group: 'match', when: 'Small talk in the Forge, a place where every tank is a huge Dreadnought. Nobody fights here.', pri: PRI.SMALL, mood: 'calm', heat: 0, min: 80, talk: true });
t({ id: 'asgard', title: 'In Asgard', group: 'match', when: 'It is with you in Asgard, a realm of halls full of giant bosses that come in waves: it just came in (in), a wave comes (wave), a wave is beaten (clear).', pri: PRI.MODE, mood: 'scared', heat: 1, min: 180, cases: ['in', 'wave', 'clear'], calm: ['clear'], facts: ['name'], only: true, talk: true });
t({ id: 'dark', title: 'In The Dark', group: 'match', when: 'Blackout: the lights are out in the whole map, every tank sees only as far as its own small light.', pri: PRI.SMALL, mood: 'scared', heat: 0, min: 80, talk: true });
t({ id: 'hunted', title: 'The Hunted Leader', group: 'match', when: 'Manhunt: the tank with the top score turns green, and everybody hunts it because a kill gives its whole score. It is the green one itself now (me), or somebody else just became it (other).', pri: PRI.MODE, mood: 'scared', heat: 1, min: 140, cases: ['me', 'other'], facts: ['name'], only: true, talk: true });
t({ id: 'walls', title: 'The Walls Move', group: 'match', when: 'Magic Maze: the walls of the maze slide to new places all the time, and one just moved near it.', pri: PRI.SMALL, mood: 'funny', heat: 0, min: 80, talk: true });
t({ id: 'cells', title: 'The Next Fight', group: 'match', when: 'Colosseum: eight gladiators wait in cells above the arena, two doors open, two tanks fight until one falls. It says it before or while others fight.', pri: PRI.MODE, mood: 'hype', heat: 0, min: 80, talk: true });

export const BC_TOPICS: readonly BcTopic[] = T;

const _at = new Map<string, number>();
for (let i = 0; i < T.length; i++) _at.set(T[i].id, i);
export function topicAt(id: string): number { const i = _at.get(id); return i === undefined ? -1 : i; }

export function caseBits(topic: BcTopic, have: readonly string[]): number {
  let b = 0;
  for (const w of have) {
    const k = topic.cases === undefined ? -1 : topic.cases.indexOf(w);
    if (k < 0) throw new Error(`bot chat ${topic.id}: unknown case ${w}`);
    b |= 1 << k;
  }
  return b >>> 0;
}
