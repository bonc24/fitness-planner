import { uid } from './id';
import type { Exercise } from './types';

// Functional Strength 101 by Justina Ercole (free on Boostcamp).
// Only Week 1 is shown on the public program page; weeks 2–8 are in the Boostcamp app.
export const FS101_VIDEO = 'https://www.youtube.com/watch?v=H76h_OWtSzU';
export const FS101_LINK = 'https://www.boostcamp.app/coaches/justina-ercole/functional-strength-101';

type Row = [name: string, sets: number, reps: string, intensity?: string, superset?: string];
const day = (warm: Row[], main: Row[]): Exercise[] => [
  ...warm.map(([name, sets, reps]) => ({ id: uid(), name, sets, reps, warmup: true })),
  ...main.map(([name, sets, reps, intensity, superset]) => ({ id: uid(), name, sets, reps, intensity, superset })),
];

export const FS101_WEEK1: Record<string, () => Exercise[]> = {
  'W1 D1': () => day(
    [["World's Greatest Stretch", 1, '5 reps'], ['Floor Slides', 1, '5 reps'], ['Glute Bridge', 1, '10 reps'],
      ['Dead Bug', 1, '10 reps'], ['Good Morning', 1, '10 reps']],
    [['Kettlebell Deadlift', 3, '8 reps', '@6–8'], ['Seated Row', 3, '8 reps', '@6–8'],
      ['Goblet Box Squat', 3, '8 reps', '@6–8'], ['Seated Overhead Press', 3, '8 reps', '@6–8'],
      ['Incline Shoulder Taps', 3, '20 sec', undefined, 'A'], ['Skaters', 3, '20 sec', undefined, 'A']],
  ),
  'W1 D2': () => day(
    [['Hip Cars', 1, '5 reps'], ['Lateral Hip Shift', 1, '5 reps'], ['Bear Plank Hold', 1, '20 sec'],
      ['Kickstand Good Morning', 1, '5 reps'], ['Lateral Hops', 1, '20 reps']],
    [['Goblet Split Squat', 3, '8 reps', '@6–8', 'A'], ['Bridge March', 3, '14 reps', '@4–6', 'A'],
      ['Kickstand Deadlift', 3, '8 reps', '@6–8', 'B'], ['Side Plank Leg Lift', 3, '6 reps', '@6–8', 'B'],
      ['Power Squat', 3, '6 reps']],
  ),
  'W1 D3': () => day(
    [['Floor Rainbows', 1, '3 reps'], ['Scap Cars', 1, '30 sec'], ['Loaded Beast', 1, '5 reps'],
      ['Y-T-W', 1, '5 reps'], ['Body Saw', 1, '10 reps']],
    [['Floor Press', 3, '8 reps', '@6–8', 'A'], ['SA Bent Over Row', 3, '8 reps', '@6–8', 'A'],
      ['1/2 Kneeling SA OH Press', 3, '8 reps', '@6–8', 'B'], ['Lat Pullover', 3, '8 reps', '@6–8', 'B'],
      ['Bicycle Twist', 3, '20 sec']],
  ),
};

/** Turn pasted text into exercises. One exercise per line, e.g.
 *  "Goblet Box Squat 3x8 @6-8", "Skaters, 3, 20 sec", "Dead Bug 1 x 10 reps".
 *  A line saying "Warm-up" starts the warm-up; "Superset" groups the next two lines;
 *  "Main" / "Workout" ends the warm-up. */
export function parseExercises(text: string): Exercise[] {
  const out: Exercise[] = [];
  let warm = false, supersetLeft = 0, label = 64;
  for (let raw of text.split(/\r?\n/)) {
    raw = raw.trim();
    if (!raw) continue;
    if (/^warm[\s-]?up\b/i.test(raw)) { warm = true; continue; }
    if (/^(main|workout|strength|working sets)\b/i.test(raw)) { warm = false; continue; }
    if (/^superset\b/i.test(raw)) { supersetLeft = 2; label++; continue; }
    if (/^(#|exercise)\b/i.test(raw)) continue; // table header
    let line = raw.replace(/^\d+\s*[A-Za-z]?[.)\s]\s*/, '').replace(/\t+/g, ', ');
    const intensity = line.match(/(?:@|rpe\s*)\s*(\d+(?:\s*[–-]\s*\d+)?)/i);
    if (intensity) line = line.replace(intensity[0], '');
    let sets: number | undefined, reps: string | undefined;
    const sx = line.match(/(\d+)\s*[x×]\s*(\d+)\s*(reps?|sec|s|min)?/i);
    if (sx) {
      sets = Number(sx[1]); reps = `${sx[2]} ${unit(sx[3])}`; line = line.replace(sx[0], '');
    } else {
      const cols = line.split(/\s*[,;|]\s*/);
      if (cols.length >= 3 && /^\d+$/.test(cols[1])) {
        sets = Number(cols[1]);
        const r = cols[2].match(/(\d+)\s*(reps?|sec|s|min)?/i);
        if (r) reps = `${r[1]} ${unit(r[2])}`;
        line = cols[0];
      }
    }
    const name = line.replace(/[,;|–-]+\s*$/, '').replace(/\s{2,}/g, ' ').trim();
    if (!name) continue;
    out.push({
      id: uid(), name, sets, reps, warmup: warm || undefined,
      intensity: intensity ? `@${intensity[1].replace(/\s|-/g, (c) => (c === '-' ? '–' : ''))}` : undefined,
      superset: supersetLeft > 0 ? String.fromCharCode(label) : undefined,
    });
    if (supersetLeft > 0) supersetLeft--;
  }
  return out;
}
const unit = (u?: string) => (!u || /^rep/i.test(u) ? 'reps' : /^s/i.test(u) ? 'sec' : 'min');
