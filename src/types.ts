export type Kind =
  | 'lift' | 'cardio' | 'hiit' | 'badminton' | 'soulcycle' | 'pt'
  | 'fun' | 'test' | 'race' | 'other';

export interface Exercise {
  id: string;
  name: string;
  sets?: number;
  reps?: string; // '8 reps', '20 sec'
  intensity?: string; // '@6–8' (RPE)
  warmup?: boolean;
  superset?: string; // exercises sharing a label are done back to back
  weight?: string; // what you used, e.g. '25 lb'
  done?: boolean;
}

export interface Item {
  id: string;
  date: string; // YYYY-MM-DD
  order: number;
  kind: Kind;
  title: string; // empty title on a 'fun' item = not picked yet
  notes?: string;
  link?: string;
  startTime?: string; // 'HH:MM', 24h
  endTime?: string;
  calories?: number;
  exercises?: Exercise[];
  done: boolean;
  optional?: boolean;
  fixed?: boolean; // locked to its day (can't be dragged)
}

export interface TestDef {
  id: string;
  name: string;
  unit: string; // 'lb', 'reps', 'in', 'bpm', ...
  format: 'number' | 'time'; // time stored as seconds, shown m:ss
  better: 'higher' | 'lower';
  category: 'Strength' | 'Cardio' | 'Body';
  howTo?: string;
}

export interface TestResult {
  id: string;
  testId: string;
  date: string;
  value: number;
}

export interface Milestone {
  id: string;
  type?: 'weight' | 'test' | 'custom';
  targetLoss?: number; // lb lost since first weigh-in, for type 'weight'
  title: string;
  date?: string;
  dateNote?: string;
  notes?: string;
  done: boolean;
}

export interface WeighIn {
  id: string;
  date: string;
  value: number; // lb
}

export interface Video {
  id: string;
  title: string;
  url: string;
  note?: string;
}

export interface State {
  version: 4;
  startDate: string;
  weeks: number;
  items: Item[];
  funPicks: string[];
  videos: Video[];
  tests: TestDef[];
  results: TestResult[];
  milestones: Milestone[];
  weighIns: WeighIn[];
  restDays?: string[]; // dates you've made a rest day (Sundays are rest by default)
  yearGoalLoss: number; // lb to lose over 2027
  bobaMin?: number; // workout days needed per week to keep boba next week (default 3)
  bobaOff?: boolean; // turn the boba rule off
  lastBackup?: string;
}

export const KIND_LABEL: Record<Kind, string> = {
  lift: 'Lift', cardio: 'Cardio', hiit: 'HIIT', badminton: 'Badminton',
  soulcycle: 'SoulCycle', pt: 'Physical therapy', fun: 'Fun pick', test: 'Fitness test', race: 'Race', other: 'Other',
};
