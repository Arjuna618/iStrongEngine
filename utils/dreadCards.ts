import type { TankConfig } from '../types';
import { dreadDesign, dreadGunOf, dreadStepOf } from '../game/istrong/realmDreads';
import { realmBossSource } from '../game/istrong/realmStore';
import { gameThemeVersion } from './gameTheme';
import { hudBuildIcon, hudIconSame } from './hudIcon2d';
import type { HudIcon } from './hudIcon2d';

const _looks = new Map<string, HudIcon | null>();
let _looksOf = '';
function lookOf(gun: string, dark: boolean): HudIcon | null {
  const of = (dark ? 'd' : 'l') + gameThemeVersion();
  if (of !== _looksOf) { _looksOf = of; _looks.clear(); }
  let ic = _looks.get(gun);
  if (ic === undefined) {
    const src = realmBossSource(), g = dreadGunOf(gun, src), d = g && dreadDesign(g, null, src);
    ic = d ? hudBuildIcon(d as unknown as TankConfig, dark, undefined) : null;
    _looks.set(gun, ic);
  }
  return ic;
}
const alike = (a: string, b: string, dark: boolean): boolean => { const x = lookOf(a, dark), y = lookOf(b, dark); return x !== null && y !== null && hudIconSame(x, y); };

export function dreadCardShot(hand: string, card: string, cards: readonly string[], dark: boolean): '' | 'D0' | 'D1' {
  const src = realmBossSource(), s = dreadStepOf(hand, card, src);
  if (s === null) return '';
  let show = alike(s.gun, s.was, dark);
  for (let i = 0; i < cards.length && !show; i++) {
    const o = cards[i] === card ? null : dreadStepOf(hand, cards[i], src);
    show = o !== null && o.gun !== s.gun && alike(s.gun, o.gun, dark);
  }
  return show ? (s.from === 0 ? 'D0' : 'D1') : '';
}
