import { addDays } from './dates';
import type { Item, Kind, Milestone, State, TestDef, Video } from './types';

export const uid = () =>
  (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36));

export const START = '2027-01-04';
const LIFT_LINK = 'https://www.boostcamp.app/coaches/justina-ercole/functional-strength-101';
const LIFT_NOTE =
  'Functional Strength 101 (Justina Ercole, Boostcamp): do the next day in order. About 45 min plus warm-up. Leave about 2 good reps in the tank; when every set hits the top of the rep range, go up next time.';
const CARDIO_NOTE = 'Easy: incline walk, bike or 1-mile easy run.';
const HIIT_NOTE =
  '40 sec on, 20 sec off for 10 rounds: rower, wall balls, kettlebell swings, mountain climbers. Or pick a free video.';

const mk = (date: string, order: number, kind: Kind, title: string, extra: Partial<Item> = {}): Item => ({
  id: uid(), date, order, kind, title, done: false, ...extra,
});

interface WeekPlan { fun?: string; lifts?: [string, string]; travel?: boolean }

/** One week from the standard template. */
export function templateWeek(monday: string, plan: WeekPlan = {}): Item[] {
  const d = (i: number) => addDays(monday, i);
  const [l1, l2] = plan.lifts ?? ['', ''];
  const liftTitle = (l: string) => (l ? `Lift · ${l}` : 'Lift');
  const out: Item[] = [];
  if (plan.travel) {
    out.push(mk(d(0), 0, 'lift', '20-minute bodyweight circuit', { notes: 'Travel week: no gym needed.' }));
  } else {
    out.push(mk(d(0), 0, 'lift', liftTitle(l1), { notes: LIFT_NOTE, link: LIFT_LINK }));
    out.push(mk(d(0), 1, 'cardio', 'Easy cardio, 10–15 min', { notes: CARDIO_NOTE }));
  }
  out.push(mk(d(1), 0, 'fun', plan.fun ?? ''));
  out.push(mk(d(2), 0, 'badminton', 'Badminton', { fixed: true }));
  out.push(mk(d(3), 0, 'soulcycle', 'SoulCycle', { notes: 'Can move to Mon, Tue, Thu or Fri. Never Wednesday.' }));
  out.push(mk(d(4), 0, 'fun', '', { optional: true }));
  if (plan.travel) {
    out.push(mk(d(5), 0, 'lift', '20-minute bodyweight circuit', { notes: 'Travel week: no gym needed.' }));
  } else {
    out.push(mk(d(5), 0, 'lift', liftTitle(l2), { notes: LIFT_NOTE, link: LIFT_LINK }));
    out.push(mk(d(5), 1, 'hiit', 'HIIT finisher, 10 min', { notes: HIIT_NOTE }));
  }
  return out;
}

// Jan–Mar 2027, from "Fitness plan: January to March 2027".
const FUN_BY_WEEK: (string | undefined)[] = [
  'Dance cardio class', undefined, 'First Pilates class', 'Boxing class',
  'Bouldering', 'BODYROK', "Barry's", 'Walks and hikes in Hong Kong and Vietnam',
  'Swim', 'F45', 'Barre or hot yoga', 'Rowing class', 'Long bike ride',
];
const TRAVEL_WEEK = 7; // week of Feb 22
export const PLANNED_WEEKS = FUN_BY_WEEK.length; // Jan 4 – Apr 4

function seedItems(): Item[] {
  const items: Item[] = [];
  let session = 0; // 24 sessions: 8 weeks × 3 days
  const label = () => {
    const w = Math.floor(session / 3) + 1, d = (session % 3) + 1;
    session++;
    return `W${w} D${d}`;
  };
  FUN_BY_WEEK.forEach((fun, w) => {
    const monday = addDays(START, w * 7);
    const travel = w === TRAVEL_WEEK;
    const lifts: [string, string] | undefined = travel ? undefined : [label(), label()];
    items.push(...templateWeek(monday, { fun, lifts, travel }));
  });
  const race = (date: string, title: string, notes: string) =>
    items.push(mk(date, 5, 'race', title, { optional: true, notes }));
  race('2027-01-16', 'Frozen Pigeon 5K (optional)', 'On race day, skip that lift.');
  race('2027-03-06', 'Frozen Bonsai 5K (if home)', 'On race day, skip that lift.');
  race('2027-04-11', 'Prospect Park 5K', 'Skip the Saturday Apr 10 lift to keep one weekend day free.');
  const test = (date: string, notes: string) =>
    items.push(mk(date, 6, 'test', 'Monthly fitness test', { notes }));
  const TEST_NOTE = 'Warm up 10 min. Same order, equipment and time of day as last time. Log results in Tests.';
  test('2027-02-05', TEST_NOTE);
  test('2027-03-12', TEST_NOTE + ' (A week later than usual, to recover from your trip.)');
  test('2027-04-02', TEST_NOTE + ' Final retest of the first block.');
  return items;
}

