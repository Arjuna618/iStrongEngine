import React from 'react';
import type { GameLogic } from '../game/GameLogic';
import { GameModeConfig, TEAM_NAMES, TeamRow, TeamRowKey, TeamBehaviorWord, isFfaStyleMode, groupSizeForMode, modeTeamName, modeTeamSlot, kindMode } from '../types';
import { SMALL_FIX } from '../game/smallFixSwitch';
import { CM_USE, cmHex } from '../utils/colorMap';
import { isGameDark } from '../utils/gameColors';
import { ToggleRow, SliderRow, SelectRow, FieldRow, TextField, Divider } from './kit/kit';
import { Reveal } from './kit/Collapse';
import { TEXT_LIMITS } from './kit/textLimits';
import { ColorMapControl, ColorMapSwitch } from './shared/ColorMapField';
import type { ColorMapValue } from './shared/colorMapRules';
import {
  TEAM_ROW_KEYS, TEAM_BEHAVIORS, TEAM_BEHAVIOR_LABELS, teamRowKeysOf, teamRowOf, modeHasTeamRows, SQUAD_MIN, SQUAD_MAX,
  allyShownOn, allyRowsWith,
} from '../game/teamRules';

const BEHAVIOR_OPTIONS = TEAM_BEHAVIORS.map(b => ({ value: b, label: TEAM_BEHAVIOR_LABELS[b] }));
const BEHAVIOR_HELP: Record<TeamRowKey, string> = {
  t1: '', t2: '', t3: '', t4: '',
  ffa: 'How the tanks of this free for all treat each other and the others. Friendly To Own Team: no tank of it hurts another.',
  bosses: 'How the bosses treat each other and every other team.',
  shapes: 'How the sentries, sentinels and crashers treat each other and every other team.',
};
const TEAM_HELP = 'Friendly To Own Team: fights every other team. Attacks Everyone: its own tanks fight each other too. Neutral Until Attacked: it fights a tank only after that tank hurt it. Allied With Chosen Teams: it never hurts or aims at the teams you pick, and they never hurt or aim at it.';

function rowName(key: TeamRowKey): string {
  if (key === 'ffa') return 'Free For All';
  if (key === 'bosses') return 'Bosses';
  if (key === 'shapes') return 'Sentries And Crashers';
  return TEAM_NAMES[Number(key.slice(1)) - 1] ?? key;
}

function colorValueOf(row: TeamRow, i: number, dark: boolean): ColorMapValue {
  if (typeof row.colorMap === 'number' && row.colorMap >= 0) return { color: cmHex(row.colorMap, dark, CM_USE.TANK), colorMap: row.colorMap, colorFree: row.colorFree };
  if (typeof row.color === 'string') return { color: row.color, colorMap: undefined, colorFree: row.colorFree };
  const slot = modeTeamSlot(i);
  return { color: cmHex(slot, dark, CM_USE.TANK), colorMap: slot, colorFree: undefined };
}

export function teamListShown(config: GameModeConfig): boolean {
  return SMALL_FIX.TT893 !== 0 && modeHasTeamRows(config) && !config.preset;
}

interface Props { logic: GameLogic; config: GameModeConfig; onUpdate: () => void; lead: boolean }

export const TeamsListRows: React.FC<Props> = ({ logic, config, onUpdate, lead }) => {
  const shown = teamListShown(config);
  const keys = shown ? teamRowKeysOf(config) : [];
  const ffaStyle = isFfaStyleMode(kindMode(config));
  const dark = isGameDark();

  const writeRow = (key: TeamRowKey, patch: Partial<TeamRow>) => {
    const gm = logic.state.gameModeConfig;
    const rows = { ...(gm.teamRules?.rows ?? {}) };
    rows[key] = { ...teamRowOf(gm, key), ...patch };
    logic.updateState({ gameModeConfig: { ...gm, teamRules: { rows } } });
    onUpdate();
  };
  const writeSquads = (on: boolean, size: number) => {
    const gm = logic.state.gameModeConfig;
    logic.updateState({ gameModeConfig: { ...gm, squads: { on, size } } });
    onUpdate();
  };
  const ownSize = groupSizeForMode(kindMode(config));
  const squadsNow = config.squads ? config.squads.on : ownSize > 0;
  const squadSize = config.squads ? config.squads.size : (ownSize > 0 ? ownSize : SQUAD_MIN);

  return (
    <Reveal when={shown}>
      <div>
        <Reveal when={lead}><Divider /></Reveal>
        <Reveal when={ffaStyle}>
          <ToggleRow label="Squads" description="Tanks play in small teams."
            help="Every tank of this free for all plays in a squad: squad mates never hurt each other. Takes effect when the match starts."
            checked={squadsNow} onChange={on => writeSquads(on, squadSize)} />
          <Reveal when={squadsNow}>
            <SliderRow label="Squad Size" help="How many tanks play in one squad." min={SQUAD_MIN} max={SQUAD_MAX} step={1}
              value={squadSize} onChange={v => writeSquads(true, v)} />
          </Reveal>
          <Divider />
        </Reveal>
        {TEAM_ROW_KEYS.map(key => {
          const on = keys.includes(key);
          const row = teamRowOf(config, key);
          const isTeam = key === 't1' || key === 't2' || key === 't3' || key === 't4';
          const i = isTeam ? Number(key.slice(1)) - 1 : -1;
          const others = keys.filter(k => k !== key);
          const color = isTeam ? colorValueOf(row, i, dark) : null;
          return (
            <Reveal key={key} when={on}>
              {keys.indexOf(key) > 0 && <Divider />}
              <div className="k-section-head"><span className="k-subhead">{rowName(key)}</span></div>
              {isTeam && color && (<>
                <FieldRow label="Name" help="The team's name in the game." stacked>
                  <TextField maxLength={TEXT_LIMITS.NAME} value={row.name ?? ''} placeholder={modeTeamName(i)}
                    onChange={v => writeRow(key, { name: v === '' ? undefined : v })} />
                </FieldRow>
                <ColorMapSwitch value={color} use={CM_USE.TANK} compact
                  onChange={c => writeRow(key, { color: c.color, colorMap: c.colorMap, colorFree: c.colorFree })} />
                <ColorMapControl label="Color" help="The team's color: its tanks, its rounds, its base and its dots on the minimap."
                  value={color} use={CM_USE.TANK}
                  onChange={c => writeRow(key, { color: c.color, colorMap: c.colorMap, colorFree: c.colorFree })} />
              </>)}
              <SelectRow label="Behavior" help={isTeam ? TEAM_HELP : BEHAVIOR_HELP[key] + ' ' + TEAM_HELP}
                value={row.behavior} options={BEHAVIOR_OPTIONS}
                onChange={v => writeRow(key, { behavior: v as TeamBehaviorWord })} />
              <Reveal when={row.behavior === 'allied'}>
                {others.map(k => (
                  <ToggleRow key={k} label={`Allied With ${rowName(k)}`}
                    help="Allies never hurt or aim at each other, both ways."
                    checked={allyShownOn(config, key, k)}
                    onChange={v => {
                      const gm = logic.state.gameModeConfig;
                      logic.updateState({ gameModeConfig: { ...gm, teamRules: { rows: allyRowsWith(gm, key, k, v) } } });
                      onUpdate();
                    }} />
                ))}
              </Reveal>
            </Reveal>
          );
        })}
      </div>
    </Reveal>
  );
};
