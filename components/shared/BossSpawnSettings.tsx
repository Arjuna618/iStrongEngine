import { SMALL_FIX } from '../../game/smallFixSwitch';
import { pushUndoAction } from '../shell/undoActions';
import { useSettingUndo } from '../kit/settingUndo';
import { TEXT_LIMITS } from '../kit/textLimits';
import { UNDO_ELSEWHERE } from './sameProjectUndo';
import { toast } from '../ui/Toast';
import { firstFreeName } from '../../game/MapEditor';
import React, { useState, useMemo, useRef, useCallback } from 'react';
import { Plus, Trash2, Pencil } from '../ui/icons';
import { VirtualList } from '../kit/VirtualList';
import { openContextMenu } from '../shell/ContextMenu';

const BOSS_ROW_H = 31;
const BOSS_ROWS = 6;
import type { LibraryItem, MapConfig, BossGroupConfig } from '../../types';
import type { GameLogic } from '../../game/GameLogic';
import { ContentLibraryButton } from '../library/ContentLibraryButton';
import { SliderRow, ToggleItem } from './mapDesignerControls';
import { Reveal, MotionList, MotionRow } from '../kit/Collapse';
import { IconButton, Button, FieldRow, Segmented } from '../kit/kit';
import { ISTRONG_BOSS_CATEGORIES, ISTRONG_GAR_CATEGORIES } from '../../game/istrong/bossPick';
import { useEscapeOwner } from './escapeStack';
import { BossTanksPopup } from '../BossTanksPopup';
import { shownNameOfWord } from '../../game/tankByName';
import {
  BOSS_MAX_GROUPS,
  BOSS_MIN_DELAY_MS, BOSS_MAX_DELAY_MS, BOSS_MIN_COOLDOWN_MS, BOSS_MAX_COOLDOWN_MS,
  bossInitialDelay, bossSpawnCooldown, bossesCanGrow, bossesUsePortals, bossGroupsOf,
  bossGroupEligible, defaultBossGroups, copyBossGroup,
  bossGroupChances, bossGroupsWithChance, bossStrengthEveryWay,
  istrongCategoriesOf,
} from '../../game/BossSpawn';
import { bossShares, type StatShares } from '../../game/statShares';
import { StatSharesRow } from './StatShares';

interface Props {
  config: MapConfig;
  updateConfig: (partial: Partial<MapConfig>, control?: string) => void;
  tankLibrary: LibraryItem[];
  logic?: GameLogic | null;
  placeKey?: string;
  historyOwnsUndo?: boolean;
}

function withGroup(groups: readonly BossGroupConfig[], index: number, patch: Partial<BossGroupConfig>): BossGroupConfig[] {
  const next = groups.map(copyBossGroup);
  if (next[index]) next[index] = { ...next[index], ...patch };
  return next;
}

