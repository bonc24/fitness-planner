import { useCallback, useEffect, useRef, useState } from 'react';
import { addDays, dayIndex } from './dates';
import { FS101_WEEK1 } from './program';
import { defaultMilestones, half05, seedState, START, templateWeek, testItems, uid, weightTitle, WEEKS } from './seed';
import type { Item, Milestone, State, TestDef, TestResult, Video } from './types';

const KEY = 'fitness-planner-v1';

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (isState(s)) return migrate(s);
    }
  } catch { /* fall through to seed */ }
  return seedState();
}

const OLD_RACE_MILESTONES = new Set([
  'Frozen Pigeon 5K (optional)', 'Four weeks of training done', 'Monthly retest', 'Frozen Bonsai 5K',
  'Final retest', 'Prospect Park 5K', 'Watch HYROX New York', 'DEKA, then HYROX mixed doubles',
]);

/** Bring saved data or a backup from an older version up to date, keeping everything entered. */
export function migrate(input: State): State {
  const s = { ...input } as Omit<State, 'version'> & { version: number };
  if (s.version === 1) {
    // Calendar now starts the week of Jan 1.
    s.startDate = START;
    s.weeks = Math.max(WEEKS, (s.weeks ?? 52) + 1);
    // Monthly tests: Jan 1 plus every month; keep any test items already there (and their checkmarks).
    const tests = testItems().filter((t) => !s.items.some((i) => i.kind === 'test' && i.date === t.date));
    s.items = [...s.items.map((i) => i.kind === 'test' && i.title === 'Monthly fitness test'
      ? { ...i, title: testItems().find((t) => t.date === i.date)?.title ?? i.title } : i), ...tests];
    // Milestones: monthly weight targets + monthly tests replace the race list; keep anything you added.
    s.yearGoalLoss = 20;
    s.milestones = [...defaultMilestones(20), ...s.milestones.filter((m) => !OLD_RACE_MILESTONES.has(m.title))];
    // Weight moves from the test list to weekly weigh-ins.
    const wt = s.tests.find((t) => t.name === 'Weight (optional)');
    s.weighIns = wt ? s.results.filter((r) => r.testId === wt.id).map((r) => ({ id: uid(), date: r.date, value: r.value })) : [];
    if (wt) { s.tests = s.tests.filter((t) => t !== wt); s.results = s.results.filter((r) => r.testId !== wt.id); }
    s.version = 2;
  }
  if (s.version === 2) {
    // Add Functional Strength 101 Week 1 exercises to those lift days, unless you've already added some.
    s.items = s.items.map((i) => {
      const label = i.kind === 'lift' ? i.title.match(/W\d+ D\d+/)?.[0] : undefined;
      return label && FS101_WEEK1[label] && !i.exercises?.length ? { ...i, exercises: FS101_WEEK1[label]() } : i;
    });
    s.version = 3;
  }
  if (s.version === 3) {
    // Badminton and SoulCycle can go on any day now.
    s.items = s.items.map((i) => {
      if (i.kind === 'badminton' && i.fixed) { const { fixed: _f, ...rest } = i; return rest; }
      if (i.kind === 'soulcycle' && i.notes?.includes('Never Wednesday')) { const { notes: _n, ...rest } = i; return rest; }
      return i;
    });
    if (!s.funPicks.includes('Physical therapy')) s.funPicks = [...s.funPicks, 'Physical therapy'];
    s.version = 4;
  }
  return s as State;
}

export function isState(s: unknown): s is State {
  const x = s as Omit<State, 'version'> & { version: number };
  return !!x && [1, 2, 3, 4].includes(x.version) && Array.isArray(x.items) && Array.isArray(x.funPicks) &&
    Array.isArray(x.tests) && Array.isArray(x.results) && Array.isArray(x.milestones) &&
    typeof x.startDate === 'string';
}

/** Day rules for moving items. None right now: every workout can go on any day.
 *  Return a message to block a move. */
export function canPlace(_item: Pick<Item, 'kind'>, _date: string): string | null {
  return null;
}

