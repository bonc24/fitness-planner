import { useState } from 'react';
import { confetti } from './confetti';
import { addDays, DAY_SHORT, dayIndex, longDate, shortDate, timeRange } from './dates';
import { ExerciseChecklist, ExerciseEditor } from './Exercises';
import { FunPickSheet } from './FunPickSheet';
import { canPlace, type Store } from './store';
import { KIND_LABEL, type Item, type Kind } from './types';
import { HapticOverlay, Sheet, Toggle } from './ui';

const KINDS = Object.keys(KIND_LABEL) as Kind[];

const linkify = (text: string) => text.split(/(https?:\/\/\S+)/g).map((part, i) =>
  /^https?:\/\//.test(part) ? <a key={i} href={part} target="_blank" rel="noreferrer">{part.includes('youtube') ? 'Watch the video ↗' : 'Open link ↗'}</a> : part);
type Draft = Omit<Item, 'id' | 'order'>;
const toDraft = (i: Item): Draft => (({ id: _i, order: _o, ...rest }) => rest)(i);

/** Tap a workout: opens in view mode; Edit switches to edit mode. Adding opens straight in edit mode. */
export function ItemSheet({ store, toast, item, date, onClose, onHiit, onPickFun }: {
  store: Store; toast: (m: string) => void; item?: Item; date?: string; onClose: () => void;
  onHiit?: (i: Item) => void; onPickFun?: (i: Item) => void;
}) {
  // Always show the latest saved version of the item.
  const live = item ? store.state.items.find((i) => i.id === item.id) : undefined;
  const [mode, setModeRaw] = useState<'view' | 'edit'>(item ? 'view' : 'edit');
  const [switched, setSwitched] = useState(false);
  const setMode = (m: 'view' | 'edit') => { setSwitched(true); setModeRaw(m); };
  if (item && !live) return null;

  if (mode === 'view' && live) {
    return <ItemView still={switched} store={store} item={live} onClose={onClose} onEdit={() => setMode('edit')}
      onHiit={onHiit} onPickFun={onPickFun} />;
  }
  return <ItemEdit still={switched} store={store} toast={toast} item={live} date={date}
    onDone={() => (live ? setMode('view') : onClose())} onClose={onClose} />;
}

function ItemView({ still, store, item, onClose, onEdit, onHiit, onPickFun }: {
  still: boolean; store: Store; item: Item; onClose: () => void; onEdit: () => void;
  onHiit?: (i: Item) => void; onPickFun?: (i: Item) => void;
}) {
  const time = timeRange(item.startTime, item.endTime);
  const unpicked = item.kind === 'fun' && !item.title;
  return (
    <Sheet still={still} title={KIND_LABEL[item.kind]} onClose={onClose}
      footer={<>
        <button className="btn" onClick={onEdit}>✎ Edit</button>
        <span className="spacer" />
        <button className={'btn' + (item.done ? '' : ' primary')} onClick={(e) => {
          if (!item.done) confetti(e.currentTarget);
          store.toggleDone(item.id);
        }}>{item.done ? 'Mark not done' : '✓ Mark done'}<HapticOverlay /></button>
      </>}>
      <div className={`view k-${item.kind}`}>
        <h3 className="view-title"><i className="dot" />{unpicked ? 'Fun pick not chosen yet' : item.title}</h3>
        {item.done && <span className="badge done">✓ Done</span>}
        {item.optional && <span className="badge">Optional</span>}
        {item.fixed && <span className="badge">🔒 Fixed day</span>}

        <dl className="facts">
          <div><dt>Day</dt><dd>{longDate(item.date)}, {item.date.slice(0, 4)}</dd></div>
          <div><dt>Time</dt><dd>{time || <span className="muted">Not set</span>}</dd></div>
          <div><dt>Calories</dt><dd>{item.calories != null ? `${item.calories} cal` : <span className="muted">Not logged</span>}</dd></div>
        </dl>

        <ExerciseChecklist store={store} item={item} />
        {item.notes && <p className="view-notes">{linkify(item.notes)}</p>}
        {item.link && /^https?:\/\//.test(item.link) && (
          <a className="btn wide link-btn" href={item.link} target="_blank" rel="noreferrer">Open link ↗</a>
        )}
        {item.kind === 'hiit' && onHiit && <button className="btn wide" onClick={() => onHiit(item)}>▶ HIIT videos & 40/20 timer</button>}
        {item.kind === 'fun' && onPickFun && (
          <button className="btn wide" onClick={() => onPickFun(item)}>{unpicked ? '＋ Choose a fun pick' : 'Change fun pick'}</button>
        )}
      </div>
    </Sheet>
  );
}

