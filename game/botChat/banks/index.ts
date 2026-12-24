import runTankLines from './run-tank';
import runBossLines from './run-boss';
import runDreadLines from './run-dread';
import lostLines from './lost';
import farLines from './far';
import chaseLines from './chase';
import trapLines from './trap';
import trapLongLines from './trap-long';
import betrayLines from './betray';
import betrayedLines from './betrayed';
import rareShinyLines from './rare-shiny';
import rareLegendaryLines from './rare-legendary';
import rareShadowLines from './rare-shadow';
import rareRainbowLines from './rare-rainbow';
import rareSolidLines from './rare-solid';
import nofightLines from './nofight';
import wagNoLines from './wag-no';
import wagYesLines from './wag-yes';
import killLines from './kill';
import peaceYesLines from './peace-yes';
import peaceNoLines from './peace-no';
import teamYesLines from './team-yes';
import noWeakLines from './no-weak';
import noMehLines from './no-meh';
import noBusyLines from './no-busy';
import noTrustLines from './no-trust';
import noDreadLines from './no-dread';
import noFullLines from './no-full';
import noSpinLines from './no-spin';
import noAgainLines from './no-again';
import whoLines from './who';
import whoNoneLines from './who-none';
import whatLines from './what';
import whatHelpLines from './what-help';
import whatStopLines from './what-stop';
import madLines from './mad';
import scaredLines from './scared';
import whateverLines from './whatever';
import alreadyTeamLines from './already-team';
import alreadyPeaceLines from './already-peace';
import helloLines from './hello';
import calledLines from './called';
import cyaLines from './cya';
import welcomeLines from './welcome';
import laughLines from './laugh';
import ggLines from './gg';
import howareyouLines from './howareyou';
import doingLines from './doing';
import whyLines from './why';
import areyoubotLines from './areyoubot';
import dunnoLines from './dunno';
import itsokLines from './itsok';
import spamLines from './spam';
import sameTeamLines from './same-team';
import otherTeamLines from './other-team';
import nofightzoneLines from './nofightzone';
import hasGroupLines from './has-group';
import askPeaceLines from './ask-peace';
import askTeamLines from './ask-team';
import mercyLines from './mercy';
import keepupLines from './keepup';
import onesecLines from './onesec';
import byeLeaveLines from './bye-leave';
import byeSentLines from './bye-sent';
import portalLines from './portal';
import waitLines from './wait';
import whereLines from './where';
import sorryLines from './sorry';
import hitSoftLines from './hit-soft';
import hitAnnoyedLines from './hit-annoyed';
import hitLeaveLines from './hit-leave';
import hitFightLines from './hit-fight';
import carefulLines from './careful';
import killFriendLines from './kill-friend';
import walkLines from './walk';
import heDiedLines from './he-died';
import heBackLines from './he-back';
import thereLines from './there';
import meBackLines from './me-back';
import okLines from './ok';
import stayLines from './stay';
import askLeaveLines from './ask-leave';
import warnedLines from './warned';
import seatsFullLines from './seats-full';
import stayNearLines from './stay-near';
import nodLines from './nod';
import onlyOneLines from './only-one';
import luckLines from './luck';
import luckBackLines from './luck-back';
import wonLines from './won';
import defeatLines from './defeat';
import mateFellLines from './mate-fell';
import flagTookLines from './flag-took';
import flagGoneLines from './flag-gone';
import flagHomeLines from './flag-home';
import flagScoredLines from './flag-scored';
import goalUsLines from './goal-us';
import goalThemLines from './goal-them';
import waveComeLines from './wave-come';
import waveDoneLines from './wave-done';
import postGoneLines from './post-gone';
import postBackLines from './post-back';
import postTookLines from './post-took';
import lastStandLines from './last-stand';
import domOursLines from './dom-ours';
import domLostLines from './dom-lost';
import shipOursLines from './ship-ours';
import shipTheirsLines from './ship-theirs';
import tagLines from './tag';
import deadRiseLines from './dead-rise';
import deadFewLines from './dead-few';
import dreadsLines from './dreads';
import nexusLines from './nexus';
import forgeLines from './forge';
import asgardLines from './asgard';
import darkLines from './dark';
import huntedLines from './hunted';
import wallsLines from './walls';
import cellsLines from './cells';

