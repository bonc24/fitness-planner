import { useState } from 'react';
import { addDays, DAY_SHORT, dayIndex, longDate, shortDate } from './dates';
import { FunPickSheet } from './FunPickSheet';
import { canPlace, type Store } from './store';
import { KIND_LABEL, type Item, type Kind } from './types';
import { Sheet, Toggle } from './ui';

const KINDS = Object.keys(KIND_LABEL) as Kind[];

export function ItemSheet({ store, toast, item, date, onClose, onHiit }: {
  store: Store; toast: (m: string) => void; item?: Item; date?: string; onClose: () => void;
  onHiit?: (i: Item) => void;
}) {
  const { state } = store;
  const [d, setD] = useState<Omit<Item, 'id' | 'order'>>(() => item
    ? (({ id: _i, order: _o, ...rest }) => rest)(item)
    : { date: date!, kind: 'other', title: '', done: false });
  const [picker, setPicker] = useState(false);
  const set = (p: Partial<Item>) => setD((x) => ({ ...x, ...p }));

  const first = state.startDate;
  const last = addDays(first, state.weeks * 7 - 1);
  const monday = addDays(d.date, -dayIndex(d.date));
  const problem = canPlace(d, d.date);

  const save = () => {
    if (problem) { toast(problem); return; }
    if (d.kind !== 'fun' && !d.title.trim()) { toast('Give it a name first.'); return; }
    const clean = { ...d, title: d.title.trim(), notes: d.notes?.trim() || undefined, link: d.link?.trim() || undefined };
    if (item) {
      if (clean.date !== item.date) store.moveItem(item.id, clean.date);
      store.updateItem(item.id, { ...clean });
      if (clean.date !== item.date) toast(`Moved to ${longDate(clean.date)}`);
    } else {
      store.addItem(clean);
    }
    onClose();
  };

  const remove = () => {
    if (item && confirm(`Delete "${item.title || 'Fun pick'}"?`)) { store.deleteItem(item.id); onClose(); }
  };

  return (
    <Sheet title={item ? 'Edit workout' : `Add to ${longDate(d.date)}`} onClose={onClose}
      footer={<>
        {item && <button className="btn danger" onClick={remove}>Delete</button>}
        <span className="spacer" />
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={save}>Save</button>
      </>}>
      <label className="field">
        <span>Type</span>
        <select value={d.kind} onChange={(e) => set({ kind: e.target.value as Kind })}>
          {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
      </label>

      <label className="field">
        <span>Name</span>
        <div className="row">
          <input value={d.title} placeholder={d.kind === 'fun' ? 'Type your own, or choose →' : 'e.g. Lift · W2 D1'}
            onChange={(e) => set({ title: e.target.value })} />
          {d.kind === 'fun' && <button className="btn" onClick={() => setPicker(true)}>List</button>}
        </div>
      </label>

      <div className="field">
        <span>Day {shortDate(monday)} week</span>
        <div className="day-chips">
          {DAY_SHORT.map((label, i) => {
            const day = addDays(monday, i);
            const bad = canPlace(d, day);
            return (
              <button key={label} className={'chip' + (day === d.date ? ' on' : '')} disabled={!!bad}
                title={bad ?? undefined} onClick={() => set({ date: day })}>{label}</button>
            );
          })}
        </div>
        <div className="row small-row">
          <span className="muted">Or another week:</span>
          <input type="date" value={d.date} min={first} max={last}
            onChange={(e) => e.target.value && set({ date: e.target.value })} />
        </div>
        {problem && <p className="warn">{problem}</p>}
      </div>

      <label className="field">
        <span>Notes</span>
        <textarea rows={3} value={d.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} />
      </label>

      <label className="field">
        <span>Link (optional)</span>
        <input type="url" inputMode="url" placeholder="https://" value={d.link ?? ''} onChange={(e) => set({ link: e.target.value })} />
      </label>
      {d.link && /^https?:\/\//.test(d.link) && (
        <a className="mini-link" href={d.link} target="_blank" rel="noreferrer">Open link ↗</a>
      )}

      <Toggle label="Done" checked={d.done} onChange={(v) => set({ done: v })} />
      <Toggle label="Optional" hint="Doesn't count against the week unless you do it" checked={!!d.optional}
        onChange={(v) => set({ optional: v })} />
      <Toggle label="Fixed to this day" hint="Can't be dragged" checked={!!d.fixed} onChange={(v) => set({ fixed: v })} />

      {item && item.kind === 'hiit' && onHiit && (
        <button className="btn wide" onClick={() => onHiit(item)}>▶ HIIT videos & 40/20 timer</button>
      )}

      {picker && <FunPickSheet store={store} current={d.title} onClose={() => setPicker(false)}
        onPick={(title) => { set({ title }); setPicker(false); }} />}
    </Sheet>
  );
}
