export const WISHES = [
  'peace',
  'team',
  'provoke',
  'leave',
  'keepup',
  'help',
  'attack',
  'come', 'wait', 'stop', 'move',
  'hello', 'bye', 'thanks', 'sorry', 'laugh', 'praise', 'howareyou', 'doing', 'why', 'areyoubot',
  'yes', 'no',
  'you', 'all', 'nobody',
  'name',
  'again',
  'question',
  'none',
] as const;
export type Wish = (typeof WISHES)[number];

export interface ReadWorld {
  names: readonly string[];
  waits: '' | 'who' | 'yn';
}

export interface Reading {
  wish: Wish;
  sure: 0 | 1 | 2;
  to: number[];
  about: number[];
  all: boolean;
  stranger: boolean;
  follow: boolean;
  please: boolean;
  rude: boolean;
  plain: string;
  rules?: readonly number[];
}
export const RULES_A_LIST = 10000;
