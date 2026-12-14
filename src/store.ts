import { useCallback, useEffect, useRef, useState } from 'react';
import { addDays, dayIndex } from './dates';
import { seedState, templateWeek, uid } from './seed';
import type { Item, Milestone, State, TestDef, TestResult, Video } from './types';

const KEY = 'fitness-planner-v1';

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (isState(s)) return s;
    }
  } catch { /* fall through to seed */ }
  return seedState();
}

export function isState(s: unknown): s is State {
  const x = s as State;
  return !!x && x.version === 1 && Array.isArray(x.items) && Array.isArray(x.funPicks) &&
    Array.isArray(x.tests) && Array.isArray(x.results) && Array.isArray(x.milestones) &&
    typeof x.startDate === 'string';
}

/** SoulCycle may sit on any weekday except Wednesday. */
export function canPlace(item: Pick<Item, 'kind'>, date: string): string | null {
  if (item.kind === 'soulcycle') {
    const i = dayIndex(date);
    if (i === 2) return 'SoulCycle never goes on Wednesday.';
    if (i > 4) return 'SoulCycle stays on a weekday.';
  }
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

    markBackedUp: (date: string) => up((s) => ({ ...s, lastBackup: date })),
  };
  return api;
}

export type Store = ReturnType<typeof useStore>;
