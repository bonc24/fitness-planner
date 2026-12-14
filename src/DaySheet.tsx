import { useState } from 'react';
import { addDays, DAY_LONG, DAY_SHORT, dayIndex, longDate } from './dates';
import { canPlace, type Store } from './store';
import { Sheet } from './ui';

/** The ⋯ menu on a day: make it a rest day (moving its workouts) or undo that. */
export function DaySheet({ store, toast, date, onClose }: {
  store: Store; toast: (m: string) => void; date: string; onClose: () => void;
}) {
  const { state } = store;
  const monday = addDays(date, -dayIndex(date));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const has = (d: string) => state.items.some((i) => i.date === d);
  const items = state.items.filter((i) => i.date === date);
  const isRest = (state.restDays ?? []).includes(date);
  const lastDay = addDays(state.startDate, state.weeks * 7 - 1);
  const weeksLeft = Math.floor((lastDay > date ? (new Date(lastDay).getTime() - new Date(date).getTime()) / 864e5 : 0) / 7);

  // Suggest a day every movable item can go to: Sunday first, then the first empty day, then any day.
  const restSet = new Set(state.restDays ?? []);
  const fits = (d: string) => d !== date && !restSet.has(d) && items.every((i) => i.fixed || !canPlace(i, d));
  const order = [week[6], ...week.slice(0, 6)];
  const suggestion = order.find((d) => fits(d) && !has(d)) ?? order.find(fits);
  const movable = items.some((i) => !i.fixed);
  const [to, setTo] = useState<string | undefined>(movable ? suggestion : undefined);
  const [everyWeek, setEveryWeek] = useState(false);

  const apply = () => {
    const offset = to ? dayIndex(to) - dayIndex(date) : 0;
    const moves = [{ from: date, to }];
    if (everyWeek) for (let k = 1; k <= weeksLeft; k++) {
      const from = addDays(date, 7 * k);
      moves.push({ from, to: to ? addDays(from, offset) : undefined });
    }
    const stayed = store.makeRestDays(moves);
    const what = everyWeek ? `${DAY_LONG[dayIndex(date)]}s are` : `${longDate(date)} is`;
    toast(stayed.length
      ? `${what} now a rest day 🌙 ${[...new Set(stayed)].join(', ')} is still on it; delete or move it if you're skipping it.`
      : `${what} now a rest day 🌙`);
    onClose();
  };

  return (
    <Sheet title={longDate(date)} onClose={onClose}
      footer={isRest ? <>
        <span className="spacer" />
        <button className="btn" onClick={() => { store.undoRestDay(date); toast('Rest day removed'); onClose(); }}>Undo rest day</button>
      </> : <>
        <span className="spacer" />
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={apply}>🌙 Make rest day</button>
      </>}>
      {isRest ? (
        <p className="small">This is a rest day. Undoing it doesn't move workouts back; drag them in or tap ＋ to add.</p>
      ) : (
        <>
          <h3 className="section">Make this a rest day</h3>
          {items.length > 0 ? (
            <div className="field">
              <span>Move its {items.length} {items.length === 1 ? 'item' : 'items'} to</span>
              <div className="day-chips">
                {week.map((d, i) => (
                  <button key={d} className={'chip' + (to === d ? ' on' : '')} disabled={d === date}
                    onClick={() => setTo(d)}>{DAY_SHORT[i]}</button>
                ))}
              </div>
              <button className={'chip' + (to === undefined ? ' on' : '')} style={{ alignSelf: 'flex-start' }}
                onClick={() => setTo(undefined)}>Don't move them</button>
              <p className="muted small">Fixed items (🔒) and SoulCycle on a non-weekday stay where they are.</p>
            </div>
          ) : <p className="muted small">Nothing is planned on this day.</p>}
          {weeksLeft > 0 && (
            <label className="inline-check">
              <input type="checkbox" checked={everyWeek} onChange={(e) => setEveryWeek(e.target.checked)} />
              Every {DAY_LONG[dayIndex(date)]} from now on ({weeksLeft} more weeks)
            </label>
          )}
        </>
      )}
    </Sheet>
  );
}