type BossCat = { id: string; weight: number };
const BOSS_PACK_OPTIONS: { value: 'arras' | 'istrong'; label: string }[] = [{ value: 'arras', label: 'Arras' }, { value: 'istrong', label: 'iStrong' }];
function bossCatsOf(config: MapConfig): BossCat[] {
  const list = config.bossCategories;
  if (Array.isArray(list) && list.length > 0) return list.map(c => ({ id: c.id, weight: c.weight }));
  return ISTRONG_BOSS_CATEGORIES.map(k => ({ id: k.id, weight: 1 }));
}
function bossCatChances(cats: readonly BossCat[]): number[] {
  const w = ISTRONG_BOSS_CATEGORIES.map(k => { const c = cats.find(x => x.id === k.id); return c && c.weight > 0 ? c.weight : 0; });
  const out = w.map(() => 0);
  let total = 0;
  for (const x of w) total += x;
  if (!(total > 0)) return out;
  const live: number[] = [], frac: number[] = [];
  let sum = 0;
  for (let i = 0; i < w.length; i++) {
    if (!(w[i] > 0)) continue;
    const exact = (w[i] / total) * 100;
    out[i] = Math.floor(exact);
    frac[i] = exact - out[i];
    sum += out[i];
    live.push(i);
  }
  live.sort((a, b) => (frac[b] - frac[a]) || (a - b));
  for (let k = 0; k < 100 - sum && k < live.length; k++) out[live[k]]++;
  return out;
}
function bossCatsWithChance(cats: readonly BossCat[], id: string, pct: number): BossCat[] {
  const out = cats.map(c => ({ id: c.id, weight: c.weight }));
  const me = out.find(c => c.id === id);
  if (!me) return out;
  const p = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  let others = 0, count = 0;
  const shares = (c: BossCat): boolean => c !== me && (SMALL_FIX.G1523 === 0 || ISTRONG_BOSS_CATEGORIES.some(k => k.id === c.id));
  for (const c of out) if (shares(c)) { others += Math.max(0, c.weight); count++; }
  me.weight = Math.round(p * 1000) / 1000;
  if (count === 0) return out;
  const rest = 100 - p;
  for (const c of out) if (shares(c)) c.weight = Math.round((others > 0 ? (rest * Math.max(0, c.weight)) / others : rest / count) * 1000) / 1000;
  return out;
}
function statsMoved(a: StatShares | undefined, b: StatShares | undefined): string {
  const A = (a ?? {}) as Record<string, unknown>, B = (b ?? {}) as Record<string, unknown>;
  return Object.keys({ ...A, ...B }).filter(k => A[k] !== B[k]).sort().join('+');
}
function bossCatsWithOn(cats: readonly BossCat[], id: string, on: boolean): BossCat[] {
  if (!on) return cats.filter(c => c.id !== id).map(c => ({ id: c.id, weight: c.weight }));
  if (cats.some(c => c.id === id)) return cats.map(c => ({ id: c.id, weight: c.weight }));
  let total = 0;
  for (const c of cats) total += Math.max(0, c.weight);
  const w = cats.length > 0 && total > 0 ? Math.round((total / cats.length) * 1000) / 1000 : 1;
  const next = [...cats.map(c => ({ id: c.id, weight: c.weight })), { id, weight: w }];
  const order = (x: string) => ISTRONG_BOSS_CATEGORIES.findIndex(k => k.id === x);
  return next.sort((a, b) => order(a.id) - order(b.id));
}

function durationLabel(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r === 0 ? `${m}m` : `${m}m ${r}s`;
}

