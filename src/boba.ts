import { addDays, dayIndex } from './dates';
import type { State } from './types';

// The boba rule: fewer than `min` workout days in a week means no boba the following week.
// A workout day is a day with at least one completed item (a lift plus cardio counts once).
export const BOBA_START = '2027-01-04'; // first week of the plan

export type BobaStatus = 'not-started' | 'upcoming' | 'in-progress' | 'earned' | 'missed';
export interface BobaWeek { monday: string; days: number; min: number; status: BobaStatus; banned: boolean; prevDays?: number }

export const bobaMin = (s: State) => s.bobaMin ?? 3;
export const mondayOf = (d: string) => addDays(d, -dayIndex(d));

export function workoutDays(s: State, monday: string): number {
  const end = addDays(monday, 6);
  return new Set(s.items.filter((i) => i.done && i.date >= monday && i.date <= end).map((i) => i.date)).size;
}

function statusOf(s: State, monday: string, today: string): { days: number; status: BobaStatus } {
  const days = workoutDays(s, monday);
  if (monday < BOBA_START) return { days, status: 'not-started' };
  const min = bobaMin(s);
  if (addDays(monday, 6) < today) return { days, status: days >= min ? 'earned' : 'missed' };
  if (monday <= today) return { days, status: days >= min ? 'earned' : 'in-progress' };
  return { days, status: 'upcoming' };
}

export function bobaWeek(s: State, monday: string, today: string): BobaWeek {
  const cur = statusOf(s, monday, today);
  const prev = statusOf(s, addDays(monday, -7), today);
  return { monday, min: bobaMin(s), ...cur, banned: prev.status === 'missed', prevDays: prev.days };
}

/** All finished weeks from the start of the rule up to today, newest first, plus a streak of earned weeks. */
export function bobaHistory(s: State, today: string) {
  const weeks: BobaWeek[] = [];
  for (let m = BOBA_START; m <= today; m = addDays(m, 7)) weeks.push(bobaWeek(s, m, today));
  let streak = 0;
  for (const w of [...weeks].reverse()) {
    if (w.status === 'in-progress') continue;
    if (w.status === 'earned') streak++; else break;
  }
  return { weeks: weeks.reverse(), streak, missed: weeks.filter((w) => w.status === 'missed').length };
}
