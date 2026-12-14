import { useState } from 'react';
import { addDays, dayIndex, daysBetween, longDate, todayStr } from './dates';
import { LineChart } from './LineChart';
import type { Store } from './store';
import type { State, WeighIn } from './types';
import { Sheet } from './ui';

const lb = (n: number) => `${+n.toFixed(1)} lb`;
export const sortedWeighIns = (s: State) => [...s.weighIns].sort((a, b) => a.date.localeCompare(b.date));

/** Pounds lost from the first weigh-in to the latest one on or before `date` (negative = gained). */
export function lossBy(s: State, date: string): number | null {
  const w = sortedWeighIns(s);
  const upTo = w.filter((x) => x.date <= date);
  if (w.length < 2 || upTo.length < 2) return null;
  return w[0].value - upTo[upTo.length - 1].value;
}

export function Change({ diff, suffix = '' }: { diff: number; suffix?: string }) {
  if (Math.abs(diff) < 0.05) return <span className="muted">no change{suffix}</span>;
  return diff < 0
    ? <span className="down">▼ {lb(-diff)}{suffix}</span>
    : <span className="upw">▲ {lb(diff)}{suffix}</span>;
}

const thisMonday = () => {
  const t = todayStr();
  const m = addDays(t, -dayIndex(t));
  return m < '2027-01-04' ? '2027-01-04' : m;
};

export function WeightView({ store, toast }: { store: Store; toast: (m: string) => void }) {
  const { state } = store;
  const [log, setLog] = useState<{ date: string; entry?: WeighIn } | null>(null);
  const [goalEdit, setGoalEdit] = useState(false);
  const w = sortedWeighIns(state);
  const first = w[0], last = w[w.length - 1], prev = w[w.length - 2];
  const goal = state.yearGoalLoss;

  const goalPts = first && last && w.length > 1 ? (() => {
    const end = addDays(first.date, Math.max(daysBetween(first.date, last.date), 28));
    return [first, { date: end, value: first.value - (goal * daysBetween(first.date, end)) / 365 }];
  })() : undefined;
  const pace = first && last ? first.value - (goal * daysBetween(first.date, last.date)) / 365 : null;

  return (
    <div className="page">
      <header className="page-head">
        <h1>Weight</h1>
        <button className="btn primary" onClick={() => setLog({ date: thisMonday() })}>＋ Log weigh-in</button>
      </header>
      <div className="goal-row">
        <p className="muted small">Weigh in every Monday morning, before eating. Goal: lose {goal} lb in 2027.</p>
        <button className="mini-link" onClick={() => setGoalEdit(true)}>Change goal</button>
      </div>

      {w.length === 0 && (
        <div className="empty-week"><p>No weigh-ins yet. Your first one becomes the starting point.</p></div>
      )}

      {last && (
        <div className="stats">
          <div className="stat"><span>Latest</span><strong>{lb(last.value)}</strong><small>{longDate(last.date)}</small></div>
          <div className="stat"><span>Since start</span><strong>{first !== last ? <Change diff={last.value - first.value} /> : '—'}</strong>
            <small>from {lb(first.value)} on {longDate(first.date)}</small></div>
          <div className="stat"><span>Last week</span><strong>{prev ? <Change diff={last.value - prev.value} /> : '—'}</strong>
            {prev && <small>vs {longDate(prev.date)}</small>}</div>
          <div className="stat"><span>Goal pace</span><strong>{pace != null && first !== last ? lb(pace) : '—'}</strong>
            {pace != null && first !== last && <small>{last.value <= pace + 0.05 ? 'On track or ahead' : `${lb(last.value - pace)} behind pace`}</small>}</div>
        </div>
      )}

      {w.length > 0 && (
        <div className="card">
          <LineChart points={w} label="Your weight" format={(v) => `${+v.toFixed(1)}`} goal={goalPts} height={190} />
        </div>
      )}

      {w.length > 0 && (
        <div className="card">
          <h2 className="section">Every weigh-in</h2>
          <table className="weigh-table">
            <thead><tr><th>Date</th><th>Weight</th><th>Week change</th></tr></thead>
            <tbody>
              {[...w].reverse().map((x, i, arr) => {
                const before = arr[i + 1];
                return (
                  <tr key={x.id} className="clickable" onClick={() => setLog({ date: x.date, entry: x })}>
                    <td>{longDate(x.date)}</td><td>{lb(x.value)}</td>
                    <td>{before ? <Change diff={x.value - before.value} /> : <span className="muted">start</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {log && <WeighInSheet store={store} toast={toast} date={log.date} onClose={() => setLog(null)} />}
      {goalEdit && <GoalSheet store={store} onClose={() => setGoalEdit(false)} />}
    </div>
  );
}

export function WeighInSheet({ store, toast, date: initial, onClose }: {
  store: Store; toast: (m: string) => void; date: string; onClose: () => void;
}) {
  const find = (d: string) => store.state.weighIns.find((x) => x.date === d);
  const [date, setDate] = useState(initial);
  const [val, setVal] = useState(() => (find(initial) ? String(find(initial)!.value) : ''));
  const existing = find(date);
  const save = () => {
    const n = Number(val.replace(',', '.'));
    if (!val.trim() || !Number.isFinite(n) || n <= 0) { toast('Enter your weight in lb.'); return; }
    store.logWeighIn(date, n);
    toast(`Saved ${lb(n)} for ${longDate(date)}`);
    onClose();
  };
  return (
    <Sheet title={existing ? 'Edit weigh-in' : 'Log weigh-in'} onClose={onClose}
      footer={<>
        {existing && <button className="btn danger" onClick={() => {
          if (confirm('Delete this weigh-in?')) { store.deleteWeighIn(existing.id); onClose(); }
        }}>Delete</button>}
        <span className="spacer" />
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={save}>Save</button>
      </>}>
      <label className="field"><span>Date</span>
        <input type="date" value={date} onChange={(e) => {
          if (!e.target.value) return;
          setDate(e.target.value);
          const f = find(e.target.value); setVal(f ? String(f.value) : '');
        }} />
      </label>
      {dayIndex(date) !== 0 && <p className="warn">Tip: weigh in on Mondays so each week compares fairly.</p>}
      <label className="field"><span>Weight</span>
        <div className="unit-input wide-input">
          <input autoFocus inputMode="decimal" placeholder="0.0" value={val}
            onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
          <em>lb</em>
        </div>
      </label>
    </Sheet>
  );
}

function GoalSheet({ store, onClose }: { store: Store; onClose: () => void }) {
  const [v, setV] = useState(String(store.state.yearGoalLoss));
  const n = Number(v);
  const ok = Number.isFinite(n) && n > 0 && n < 200;
  return (
    <Sheet title="2027 weight goal" onClose={onClose}
      footer={<><span className="spacer" /><button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ok} onClick={() => { store.setYearGoal(n); onClose(); }}>Save</button></>}>
      <label className="field"><span>Pounds to lose by Dec 31, 2027</span>
        <div className="unit-input wide-input"><input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /><em>lb</em></div>
      </label>
      <p className="muted small">Your monthly targets in Milestones are spread evenly across the year. {ok && <>That's about {+(n / 12).toFixed(1)} lb a month.</>}</p>
    </Sheet>
  );
}