function ItemEdit({ still, store, toast, item, date, onDone, onClose }: {
  still: boolean; store: Store; toast: (m: string) => void; item?: Item; date?: string; onDone: () => void; onClose: () => void;
}) {
  const { state } = store;
  const [d, setD] = useState<Draft>(() => item ? toDraft(item) : { date: date!, kind: 'other', title: '', done: false });
  const [cal, setCal] = useState(item?.calories != null ? String(item.calories) : '');
  const [picker, setPicker] = useState(false);
  const set = (p: Partial<Item>) => setD((x) => ({ ...x, ...p }));

  const first = state.startDate;
  const last = addDays(first, state.weeks * 7 - 1);
  const monday = addDays(d.date, -dayIndex(d.date));
  const problem = canPlace(d, d.date);

  const save = () => {
    if (problem) { toast(problem); return; }
    if (d.kind !== 'fun' && !d.title.trim()) { toast('Give it a name first.'); return; }
    const calories = cal.trim() === '' ? undefined : Number(cal);
    if (calories != null && (!Number.isFinite(calories) || calories < 0)) { toast('Calories should be a number.'); return; }
    if (d.startTime && d.endTime && d.endTime <= d.startTime) { toast('End time should be after the start time.'); return; }
    const clean: Draft = {
      ...d, title: d.title.trim(), notes: d.notes?.trim() || undefined, link: d.link?.trim() || undefined,
      startTime: d.startTime || undefined, endTime: d.endTime || undefined, calories: calories != null ? Math.round(calories) : undefined,
      exercises: d.exercises?.filter((e) => e.name.trim()).map((e) => ({ ...e, name: e.name.trim() })),
    };
    if (!clean.exercises?.length) clean.exercises = undefined;
    if (item) {
      if (clean.date !== item.date) store.moveItem(item.id, clean.date);
      store.updateItem(item.id, clean);
      toast(clean.date !== item.date ? `Moved to ${longDate(clean.date)}` : 'Saved');
    } else {
      store.addItem(clean);
      toast('Added');
    }
    onDone();
  };

  const remove = () => {
    if (item && confirm(`Delete "${item.title || 'Fun pick'}"?`)) { store.deleteItem(item.id); onClose(); }
  };

  return (
    <Sheet still={still} title={item ? 'Edit workout' : `Add to ${longDate(d.date)}`} onClose={onClose}
      footer={<>
        {item && <button className="btn danger" onClick={remove}>Delete</button>}
        <span className="spacer" />
        <button className="btn" onClick={onDone}>Cancel</button>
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
        <span>Time (optional)</span>
        <div className="row time-row">
          <input type="time" aria-label="Start time" value={d.startTime ?? ''} onChange={(e) => set({ startTime: e.target.value })} />
          <span className="muted">to</span>
          <input type="time" aria-label="End time" value={d.endTime ?? ''} onChange={(e) => set({ endTime: e.target.value })} />
          {(d.startTime || d.endTime) && (
            <button className="icon-btn small" aria-label="Clear time" onClick={() => set({ startTime: undefined, endTime: undefined })}>✕</button>
          )}
        </div>
      </div>

      <label className="field">
        <span>Calories burned (optional)</span>
        <div className="unit-input wide-input">
          <input inputMode="numeric" placeholder="e.g. 450" value={cal} onChange={(e) => setCal(e.target.value.replace(/[^\d.]/g, ''))} />
          <em>cal</em>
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

      <ExerciseEditor value={d.exercises ?? []} onChange={(exercises) => set({ exercises })} />

      <label className="field">
        <span>Notes</span>
        <textarea rows={3} value={d.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} />
      </label>

      <label className="field">
        <span>Link (optional)</span>
        <input type="url" inputMode="url" placeholder="https://" value={d.link ?? ''} onChange={(e) => set({ link: e.target.value })} />
      </label>

      <Toggle label="Done" checked={d.done} onChange={(v) => set({ done: v })} />
      <Toggle label="Optional" hint="Doesn't count against the week unless you do it" checked={!!d.optional}
        onChange={(v) => set({ optional: v })} />
      <Toggle label="Fixed to this day" hint="Can't be dragged" checked={!!d.fixed} onChange={(v) => set({ fixed: v })} />

      {picker && <FunPickSheet store={store} current={d.title} onClose={() => setPicker(false)}
        onPick={(title) => { set({ title }); setPicker(false); }} />}
    </Sheet>
  );
}
