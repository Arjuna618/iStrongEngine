import React, { useState, useCallback, useRef, useLayoutEffect, useEffect, useReducer } from 'react';
import { GameLogic } from '../game/GameLogic';
import { ScrollArea } from './ui/ScrollArea';
import { getUiSizeSetting, setUiSizeSetting, UI_SIZE_MIN, UI_SIZE_MAX } from '../utils/useMenuScale';
import { getCumulativeZoom } from '../utils/zoomCompensation';
import { getTipsEnabled, setTipsEnabled, fireTip } from '../utils/tips';
import { Collapse, Reveal } from './kit/Collapse';
import { Group, ToggleRow, SliderRow, SelectRow, FieldRow, headerIcon } from './kit/kit';
import { NumberBox } from './kit/NumberBox';
import { HdAppWindow, HdImage03, HdListSetting, HdDeveloper } from './ui/icons';
import {
  RENDER_QUALITY_LEVELS, getRenderQualitySetting, setRenderQualitySetting,
  subscribeRenderQuality, getAutoChosenScale, renderQualityLabel, type RenderQualitySetting,
} from '../utils/renderQuality';
import { canView3D, getMouse3D, getView3D, MOUSE_3D_MAX, MOUSE_3D_MIN, setMouse3D, setView3D, subscribeView3D } from '../utils/view3d';
import {
  FRAME_RATE_PRESETS, FRAME_RATE_CUSTOM_MIN, FRAME_RATE_CUSTOM_MAX, getFrameRateSetting, getFrameRateCustom,
  setFrameRateSetting, setFrameRateCustom, subscribeFrameRate, type FrameRateSetting,
} from '../utils/frameRateLimit';
import { SMALL_FIX } from '../game/smallFixSwitch';
import { GAME_THEMES, gameThemeId, gameThemeSync, setGameThemeSync, setGameThemePick, borderBlend, setBorderBlend, previewBorderBlend, THEME_SYNC_LOCKED } from '../utils/gameTheme';

const liveBlend = (v: number | null) => previewBorderBlend(v === null ? null : v / 100);
import { useGameThemeVersion } from '../utils/useGameTheme';
import { toggleTheme } from '../utils/theme';
import { UI_THEMES, uiThemeId, setUiTheme, subscribeUiTheme } from '../utils/uiTheme';

const QUALITY_OPTIONS: { value: string; label: string }[] = SMALL_FIX.RQ958 !== 0
  ? [...RENDER_QUALITY_LEVELS.map(l => ({ value: String(l), label: renderQualityLabel(l) })), { value: 'auto', label: 'Auto' }]
  : [{ value: 'auto', label: 'Auto' }, ...RENDER_QUALITY_LEVELS.map(l => ({ value: String(l), label: renderQualityLabel(l) }))];

const FRAME_RATE_OPTIONS: { value: string; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  ...FRAME_RATE_PRESETS.map(f => ({ value: String(f), label: `${f} FPS` })),
  { value: 'custom', label: 'Custom' },
];

const GAME_THEME_OPTIONS: { value: string; label: string }[] = GAME_THEMES.map(t => ({ value: t.id, label: t.label }));

const UI_THEME_OPTIONS: { value: string; label: string }[] = UI_THEMES.map(t => ({ value: t.id, label: t.label }));


interface Props {
  logic: GameLogic | null;
  onUpdate: () => void;
  className?: string;
  developer?: boolean;
}

