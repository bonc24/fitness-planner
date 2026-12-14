import { useMemo, useState } from 'react';
import { fmtTime, longDate, parseTime, todayStr } from './dates';
import { LineChart } from './LineChart';
import { uid } from './seed';
import type { Store } from './store';
import type { TestDef } from './types';
import { Sheet } from './ui';

const CATS: TestDef['category'][] = ['Strength', 'Cardio', 'Body'];
export const fmtVal = (t: TestDef, v: number) =>
  t.format === 'time' ? fmtTime(v) : `${+v.toFixed(1)}${t.unit ? ' ' + t.unit : ''}`;

export function TestsView({ store, toast }: { store: Store; toast: (m: string) => void }) {
  const { state } = store;
  const [logDate, setLogDate] = useState<string | null>(null);
  const [editTest, setEditTest] = useState<TestDef | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const byTest = useMemo(() => {
    const m = new Map<string, { id: string; date: string; value: number }[]>();
    for (const r of state.results) (m.get(r.testId) ?? m.set(r.testId, []).get(r.testId)!).push(r);
    m.forEach((l) => l.sort((a, b) => a.date.localeCompare(b.date)));
    return m;
  }, [state.results]);
  const dates = [...new Set(state.results.map((r) => r.date))].sort().reverse();

  return (
    <div className="page">
      <header className="page-head">
        <h1>Fitness tests</h1>
        <button className="btn primary" onClick={() => setLogDate(todayStr())}>＋ Log a test</button>
      </header>
      <p className="muted small">Test monthly, starting Fri Jan 1. Warm up 10 minutes, then use the same order, equipment and time of day. Test days are on your calendar and in Goals.</p>

      {CATS.map((cat) => (
        <section key={cat} className="card-group">
          <h2 className="section">{cat}</h2>
          {state.tests.filter((t) => t.category === cat).map((t) => {
            const rs = byTest.get(t.id) ?? [];
            const first = rs[0], last = rs[rs.length - 1];
            const diff = rs.length > 1 ? last.value - first.value : 0;
            const good = t.better === 'higher' ? diff > 0 : diff < 0;
            return (
              <div key={t.id} className="card test-card">
                <div className="test-head">
                  <button className="item-tap" onClick={() => setOpen(open === t.id ? null : t.id)}>
                    <span className="item-title">{t.name}</span>
                    <span className="item-sub">{t.howTo} {t.better === 'lower' ? 'Lower is better.' : ''}</span>
                  </button>
                  <div className="test-latest">
                    {last ? <strong>{fmtVal(t, last.value)}</strong> : <span className="muted">—</span>}
                    {rs.length > 1 && diff !== 0 && (
                      <span className={good ? 'delta good' : 'delta'}>
                        {good ? '▲' : '▼'} {t.format === 'time' ? fmtTime(Math.abs(diff)) : +Math.abs(diff).toFixed(1)} since start
                      </span>
                    )}
                  </div>
                </div>
                {rs.length > 0 && <LineChart points={rs} label={t.name} time={t.format === 'time'} format={(v) => fmtVal(t, v)} />}
                {open === t.id && (
                  <div className="history">
                    <table>
                      <thead><tr><th>Date</th><th>Result</th><th /></tr></thead>
                      <tbody>
                        {[...rs].reverse().map((r) => (
                          <tr key={r.id}>
                            <td>{longDate(r.date)}</td><td>{fmtVal(t, r.value)}</td>
                            <td><button className="icon-btn small" aria-label="Delete result"
                              onClick={() => confirm('Delete this result?') && store.deleteResult(r.id)}>✕</button></td>
                          </tr>
                        ))}
                        {rs.length === 0 && <tr><td colSpan={3} className="muted">No results yet.</td></tr>}
                      </tbody>
                    </table>
                    <button className="btn" onClick={() => setEditTest(t)}>Edit test</button>
                  </div>
                )}
                {open !== t.id && <button className="mini-link" onClick={() => setOpen(t.id)}>
                  {rs.length ? `All ${rs.length} results` : 'Details'}</button>}
              </div>
            );
          })}
        </section>
      ))}

      <button className="btn wide" onClick={() => setEditTest({ id: uid(), name: '', unit: '', format: 'number', better: 'higher', category: 'Strength' })}>
        ＋ Add a test
      </button>

      {dates.length > 0 && (
        <section className="card-group">
          <h2 className="section">Test days</h2>
          {dates.map((d) => (
            <button key={d} className="card row-btn" onClick={() => setLogDate(d)}>
              <span>{longDate(d)}, {d.slice(0, 4)}</span>
              <span className="muted">{state.results.filter((r) => r.date === d).length} results · edit</span>
            </button>
          ))}
        </section>
      )}

      {logDate && <LogSheet store={store} toast={toast} date={logDate} onClose={() => setLogDate(null)} />}
      {editTest && <TestEditor store={store} test={editTest} onClose={() => setEditTest(null)} />}
    </div>
  );
}