export const BANK_TEXT: Readonly<Record<string, string>> = {
  'run.tank': runTankLines,
  'run.boss': runBossLines,
  'run.dread': runDreadLines,
  'lost': lostLines,
  'far': farLines,
  'chase': chaseLines,
  'trap': trapLines,
  'trap.long': trapLongLines,
  'betray': betrayLines,
  'betrayed': betrayedLines,
  'rare.shiny': rareShinyLines,
  'rare.legendary': rareLegendaryLines,
  'rare.shadow': rareShadowLines,
  'rare.rainbow': rareRainbowLines,
  'rare.solid': rareSolidLines,
  'nofight': nofightLines,
  'wag.no': wagNoLines,
  'wag.yes': wagYesLines,
  'kill': killLines,
  'peace.yes': peaceYesLines,
  'peace.no': peaceNoLines,
  'team.yes': teamYesLines,
  'no.weak': noWeakLines,
  'no.meh': noMehLines,
  'no.busy': noBusyLines,
  'no.trust': noTrustLines,
  'no.dread': noDreadLines,
  'no.full': noFullLines,
  'no.spin': noSpinLines,
  'no.again': noAgainLines,
  'who': whoLines,
  'who.none': whoNoneLines,
  'what': whatLines,
  'what.help': whatHelpLines,
  'what.stop': whatStopLines,
  'mad': madLines,
  'scared': scaredLines,
  'whatever': whateverLines,
  'already.team': alreadyTeamLines,
  'already.peace': alreadyPeaceLines,
  'hello': helloLines,
  'called': calledLines,
  'cya': cyaLines,
  'welcome': welcomeLines,
  'laugh': laughLines,
  'gg': ggLines,
  'howareyou': howareyouLines,
  'doing': doingLines,
  'why': whyLines,
  'areyoubot': areyoubotLines,
  'dunno': dunnoLines,
  'itsok': itsokLines,
  'spam': spamLines,
  'same.team': sameTeamLines,
  'other.team': otherTeamLines,
  'nofightzone': nofightzoneLines,
  'has.group': hasGroupLines,
  'ask.peace': askPeaceLines,
  'ask.team': askTeamLines,
  'mercy': mercyLines,
  'keepup': keepupLines,
  'onesec': onesecLines,
  'bye.leave': byeLeaveLines,
  'bye.sent': byeSentLines,
  'portal': portalLines,
  'wait': waitLines,
  'where': whereLines,
  'sorry': sorryLines,
  'hit.soft': hitSoftLines,
  'hit.annoyed': hitAnnoyedLines,
  'hit.leave': hitLeaveLines,
  'hit.fight': hitFightLines,
  'careful': carefulLines,
  'kill.friend': killFriendLines,
  'walk': walkLines,
  'he.died': heDiedLines,
  'he.back': heBackLines,
  'there': thereLines,
  'me.back': meBackLines,
  'ok': okLines,
  'stay': stayLines,
  'ask.leave': askLeaveLines,
  'warned': warnedLines,
  'seats.full': seatsFullLines,
  'stay.near': stayNearLines,
  'nod': nodLines,
  'only.one': onlyOneLines,
  'luck': luckLines,
  'luck.back': luckBackLines,
  'won': wonLines,
  'defeat': defeatLines,
  'mate.fell': mateFellLines,
  'flag.took': flagTookLines,
  'flag.gone': flagGoneLines,
  'flag.home': flagHomeLines,
  'flag.scored': flagScoredLines,
  'goal.us': goalUsLines,
  'goal.them': goalThemLines,
  'wave.come': waveComeLines,
  'wave.done': waveDoneLines,
  'post.gone': postGoneLines,
  'post.back': postBackLines,
  'post.took': postTookLines,
  'last.stand': lastStandLines,
  'dom.ours': domOursLines,
  'dom.lost': domLostLines,
  'ship.ours': shipOursLines,
  'ship.theirs': shipTheirsLines,
  'tag': tagLines,
  'dead.rise': deadRiseLines,
  'dead.few': deadFewLines,
  'dreads': dreadsLines,
  'nexus': nexusLines,
  'forge': forgeLines,
  'asgard': asgardLines,
  'dark': darkLines,
  'hunted': huntedLines,
  'walls': wallsLines,
  'cells': cellsLines,
};