export const DEFAULT_FUN_PICKS = [
  'Dance cardio class', 'Pilates: Move With Nicole (YouTube)', 'Reformer Pilates class', 'BODYROK',
  'Chelsea Piers class', "Barry's", 'F45', 'HIIT: growingannanas (YouTube)', 'Boxing or kickboxing',
  'Trampoline class', 'Bouldering Project Brooklyn', 'Barre', 'Hot yoga', 'Yoga video', 'Lap swimming',
  'Rowing class', 'Turf circuit class', 'Prospect Park run club', 'Easy run (up to 3 miles)',
  'Long walk', 'Bike ride', 'Hike', 'Pickleball', 'Tennis',
];

const yt = (q: string) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
// Free YouTube channels. Links open a YouTube search for that creator's 10-minute HIIT,
// so you pick a current video. Replace any with a favorite video link.
export const DEFAULT_VIDEOS: Omit<Video, 'id'>[] = [
  { title: 'growingannanas: 10 min HIIT', url: yt('growingannanas 10 minute HIIT'), note: 'Sweaty, no-fuss' },
  { title: 'Heather Robertson: 10 min HIIT', url: yt('Heather Robertson 10 minute HIIT'), note: 'Timer on screen, no talking' },
  { title: 'MadFit: 10 min HIIT', url: yt('MadFit 10 minute HIIT'), note: 'Apartment-friendly options' },
  { title: 'Caroline Girvan: 10 min HIIT', url: yt('Caroline Girvan 10 minute HIIT'), note: 'Intense, some with dumbbells' },
  { title: 'Juice & Toya: 10 min HIIT', url: yt('Juice and Toya 10 minute HIIT'), note: 'Fun, low-impact versions' },
  { title: 'The Body Coach: 10 min HIIT', url: yt('The Body Coach 10 minute HIIT'), note: 'Beginner-friendly' },
];

const T = (name: string, unit: string, format: TestDef['format'], better: TestDef['better'],
  category: TestDef['category'], howTo: string): TestDef => ({ id: uid(), name, unit, format, better, category, howTo });

export const DEFAULT_TESTS: TestDef[] = [
  T('Goblet squat', 'lb', 'number', 'higher', 'Strength', 'Heaviest weight for 8 good reps.'),
  T('Dumbbell bench press', 'lb', 'number', 'higher', 'Strength', 'Weight per dumbbell for 8 good reps.'),
  T('Romanian deadlift', 'lb', 'number', 'higher', 'Strength', 'Total weight for 8 good reps, flat back.'),
  T('One-arm dumbbell row', 'lb', 'number', 'higher', 'Strength', 'Weight for 8 good reps each side.'),
  T('Push-ups', 'reps', 'number', 'higher', 'Strength', 'Max with good form.'),
  T('Plank', 'time', 'time', 'higher', 'Strength', 'Max hold with good form.'),
  T('1 mile run', 'time', 'time', 'lower', 'Cardio', 'Steady hard effort, same route or treadmill.'),
  T('500 m row', 'time', 'time', 'lower', 'Cardio', 'All-out, damper around 5.'),
  T('Wall balls in 2 min', 'reps', 'number', 'higher', 'Cardio', 'Same ball weight each time. Good HYROX practice.'),
  T('Resting heart rate', 'bpm', 'number', 'lower', 'Cardio', 'Morning, before getting up, or from your watch.'),
  T('Waist', 'in', 'number', 'lower', 'Body', 'At the belly button, relaxed.'),
  T('Weight (optional)', 'lb', 'number', 'lower', 'Body', 'Morning, before eating.'),
];

const MS = (title: string, date?: string, dateNote?: string, notes?: string): Milestone =>
  ({ id: uid(), title, date, dateNote, notes, done: false });

export const DEFAULT_MILESTONES: Milestone[] = [
  MS('Frozen Pigeon 5K (optional)', '2027-01-16'),
  MS('Four weeks of training done', '2027-01-31'),
  MS('Monthly retest', '2027-02-05'),
  MS('Frozen Bonsai 5K', '2027-03-06', "If you're home"),
  MS('Final retest', '2027-04-02'),
  MS('Prospect Park 5K', '2027-04-11'),
  MS('Watch HYROX New York', '2027-05-27', 'May 27 to Jun 7 (provisional)'),
  MS('DEKA, then HYROX mixed doubles', undefined, 'Later in 2027 or 2028',
    'Find a gym where you can practice with a sled first.'),
];

export function seedState(): State {
  return {
    version: 1,
    startDate: START,
    weeks: 52,
    items: seedItems(),
    funPicks: [...DEFAULT_FUN_PICKS],
    videos: DEFAULT_VIDEOS.map((v) => ({ ...v, id: uid() })),
    tests: DEFAULT_TESTS.map((t) => ({ ...t, id: uid() })),
    results: [],
    milestones: DEFAULT_MILESTONES.map((m) => ({ ...m, id: uid() })),
  };
}
