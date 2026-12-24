import { Vector } from '../../utils/MathUtils';
import { AdminPanel } from '../adminPanel';
import { BotChat } from '../botChat/botChat';
import { BotMatch } from '../botChat/match';
import { BotPals } from '../botChat/pals';
import { BotTalk } from '../botChat/talk';
import { BotWatch } from '../botChat/watch';
import { BoxGrid } from '../boxGrid';
import { ChatRecord } from '../chat';
import { ChatCommands } from '../chatCommands';
import { DarkSource, DarkWorld, DarkLight, DarkGlow } from '../darkness';
import { DesignHistory } from '../designHistory';
import { FeelFrame, HfShell } from '../humanFeel';
import { FixedStepInterp } from '../interp';
import { Sfc32 } from '../mapEvents/num';
import { MapEventsVM, Stream } from '../mapEvents/vm';
import { GameMapEventsHost } from '../mapEvents/gameHost';
import { TravelLedger } from '../travel';
import { MagicMover } from '../magicMazeMove';
import { SpatialHash, CombatSpatialHash, RoundShell, BotShell, ShapeShell } from '../GameLogic';
import type { ClassReg } from './handover';

const rebindRecycle = (o: any): void => { o._recycleCb = o._recycleCell.bind(o); };

export const WORLD_CLASSES: ClassReg = {
  Vector,
  RoundShell: RoundShell as unknown as { prototype: object },
  BotShell: BotShell as unknown as { prototype: object },
  ShapeShell: ShapeShell as unknown as { prototype: object },
  HfShell: HfShell as unknown as { prototype: object },
  SpatialHash: { prototype: SpatialHash.prototype, revive: rebindRecycle },
  CombatSpatialHash: { prototype: CombatSpatialHash.prototype, revive: rebindRecycle },
  AdminPanel,
  BoxGrid,
  ChatRecord: { prototype: ChatRecord.prototype, revive: (o: any): void => { (o as ChatRecord).mcRevive(); } },
  ChatCommands,
  BotChat: BotChat as unknown as { prototype: object },
  BotMatch: BotMatch as unknown as { prototype: object },
  BotPals: BotPals as unknown as { prototype: object },
  BotTalk: BotTalk as unknown as { prototype: object },
  BotWatch: BotWatch as unknown as { prototype: object },
  DarkSource,
  DarkWorld,
  DarkLight,
  DarkGlow,
  DesignHistory,
  FeelFrame,
  FixedStepInterp,
  Sfc32,
  MapEventsVM: { prototype: MapEventsVM.prototype, revive: (o: any): void => { (o as MapEventsVM).mcRevive(); } },
  Stream: Stream as unknown as { prototype: object },
  GameMapEventsHost,
  TravelLedger,
  MagicMover: MagicMover as unknown as { prototype: object },
};

export const HOT_CLASSES: ReadonlySet<string> = new Set(['RoundShell', 'BotShell', 'ShapeShell', 'HfShell', 'Vector']);