function LogSheet({ store, toast, date: initial, onClose }: {
  store: Store; toast: (m: string) => void; date: string; onClose: () => void;
}) {
  const { state } = store;
  const [date, setDate] = useState(initial);
  const existing = (d: string) => Object.fromEntries(state.tests.map((t) => {
    const r = state.results.find((x) => x.testId === t.id && x.date === d);
    return [t.id, r ? (t.format === 'time' ? fmtTime(r.value) : String(r.value)) : ''];
  }));
  const [vals, setVals] = useState<Record<string, string>>(() => existing(initial));

  const save = () => {
    const out: Record<string, number> = {};
    for (const t of state.tests) {
      const raw = vals[t.id]?.trim();
      if (!raw) continue;
      const n = t.format === 'time' ? parseTime(raw) : Number(raw);
      if (n == null || !Number.isFinite(n)) { toast(`Check the value for ${t.name}.`); return; }
      out[t.id] = n;
    }
    if (!Object.keys(out).length) { toast('Enter at least one result.'); return; }
    store.logResults(date, out);
    toast(`Saved ${Object.keys(out).length} results`);
    onClose();
  };

  return (
    <Sheet title="Log test results" onClose={onClose}
      footer={<><span className="spacer" /><button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={save}>Save</button></>}>
      <label className="field"><span>Date</span>
        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setVals(existing(e.target.value)); }} />
      </label>
      <p className="muted small">Leave blank anything you skipped. Times as m:ss (e.g. 9:45).</p>
      {CATS.map((cat) => (
        <div key={cat}>
          <h3 className="section">{cat}</h3>
          {state.tests.filter((t) => t.category === cat).map((t) => (
            <label key={t.id} className="field inline">
              <span>{t.name}<small>{t.howTo}</small></span>
              <div className="unit-input">
                <input inputMode={t.format === 'time' ? 'text' : 'decimal'} placeholder={t.format === 'time' ? 'm:ss' : '0'}
                  value={vals[t.id] ?? ''} onChange={(e) => setVals({ ...vals, [t.id]: e.target.value })} />
                <em>{t.format === 'time' ? 'min' : t.unit}</em>
              </div>
            </label>
          ))}
        </div>
      ))}
    </Sheet>
  );
}

function TestEditor({ store, test, onClose }: { store: Store; test: TestDef; onClose: () => void }) {
  const [t, setT] = useState(test);
  const isNew = !store.state.tests.some((x) => x.id === test.id);
  const set = (p: Partial<TestDef>) => setT({ ...t, ...p });
  return (
    <Sheet title={isNew ? 'Add a test' : 'Edit test'} onClose={onClose}
      footer={<>
        {!isNew && <button className="btn danger" onClick={() => {
          if (confirm(`Delete ${t.name} and all its results?`)) { store.deleteTest(t.id); onClose(); }
        }}>Delete</button>}
        <span className="spacer" />
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!t.name.trim()} onClick={() => { store.saveTest({ ...t, name: t.name.trim() }); onClose(); }}>Save</button>
      </>}>
      <label className="field"><span>Name</span><input value={t.name} placeholder="e.g. Trap bar deadlift" onChange={(e) => set({ name: e.target.value })} /></label>
      <label className="field"><span>How to test</span><input value={t.howTo ?? ''} placeholder="e.g. Heaviest for 5 good reps" onChange={(e) => set({ howTo: e.target.value })} /></label>
      <label className="field"><span>Group</span>
        <select value={t.category} onChange={(e) => set({ category: e.target.value as TestDef['category'] })}>
          {CATS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="field"><span>Measured as</span>
        <select value={t.format} onChange={(e) => set({ format: e.target.value as TestDef['format'] })}>
          <option value="number">A number (weight, reps, inches…)</option>
          <option value="time">A time (m:ss)</option>
        </select>
      </label>
      {t.format === 'number' && <label className="field"><span>Unit</span><input value={t.unit} placeholder="lb, reps, in…" onChange={(e) => set({ unit: e.target.value })} /></label>}
      <label className="field"><span>Better is</span>
        <select value={t.better} onChange={(e) => set({ better: e.target.value as TestDef['better'] })}>
          <option value="higher">Higher</option><option value="lower">Lower</option>
        </select>
      </label>
    </Sheet>
  );
}
