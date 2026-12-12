import type { PackData, PackFile, PackPiece } from './packBuild';
export type { PackData, PackFile, PackPiece };

export interface RealmSource {
  fileOf(key: string): PackFile | null;
  arChildren(key: string): readonly string[];
  arParent(key: string): string | null;
  arTier(key: string): number;
  arAll(): readonly string[];
}

export interface StrongerResult {
  data: PackData;
  what: string;
  count: { from: number; to: number } | null;
}

export interface RoundGun {
  id: string;
  kind: 'bullet' | 'drone' | 'swarm' | 'minion' | 'trap' | 'other';
  block: boolean;
  carried: string | null;
  shapeSides: number | null;
}