const GroupCard: React.FC<{
  groups: readonly BossGroupConfig[];
  index: number;
  updateConfig: (partial: Partial<MapConfig>, control?: string) => void;
  tankLibrary: LibraryItem[];
  logic?: GameLogic | null;
  onDelete: (index: number) => void;
}> = ({ groups, index, updateConfig, tankLibrary, logic, onDelete }) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const g = groups[index];
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState('');
  const cancelled = useRef(false);
  const startRename = () => { cancelled.current = false; setDraft(g.name); setRenaming(true); };
  const rename = useSettingUndo<string>(g ? g.name : '', (name) => updateConfig({ bossGroups: withGroup(groups, index, { name }) }));
  const commitRename = () => {
    if (cancelled.current) return;
    const name = draft.trim();
    if (name && name !== g.name) rename(name);
    setRenaming(false);
  };
  const cancelRename = useCallback(() => { cancelled.current = true; setRenaming(false); }, []);
  useEscapeOwner(cancelRename, renaming);
  const canBuild = SMALL_FIX.R803 && logic ? (x: BossGroupConfig) => logic.bossGroupBuildable(x) : undefined;
  const eligible = bossGroupEligible(g) && (!canBuild || canBuild(g));
  const chance = bossGroupChances(groups, canBuild)[index] ?? 0;
  const canChance = Array.isArray(g.tanks) && g.tanks.length > 0 && (!canBuild || canBuild(g));

  const removeTank = (name: string) => {
    updateConfig({ bossGroups: withGroup(groups, index, { tanks: g.tanks.filter(t => t !== name) }) });
  };

  return (
    <div className="k-split k-boss-group">
      <div className="k-split-head"
        onContextMenu={e => {
          if ((e.target as Element).tagName === 'INPUT') return;
          openContextMenu(e, [
            { label: 'Rename', icon: Pencil, onSelect: startRename },
            'sep',
            { label: 'Delete Group', icon: Trash2, onSelect: () => onDelete(index) },
          ]);
        }}>
        {renaming ? (
          <input
            type="text"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commitRename(); } }}
            onFocus={e => e.currentTarget.select()}
            ref={el => { if (el && document.activeElement !== el) el.focus({ preventScroll: true }); }}
            aria-label="Group name"
            maxLength={TEXT_LIMITS.NAME}
            className="k-field flex-1 min-w-0"
          />
        ) : (
          <button type="button" onClick={startRename} className="k-rename k-split-title -ml-1.5 min-w-0" title="Click to rename">{g.name}</button>
        )}
        <span className="flex items-center gap-1 shrink-0">
        {!eligible && g.tanks.length > 0 ? <span className="text-[11px] shrink-0 font-medium text-[var(--text-primary)]">never spawns</span> : null}
          <IconButton label="Delete group" size="sm" onClick={() => onDelete(index)}><Trash2 size={14} /></IconButton>
        </span>
      </div>

      <SliderRow
        label="Chance"
        value={chance}
        disabled={!canChance}
        onChange={v => updateConfig({ bossGroups: bossGroupsWithChance(groups, index, v, canBuild) }, 'group-chance:' + index)}
        min={0} max={100} step={1} suffix="%"
        tooltip="The chance that a boss comes from this group, in percent. All groups together make 100, so moving one moves the others. 0 stops this group. A group with no bosses has no chance until you add some."
      />

      <StatSharesRow value={g.stats} onChange={stats => updateConfig({ bossGroups: withGroup(groups, index, { stats }) }, 'group-stat:' + index + ':' + statsMoved(g.stats, stats))}
        whose="Its bosses'" asFile="As Their Files"
        help="How strong the bosses of this group are, stat by stat, in percent of their own files. 90 is a tenth weaker, 120 a fifth stronger. Their skill points still count as usual. A boss already out keeps the strength it came with." />

      <Reveal when={g.tanks.length > 0}>
      <div className="k-list">
        <VirtualList count={g.tanks.length} rowHeight={BOSS_ROW_H} maxRows={BOSS_ROWS} revealNew
          rowKey={i => g.tanks[i]}
          renderRow={i => {
            const name = g.tanks[i];
            return (
              <div className="k-list-row" onContextMenu={e => openContextMenu(e, [{ label: 'Remove from Group', icon: Trash2, onSelect: () => removeTank(name) }])}>
                <span className="k-fade">{shownNameOfWord(tankLibrary, name, false)}{SMALL_FIX.R803 && logic && !logic.bossNameBuildable(name) ? ' (missing)' : ''}</span>
                <button
                  type="button"
                  onClick={() => removeTank(name)}
                  className="k-list-del"
                  aria-label={`Remove ${shownNameOfWord(tankLibrary, name, false)}`}
                  title="Remove from the group"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          }} />
      </div>
      </Reveal>

      <ContentLibraryButton onClick={() => setPickerOpen(true)} disabled={!logic} />

      {pickerOpen && logic && (
        <BossTanksPopup
          groupName={g.name}
          selectedTanks={g.tanks}
          library={tankLibrary}
          logic={logic}
          onConfirm={names => {
            updateConfig({ bossGroups: withGroup(groups, index, { tanks: names }) });
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
};

export const BossSpawnSettings: React.FC<Props> = ({ config, updateConfig, tankLibrary, logic, placeKey, historyOwnsUndo }) => {
  const toolUndo = !(SMALL_FIX.G1274 !== 0 && historyOwnsUndo === true);
  const enabled = config.enableBossSpawns === true;
  const groups = bossGroupsOf(config);
  const canGrow = bossesCanGrow(config);
  const istrong = config.bossPack === 'istrong';
  const cats = bossCatsOf(config);
  const catChances = bossCatChances(cats);
  const catsOn = ISTRONG_BOSS_CATEGORIES.filter(k => cats.some(c => c.id === k.id)).length;
  const pickPack = (v: 'arras' | 'istrong') => {
    if (v !== 'istrong') { updateConfig({ bossPack: undefined }); return; }
    if (Array.isArray(config.bossCategories) && config.bossCategories.length > 0) { updateConfig({ bossPack: 'istrong' }); return; }
    const ofGroups = istrongCategoriesOf(groups);
    updateConfig({ bossPack: 'istrong', bossCategories: ofGroups.length > 0 ? ofGroups : ISTRONG_GAR_CATEGORIES.map(c => ({ id: c.id, weight: c.weight })) });
  };

  const anyEligible = useMemo(() => groups.some(g => bossGroupEligible(g) && (!SMALL_FIX.R803 || !logic || logic.bossGroupBuildable(g))), [groups, logic, tankLibrary]);
  const keysRef = useRef<number[]>([]);
  const nextKey = useRef(0);
  if (keysRef.current.length !== groups.length) keysRef.current = groups.map(() => nextKey.current++);
  const copyGroups = () => groups.map(copyBossGroup);
  const latestUpdate = useRef(updateConfig);
  latestUpdate.current = updateConfig;
  const placeNow = `${placeKey ?? ''}|${logic?.state.gameModeConfig?.mode ?? ''}|${logic?.projectEpoch ?? 0}`;
  const placeRef = useRef(placeNow);
  placeRef.current = placeNow;
  const samePlace = (run: () => void): (() => void) => {
    const at = placeRef.current;
    return () => { if (SMALL_FIX.R824 && placeRef.current !== at) { toast('info', UNDO_ELSEWHERE); return; } run(); };
  };
  const deleteGroup = (index: number) => {
    const before = copyGroups(), beforeKeys = keysRef.current;
    keysRef.current = keysRef.current.filter((_, i) => i !== index);
    updateConfig({ bossGroups: copyGroups().filter((_, i) => i !== index) });
    if (SMALL_FIX.R811) { toast('success', `Deleted "${before[index].name}". Ctrl Z brings it back.`); if (logic && toolUndo) pushUndoAction(logic, samePlace(() => { keysRef.current = beforeKeys; latestUpdate.current({ bossGroups: before }); })); }
  };

  const strengthRow = (
    <ToggleItem
      label="Strength For Every Boss"
      checked={bossStrengthEveryWay(config)}
      onChange={v => updateConfig({ bossStrengthEveryWay: v })}
      desc="A boss from these groups has its group's Strength however it comes: from the Spawn Tool, a command, a Map Events Entity Type with no Strength of its own, or a boss you take over and play. Off: only the bosses this system brings and $spawnboss calls."
    />
  );
  return (
    <>
      <ToggleItem
        label="Spawn Bosses"
        checked={enabled}
        onChange={v => {
          if (v && groups.length === 0 && (SMALL_FIX.G813 === 0 || !Array.isArray(config.bossGroups))) updateConfig({ enableBossSpawns: true, bossGroups: logic?.shippedBossGroups() ?? defaultBossGroups() });
          else updateConfig({ enableBossSpawns: v });
        }}
        desc="One boss roams the map at a time. When it dies, another arrives after a delay."
      />

      <Reveal when={enabled}>
        <div className="space-y-2 mt-1">

          <SliderRow
            label="First Boss"
            value={bossInitialDelay(config)}
            onChange={v => updateConfig({ bossInitialDelay: v }, 'first-boss')}
            min={BOSS_MIN_DELAY_MS} max={BOSS_MAX_DELAY_MS} step={5000}
            display={durationLabel}
            tooltip="How long after the game starts before the first boss appears."
          />

          <SliderRow
            label="Between Bosses"
            value={bossSpawnCooldown(config)}
            onChange={v => updateConfig({ bossSpawnCooldown: v }, 'between-bosses')}
            min={BOSS_MIN_COOLDOWN_MS} max={BOSS_MAX_COOLDOWN_MS} step={5000}
            display={durationLabel}
            tooltip="How long after a boss dies before the next one arrives. A boss that is never killed stays forever, so the next one waits."
          />


          <FieldRow label="Boss Pack" help="Which bosses come. Arras: the bosses of the groups below, picked by name. iStrong: a random boss of the iStrong pack, of a category you pick, at a random tier from its real boss tier up, never a sentry.">
            <Segmented value={istrong ? 'istrong' : 'arras'} onChange={pickPack} options={BOSS_PACK_OPTIONS} />
          </FieldRow>

          <Reveal when={istrong}>
            <div className="space-y-2">
              <Reveal when={!catChances.some(c => c > 0)}>
                <p className="text-[11px] text-[var(--text-primary)] font-medium py-1">
                  No boss can spawn right now. Give at least one category a chance above 0.
                </p>
              </Reveal>
              {ISTRONG_BOSS_CATEGORIES.map((k, i) => {
                const on = cats.some(c => c.id === k.id);
                const last = on && catsOn <= 1;
                return (
                  <div key={k.id}>
                    <ToggleItem label={k.label} checked={on} disabled={last}
                      why={last ? 'At least one category stays on. To stop the bosses, turn Spawn Bosses off.' : undefined}
                      onChange={v => updateConfig({ bossCategories: bossCatsWithOn(cats, k.id, v) })}
                      desc={`The ${k.label} of the iStrong pack. A boss of this category is a random one of them, at a random tier from its real boss tier up, never a sentry.`} />
                    <Reveal when={on}>
                      <SliderRow label={`${k.label} Chance`} value={catChances[i]}
                        onChange={v => updateConfig({ bossCategories: bossCatsWithChance(cats, k.id, v) }, 'category-chance:' + k.id)}
                        min={0} max={100} step={1} suffix="%"
                        tooltip="The chance that a boss is of this category, in percent. All the categories that are on make 100 together, so moving one moves the others. 0 stops this category." />
                    </Reveal>
                  </div>
                );
              })}
            </div>
          </Reveal>

          <Reveal when={!istrong}>
          <div className="space-y-2">
          <Reveal when={!anyEligible}>
            <p className="text-[11px] text-[var(--text-primary)] font-medium py-1">
              No boss can spawn right now. Add at least one boss to a group and give that
              group a chance above 0.
            </p>
          </Reveal>

          <MotionList gap={8}>
          {groups.map((_g, i) => (
            <GroupCard
              key={keysRef.current[i]}
              groups={groups}
              index={i}
              updateConfig={updateConfig}
              tankLibrary={tankLibrary}
              logic={logic}
              onDelete={deleteGroup}
            />
          ))}
          </MotionList>

          {(groups.length < BOSS_MAX_GROUPS || groups.length > 0) && (
            <MotionRow className="flex items-stretch gap-2">
              {groups.length < BOSS_MAX_GROUPS && (
                <MotionRow.Item key="new" grow><Button block size="sm" icon={<Plus size={14} />}
                  onClick={() => {
                    keysRef.current = [...keysRef.current, nextKey.current++];
                    updateConfig({ bossGroups: [...copyGroups(), { name: SMALL_FIX.R802 ? firstFreeName('Group', groups.map(g => g.name)) : `Group ${groups.length + 1}`, tanks: [], weight: 1, stats: bossShares() }] });
                  }}>
                  New Group
                </Button></MotionRow.Item>
              )}
              {groups.length > 0 && (
                <MotionRow.Item key="reset"><Button size="sm" onClick={() => {
                  const before = copyGroups();
                  updateConfig({ bossGroups: logic?.shippedBossGroups() ?? defaultBossGroups() });
                  if (SMALL_FIX.R811) { toast('success', 'The shipped boss groups are back. Ctrl Z takes it back.'); if (logic && toolUndo) pushUndoAction(logic, samePlace(() => latestUpdate.current({ bossGroups: before }))); }
                }}
                  title="Put the shipped groups back">
                  Reset
                </Button></MotionRow.Item>
              )}
            </MotionRow>
          )}
          </div>
          </Reveal>


          {strengthRow}
          <ToggleItem
            label="Bosses Can Grow"
            checked={canGrow}
            onChange={v => updateConfig({ bossesCanGrow: v })}
            desc="In growth modes, bosses get bigger as they earn score."
          />
          <ToggleItem
            label="Bosses Use Portals"
            checked={bossesUsePortals(config)}
            onChange={v => updateConfig({ bossesUsePortals: v })}
            desc="Lets bosses from the boss spawn system travel through portals and wormholes like other bots. Off: they keep away from every portal, are pushed out of it and never travel. A portal with Blacklist Bosses on always keeps them out."
          />
        </div>
      </Reveal>
      <Reveal when={SMALL_FIX.G812 !== 0 && !enabled}>
        <div className="mt-1">{strengthRow}</div>
      </Reveal>
    </>
  );
};