export const SandboxSettingsUI: React.FC<Props> = ({ logic, onUpdate, className, developer = false }) => {
  if (!logic) return null;
  const s = logic.state;

  const [uiSizeDraft, setUiSizeDraft] = useState<number>(() => Math.round(getUiSizeSetting() * 100));
  const uiSizeNow = Math.round(getUiSizeSetting() * 100);
  const uiSizeSeen = useRef(uiSizeNow);
  if (uiSizeSeen.current !== uiSizeNow) { uiSizeSeen.current = uiSizeNow; if (uiSizeDraft !== uiSizeNow) setUiSizeDraft(uiSizeNow); }
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const uiSizeRowRef = useRef<HTMLDivElement>(null);
  const uiSizeAnchorRef = useRef<{ scroller: HTMLElement; contentTop: number; frac: number } | null>(null);
  const commitUiSize = useCallback((v: number) => {
    const row = uiSizeRowRef.current;
    const scroller = row ? (row.closest('.tool-scrollbar') as HTMLElement | null) : null;
    if (row && scroller && scroller.clientHeight > 0) {
      const z = getCumulativeZoom(scroller) || 1;
      const localDelta = (row.getBoundingClientRect().top - scroller.getBoundingClientRect().top) / z;
      uiSizeAnchorRef.current = {
        scroller,
        contentTop: scroller.scrollTop + localDelta,
        frac: localDelta / scroller.clientHeight,
      };
    }
    setUiSizeSetting(v / 100);
    setUiSizeDraft(Math.round(getUiSizeSetting() * 100));
  }, []);
  useLayoutEffect(() => {
    const a = uiSizeAnchorRef.current;
    if (!a) return;
    uiSizeAnchorRef.current = null;
    a.scroller.scrollTop = a.contentTop - a.frac * a.scroller.clientHeight;
  });

  const handleChange = useCallback((key: string, val: any) => {
    logic.updateState({ [key]: val });
    onUpdate();
  }, [logic, onUpdate]);

  const tipsOn = getTipsEnabled();
  const handleTipsToggle = useCallback((v: boolean) => {
    setTipsEnabled(v);
    bump();
  }, []);

  const [quality, setQuality] = useState<RenderQualitySetting>(() => getRenderQualitySetting());
  const [view3D, setView3DShown] = useState<boolean>(() => getView3D());
  const [mouse3D, setMouse3DShown] = useState<number>(() => getMouse3D());
  useEffect(() => subscribeView3D(() => { setView3DShown(getView3D()); setMouse3DShown(getMouse3D()); }), []);
  const [autoScale, setAutoScale] = useState<number>(() => getAutoChosenScale());
  useEffect(() => subscribeRenderQuality(() => {
    setQuality(getRenderQualitySetting());
    setAutoScale(getAutoChosenScale());
  }), []);
  const handleQualityChange = useCallback((v: string) => {
    setRenderQualitySetting(v === 'auto' ? 'auto' : parseFloat(v));
  }, []);

  const [frameRate, setFrameRateShown] = useState<FrameRateSetting>(() => getFrameRateSetting());
  const [frameCustom, setFrameCustomShown] = useState<number>(() => getFrameRateCustom());
  useEffect(() => subscribeFrameRate(() => {
    setFrameRateShown(getFrameRateSetting());
    setFrameCustomShown(getFrameRateCustom());
  }), []);
  const handleFrameRate = useCallback((v: string) => {
    setFrameRateSetting(v === 'normal' || v === 'custom' ? v : Number(v));
  }, []);
  const handleFrameCustom = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value.trim();
    if (t === '') return;
    const n = Number(t);
    if (Number.isFinite(n) && n > 0) setFrameRateCustom(n);
  }, []);

  useGameThemeVersion();
  const themeSync = gameThemeSync();
  const handleGameTheme = useCallback((v: string) => {
    const id = v === 'dark' ? 'dark' : 'light';
    if (!gameThemeSync()) { setGameThemePick(id); return; }
    if ((id === 'dark') !== document.documentElement.classList.contains('dark')) toggleTheme();
  }, []);
  const handleThemeSync = useCallback((v: boolean) => { setGameThemeSync(v); }, []);

  const [uiTheme, setUiThemeShown] = useState(uiThemeId);
  useEffect(() => subscribeUiTheme(() => setUiThemeShown(uiThemeId())), []);
  const handleUiTheme = useCallback((v: string) => { setUiTheme(v === 'classic' ? 'classic' : 'modern'); }, []);
  const handleBlend = useCallback((v: number) => { setBorderBlend(v / 100); }, []);

  return (
    <ScrollArea className={className} contentClassName="p-4 space-y-3 overflow-x-hidden">
      <div ref={uiSizeRowRef}>
        <Group title="Interface" icon={headerIcon(HdAppWindow)}>
          <SliderRow label="UI Size" value={uiSizeDraft}
            onChange={setUiSizeDraft}
            onCommit={commitUiSize}
            min={Math.round(UI_SIZE_MIN * 100)} max={Math.round(UI_SIZE_MAX * 100)}
            display={`${uiSizeDraft}%`}
            minLabel="Compact" maxLabel="Large"
            help="Scales the editor panels, menus and popups. Applies when you release the slider. Browser zoom (Ctrl+wheel) no longer resizes the app, use this instead. Saved across sessions. The in game HUD and canvas are unaffected." />
          <ToggleRow label="Show Tips" description="Short hints while you edit." checked={tipsOn} onChange={handleTipsToggle} />
        </Group>
      </div>

      <Group title="Graphics" icon={headerIcon(HdImage03)}>
        <SelectRow label="UI Theme" description="The look of the app's windows and menus."
          help="Modern is the app's own look. Classic dresses every panel, window, menu and popup in the classic game's grey settings look: dark edges, square corners and bold outlined words. It is experimental. The in game HUD and the game's colours keep their own look."
          value={uiTheme} onChange={handleUiTheme} options={UI_THEME_OPTIONS} />
        <SelectRow label="Game Theme" description="Colours of the game and its HUD."
          help={THEME_SYNC_LOCKED
            ? "The look of everything inside the game: the map, the tanks, the shapes and the in game HUD, and every picture of a tank, a shape or a map in the app. The game and the app share one theme, so picking one here changes the app's too, as the sun and moon button does."
            : "The look of everything inside the game: the map, the tanks, the shapes and the in game HUD, and every picture of a tank, a shape or a map in the app. The app's own windows keep the theme of the sun and moon button."}
          value={gameThemeId()} onChange={handleGameTheme} options={GAME_THEME_OPTIONS} />
        {!THEME_SYNC_LOCKED && <ToggleRow label="Sync Theme" description="The game and the app share one theme."
          help="On: the game always shows the app's theme, and changing either one changes both. Off: any game theme goes with any app theme."
          checked={themeSync} onChange={handleThemeSync} />}
        <SliderRow label="Border Blend" deferred onLive={liveBlend} value={Math.round(borderBlend() * 100)}
          onChange={handleBlend} min={0} max={100} format={(v) => `${Math.round(v)}%`}
          minLabel="Fill" maxLabel="Border"
          help="How far every outline in the game is mixed from its fill colour toward the border colour. Each theme has its own (Light 60%, Dark 100%), and picking a theme puts it back." />
        <SelectRow label="Render Quality"
          description="World resolution. Lower runs faster."
          note={quality === 'auto' ? <span className="k-note-one">Auto at {renderQualityLabel(autoScale)} now.</span> : undefined}
          help={SMALL_FIX.RQ958 !== 0
            ? "Draws the world at a lower resolution for more speed on weaker machines: 3/4 of the width and height draws about half the pixels, 1/2 a quarter, 1/3 a ninth. The HUD, minimap and text always stay sharp. Auto lowers it only while the game struggles, and raises it back when it can."
            : "Draws the world at a lower resolution for more speed on weaker machines. The HUD, minimap and text always stay sharp. Auto lowers quality only while the game struggles, and raises it back when it can."}
          value={String(quality)} onChange={handleQualityChange} options={QUALITY_OPTIONS} />
        {canView3D() && <ToggleRow label="3D View" description="See the match in 3D, drawn by hand."
          help="The same match seen from above and behind, with walls, tanks and shapes that stand up. The keys and the aim stay the same. Drones and minions, yours and those of bots, reach as far as you can see. The editors stay flat. The moving pictures behind the main menu are in 3D too. Press B in a match to go from the top view to the one behind your tank, to first person and back."
          checked={view3D} onChange={setView3D} />}
        {canView3D() && <Reveal when={view3D}>
          <SliderRow label="Mouse Sensitivity" value={mouse3D} onChange={v => setMouse3D(Math.round(v))} min={MOUSE_3D_MIN} max={MOUSE_3D_MAX} logScale keepUnit={1}
            dragSnap={v => (v > 95 && v < 105 ? 100 : v > 396 ? MOUSE_3D_MAX : v)} format={v => `${Math.round(v)}%`} minLabel="Slower" maxLabel="Faster"
            help="How fast the mouse turns the view behind your tank and in first person. The middle is the normal speed. The top view does not change." />
        </Reveal>}
        {SMALL_FIX.RQ958 !== 0 && <SelectRow label="Frame Rate"
          description="Limit how often the game draws."
          help="Normal draws as often as your screen and computer allow. A number is a limit, not a promise: the game never draws faster than it, and draws slower when your computer cannot keep up. The game itself runs the same at every limit; only the drawing changes. A lower limit saves power and heat. Custom lets you type your own limit."
          value={String(frameRate)} onChange={handleFrameRate} options={FRAME_RATE_OPTIONS} />}
        {SMALL_FIX.RQ958 !== 0 && <Reveal when={frameRate === 'custom'}>
          <FieldRow label="Custom Limit" help={`The most frames a second the game draws, from ${FRAME_RATE_CUSTOM_MIN} to ${FRAME_RATE_CUSTOM_MAX}. Type a whole number; a number outside that range is held at its edge.`}>
            <NumberBox keepText className="k-field k-ev-num" value={frameCustom} min={FRAME_RATE_CUSTOM_MIN} max={FRAME_RATE_CUSTOM_MAX}
              step={1} inputMode="numeric" aria-label="Custom frame rate limit" onChange={handleFrameCustom} />
          </FieldRow>
        </Reveal>}
      </Group>

      <Group title="In Match" icon={headerIcon(HdListSetting)}>
        <ToggleRow label="Show HP Bars" description="Health bars above every entity." checked={s.showHPBars} onChange={v => handleChange('showHPBars', v)} />
        <ToggleRow label="Show Player Names" description="Each tank's name above it." checked={s.showPlayerNames} onChange={v => handleChange('showPlayerNames', v)} />
        <ToggleRow label="Show Player Scores" description="Each tank's score under its name." checked={s.showPlayerScores} onChange={v => handleChange('showPlayerScores', v)} />
        <ToggleRow label="Show Kills Bar" description="The kills bar above your XP bar." checked={s.showKillsBar} onChange={v => handleChange('showKillsBar', v)} />
        <ToggleRow label="Bots Chat" description="Bots write in the chat and answer you."
          help="Bots write about what happens to them and answer what you write. In a free for all you can ask a bot for peace, ask it to play with you, or provoke it. A bot that agrees to play with you follows you, even through portals. Off: bots never write and never react to what you write."
          checked={s.botsChat} onChange={v => handleChange('botsChat', v)} />
      </Group>

      <Collapse open={developer && logic.debugAccess()} gapInside reveal="self" ownAct>
        <Group title="Developer" icon={headerIcon(HdDeveloper)}>
          <ToggleRow label="Debug Mode" description="Debug tools in the pause menu." checked={s.debugMode} onChange={v => { if (!logic.debugAccess()) return; if (!v) { logic._debugPowersOff(); onUpdate(); return; } handleChange('debugMode', v); fireTip('debugEnabled'); }} />
          <Reveal when={s.debugMode && logic.debugAccess()}>
            <ToggleRow label="Show All Minimap" description="Reveals everything on the minimap."
              checked={s.showAllMinimap} onChange={v => handleChange('showAllMinimap', v)} />
          </Reveal>
        </Group>
      </Collapse>
    </ScrollArea>
  );
};
