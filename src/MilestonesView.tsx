import { useState } from 'react';
import { longDate, todayStr } from './dates';
import { uid } from './seed';
import type { Store } from './store';
import type { Milestone } from './types';
import { Check, Sheet } from './ui';

export function MilestonesView({ store }: { store: Store }) {
  const [edit, setEdit] = useState<Milestone | null>(null);
  const ms = [...store.state.milestones].sort((a, b) =>
    (a.date ?? '9999').localeCompare(b.date ?? '9999'));
  const today = todayStr();
  const next = ms.find((m) => !m.done && m.date && m.date >= today);
  const done = ms.filter((m) => m.done).length;
  return (
    <div className="page">
      <header className="page-head">
        <h1>Milestones</h1>
        <button className="btn primary" onClick={() => setEdit({ id: uid(), title: '', done: false })}>＋ Add</button>
      </header>
      <p className="muted small">{done} of {ms.length} done{next && <> · Next up: <strong>{next.title}</strong>, {longDate(next.date!)}</>}</p>
      <ol className="timeline">
        {ms.map((m) => (
          <li key={m.id} className={m.done ? 'done' : ''}>
            <Check checked={m.done} onChange={() => store.toggleMilestone(m.id)} label={`Mark ${m.title} done`} />
            <button className="item-tap" onClick={() => setEdit(m)}>
              <span className="item-sub">{[m.date && !/\d/.test(m.dateNote ?? '') ? `${longDate(m.date)}, ${m.date.slice(0, 4)}` : '', m.dateNote].filter(Boolean).join(' · ') || 'No date'}</span>
              <span className="item-title">{m.title}</span>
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
      <label className="field"><span>Date</span><input type="date" value={m.date ?? ''} onChange={(e) => set({ date: e.target.value || undefined })} /></label>
      <label className="field"><span>Date note (optional)</span><input value={m.dateNote ?? ''} placeholder="e.g. Provisional, or Later in 2027" onChange={(e) => set({ dateNote: e.target.value })} /></label>
      <label className="field"><span>Notes</span><textarea rows={3} value={m.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} /></label>
    </Sheet>
  );
}