export function useStore() {
  const [state, setState] = useState<State>(load);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; navigator.storage?.persist?.().catch(() => {}); }
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full */ }
  }, [state]);

  const up = useCallback((fn: (s: State) => State) => setState(fn), []);

  const setItems = (fn: (items: Item[]) => Item[]) => up((s) => ({ ...s, items: fn(s.items) }));

  const api = {
    state,
    replace: (s: State) => setState(s),
    reset: () => setState(seedState()),

    // Items
    addItem: (it: Omit<Item, 'id' | 'order'>) => setItems((items) => {
      const order = Math.max(-1, ...items.filter((i) => i.date === it.date).map((i) => i.order)) + 1;
      return [...items, { ...it, id: uid(), order }];
    }),
    updateItem: (id: string, patch: Partial<Item>) =>
      setItems((items) => items.map((i) => (i.id === id ? { ...i, ...patch } : i))),
    deleteItem: (id: string) => setItems((items) => items.filter((i) => i.id !== id)),
    toggleDone: (id: string) =>
      setItems((items) => items.map((i) => (i.id === id ? { ...i, done: !i.done } : i))),
    /** Move to a date; insert before `beforeId` or append. */
    moveItem: (id: string, date: string, beforeId?: string) => setItems((items) => {
      const moving = items.find((i) => i.id === id);
      if (!moving) return items;
      const rest = items.filter((i) => i.id !== id);
      const day = rest.filter((i) => i.date === date).sort((a, b) => a.order - b.order);
      const at = beforeId ? day.findIndex((i) => i.id === beforeId) : -1;
      day.splice(at < 0 ? day.length : at, 0, { ...moving, date });
      const orders = new Map(day.map((i, n) => [i.id, n]));
      return [...rest.filter((i) => i.date !== date), ...day].map((i) =>
        orders.has(i.id) ? { ...i, date: i.id === id ? date : i.date, order: orders.get(i.id)! } : i);
    }),
    /** Make `moves[].from` rest days, moving their workouts to `moves[].to`.
     *  Fixed items and items that can't go on the target day stay where they are. */
    makeRestDays: (moves: { from: string; to?: string }[]) => {
      const stayed = new Set<string>();
      let items = state.items;
      const rest = new Set(state.restDays ?? []);
      for (const { from, to } of moves) {
        rest.add(from);
        if (!to) { items.filter((i) => i.date === from).forEach((i) => stayed.add(i.title || 'Fun pick')); continue; }
        const moving = items.filter((i) => i.date === from).sort((a, b) => a.order - b.order);
        let next = Math.max(-1, ...items.filter((i) => i.date === to).map((i) => i.order)) + 1;
        const plan = new Map<string, number>();
        for (const it of moving) {
          if (it.fixed || canPlace(it, to)) { stayed.add(it.title || 'Fun pick'); continue; }
          plan.set(it.id, next++);
        }
        items = items.map((i) => (plan.has(i.id) ? { ...i, date: to, order: plan.get(i.id)! } : i));
        if (plan.size) rest.delete(to); // it has workouts now
      }
      setState((s) => ({ ...s, items, restDays: [...rest].sort() }));
      return [...stayed];
    },
    undoRestDay: (date: string) => up((s) => ({ ...s, restDays: (s.restDays ?? []).filter((d) => d !== date) })),
    fillWeek: (monday: string) => setItems((items) => [...items, ...templateWeek(monday)]),
    clearWeek: (monday: string) => {
      const end = addDays(monday, 6);
      setItems((items) => items.filter((i) => i.date < monday || i.date > end));
    },
    setWeeks: (weeks: number) => up((s) => ({ ...s, weeks })),

    // Fun picks & videos
    addFunPick: (name: string) => up((s) =>
      s.funPicks.some((p) => p.toLowerCase() === name.toLowerCase()) ? s : { ...s, funPicks: [...s.funPicks, name] }),
    removeFunPick: (name: string) => up((s) => ({ ...s, funPicks: s.funPicks.filter((p) => p !== name) })),
    addVideo: (v: Omit<Video, 'id'>) => up((s) => ({ ...s, videos: [...s.videos, { ...v, id: uid() }] })),
    removeVideo: (id: string) => up((s) => ({ ...s, videos: s.videos.filter((v) => v.id !== id) })),

    // Tests
    saveTest: (t: TestDef) => up((s) => ({
      ...s, tests: s.tests.some((x) => x.id === t.id) ? s.tests.map((x) => (x.id === t.id ? t : x)) : [...s.tests, t],
    })),
    deleteTest: (id: string) => up((s) => ({
      ...s, tests: s.tests.filter((t) => t.id !== id), results: s.results.filter((r) => r.testId !== id),
    })),
    /** Upsert results for one date: one value per test per date. */
    logResults: (date: string, values: Record<string, number>) => up((s) => {
      const keep = s.results.filter((r) => !(r.date === date && r.testId in values));
      const add: TestResult[] = Object.entries(values).map(([testId, value]) => ({ id: uid(), testId, date, value }));
      return { ...s, results: [...keep, ...add] };
    }),
    deleteResult: (id: string) => up((s) => ({ ...s, results: s.results.filter((r) => r.id !== id) })),

    // Milestones
    saveMilestone: (m: Milestone) => up((s) => ({
      ...s, milestones: s.milestones.some((x) => x.id === m.id)
        ? s.milestones.map((x) => (x.id === m.id ? m : x)) : [...s.milestones, m],
    })),
    deleteMilestone: (id: string) => up((s) => ({ ...s, milestones: s.milestones.filter((m) => m.id !== id) })),
    toggleMilestone: (id: string) => up((s) => ({
      ...s, milestones: s.milestones.map((m) => (m.id === id ? { ...m, done: !m.done } : m)),
    })),

    // Weekly weigh-ins (one per date)
    logWeighIn: (date: string, value: number) => up((s) => ({
      ...s, weighIns: [...s.weighIns.filter((w) => w.date !== date), { id: uid(), date, value }],
    })),
    deleteWeighIn: (id: string) => up((s) => ({ ...s, weighIns: s.weighIns.filter((w) => w.id !== id) })),
    /** Change the 2027 goal and re-spread the monthly weight targets evenly. */
    setYearGoal: (goal: number) => up((s) => ({
      ...s, yearGoalLoss: goal,
      milestones: s.milestones.map((m) => {
        if (m.type !== 'weight' || !m.date) return m;
        const month = Number(m.date.slice(5, 7));
        const next = { ...m, targetLoss: half05((goal * month) / 12) };
        return { ...next, title: weightTitle(next) };
      }),
    })),

    setBoba: (p: { min?: number; off?: boolean }) => up((s) => ({
      ...s, ...(p.min != null ? { bobaMin: p.min } : {}), ...(p.off != null ? { bobaOff: p.off } : {}),
    })),

    markBackedUp: (date: string) => up((s) => ({ ...s, lastBackup: date })),
  };
  return api;
}

export type Store = ReturnType<typeof useStore>;
