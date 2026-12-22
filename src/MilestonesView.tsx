import { useState } from 'react';
import { addDays, longDate, todayStr } from './dates';
import { Change, lossBy } from './WeightView';
import { BobaSection } from './BobaViews';
import { uid } from './seed';
import type { Store } from './store';
import type { Milestone } from './types';
import { Check, Sheet } from './ui';

function Status({ store, m }: { store: Store; m: Milestone }) {
  const { state } = store;
  const today = todayStr();
  if (m.type === 'weight' && m.date && m.targetLoss != null) {
    const past = m.date < today;
    const lost = lossBy(state, past ? m.date : today);
    if (lost == null || (!past && addDays(today, 31) < m.date)) return <span className="ms-status muted">Target: down {m.targetLoss} lb from your first weigh-in</span>;
    const hit = lost >= m.targetLoss - 0.05;
    return (
      <span className="ms-status">
        {past ? 'By then: ' : 'So far: '}<Change diff={-lost} />
        {hit ? <strong className="down"> · target reached ✓</strong> : <span className="muted"> · {+(m.targetLoss - lost).toFixed(1)} lb to go</span>}
      </span>
    );
  }
  if (m.type === 'test' && m.date) {
    const n = state.results.filter((r) => r.date >= addDays(m.date!, -7) && r.date <= addDays(m.date!, 14)).length;
    return n ? <span className="ms-status down">{n} results logged ✓</span>
      : <span className="ms-status muted">{m.date < today ? 'No results logged' : 'Log results in Tests'}</span>;
  }
  return null;
}

type Filter = 'all' | 'weight' | 'test';

export function MilestonesView({ store }: { store: Store }) {
  const [edit, setEdit] = useState<Milestone | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const ms = [...store.state.milestones]
    .filter((m) => filter === 'all' || m.type === filter)
    .sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'));
  const today = todayStr();
  const next = ms.find((m) => !m.done && m.date && m.date >= today);
  const done = ms.filter((m) => m.done).length;
  return (
    <div className="page">
      <header className="page-head">
        <h1>Goals</h1>
        <button className="btn primary" onClick={() => setEdit({ id: uid(), type: 'custom', title: '', done: false })}>＋ Add</button>
      </header>
      <p className="muted small">{done} of {ms.length} done{next && <> · Next up: <strong>{next.title}</strong>, {longDate(next.date!)}</>}</p>
      <div className="row" role="group" aria-label="Show">
        {([['all', 'All'], ['weight', 'Weight targets'], ['test', 'Fitness tests']] as [Filter, string][]).map(([f, l]) => (
          <button key={f} className={'chip' + (filter === f ? ' on' : '')} onClick={() => setFilter(f)}>{l}</button>
        ))}
      </div>
      <BobaSection store={store} />
      <ol className="timeline">
        {ms.map((m) => (
          <li key={m.id} className={m.done ? 'done' : ''}>
            <Check checked={m.done} onChange={() => store.toggleMilestone(m.id)} label={`Mark ${m.title} done`} />
            <button className="item-tap" onClick={() => setEdit(m)}>
              <span className="item-sub">{[m.date && !/\d/.test(m.dateNote ?? '') ? `${longDate(m.date)}, ${m.date.slice(0, 4)}` : '', m.dateNote].filter(Boolean).join(' · ') || 'No date'}</span>
              <span className="item-title">{m.title}</span>
              <Status store={store} m={m} />
              {m.notes && <span className="item-sub">{m.notes}</span>}
            </button>
          </li>
        ))}
      </ol>
      {edit && <MilestoneSheet store={store} m={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function MilestoneSheet({ store, m: init, onClose }: { store: Store; m: Milestone; onClose: () => void }) {
  const [m, setM] = useState(init);
  const isNew = !store.state.milestones.some((x) => x.id === init.id);
  const set = (p: Partial<Milestone>) => setM({ ...m, ...p });
  return (
    <Sheet title={isNew ? 'Add milestone' : 'Edit milestone'} onClose={onClose}
      footer={<>
        {!isNew && <button className="btn danger" onClick={() => {
          if (confirm(`Delete "${m.title}"?`)) { store.deleteMilestone(m.id); onClose(); }
        }}>Delete</button>}
        <span className="spacer" />
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!m.title.trim()} onClick={() => {
          store.saveMilestone({ ...m, title: m.title.trim(), dateNote: m.dateNote?.trim() || undefined, notes: m.notes?.trim() || undefined });
          onClose();
        }}>Save</button>
      </>}>
      <label className="field"><span>Milestone</span><input value={m.title} placeholder="e.g. First pull-up" onChange={(e) => set({ title: e.target.value })} /></label>
      {m.type === 'weight' && (
        <label className="field"><span>Target: lb lost since your first weigh-in</span>
          <input inputMode="decimal" value={m.targetLoss ?? ''} onChange={(e) => {
            const n = Number(e.target.value);
            set({ targetLoss: e.target.value === '' || !Number.isFinite(n) ? undefined : n });
          }} />
        </label>
      )}
      <label className="field"><span>Date</span><input type="date" value={m.date ?? ''} onChange={(e) => set({ date: e.target.value || undefined })} /></label>
      <label className="field"><span>Date note (optional)</span><input value={m.dateNote ?? ''} placeholder="e.g. Provisional, or Later in 2027" onChange={(e) => set({ dateNote: e.target.value })} /></label>
      <label className="field"><span>Notes</span><textarea rows={3} value={m.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} /></label>
    </Sheet>
  );
}
