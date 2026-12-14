import { useState } from 'react';
import { confetti } from './confetti';
import { uid } from './id';
import { parseExercises } from './program';
import type { Store } from './store';
import type { Exercise, Item } from './types';
import { Check } from './ui';

const meta = (e: Exercise) =>
  [e.sets && e.reps ? `${e.sets} × ${e.reps}` : e.reps ?? (e.sets ? `${e.sets} sets` : ''), e.intensity && `effort ${e.intensity.slice(1)}/10`]
    .filter(Boolean).join(' · ');

/** View mode: tick off exercises and log the weight you used. */
export function ExerciseChecklist({ store, item }: { store: Store; item: Item }) {
  const list = item.exercises ?? [];
  if (!list.length) return null;
  const patch = (id: string, p: Partial<Exercise>) =>
    store.updateItem(item.id, { exercises: list.map((e) => (e.id === id ? { ...e, ...p } : e)) });
  const done = list.filter((e) => e.done).length;

  const toggle = (e: Exercise, el: Element) => {
    const nowDone = !e.done;
    const next = list.map((x) => (x.id === e.id ? { ...x, done: nowDone } : x));
    const all = next.every((x) => x.done);
    store.updateItem(item.id, { exercises: next, ...(all && !item.done ? { done: true } : {}) });
    if (all && !item.done) confetti(el);
  };

  const groups: { title: string; rows: Exercise[] }[] = [
    { title: 'Warm-up · 1 round', rows: list.filter((e) => e.warmup) },
    { title: 'Workout', rows: list.filter((e) => !e.warmup) },
  ].filter((g) => g.rows.length);

  return (
    <section className="ex">
      <div className="ex-head"><h4>Exercises</h4><span className="muted">{done}/{list.length} done</span></div>
      {groups.map((g) => (
        <div key={g.title}>
          <h5>{g.title}</h5>
          <ol>
            {g.rows.map((e, i) => {
              const firstOfSet = e.superset && g.rows[i - 1]?.superset !== e.superset;
              const inSet = !!e.superset;
              return (
                <li key={e.id} className={(e.done ? 'done' : '') + (inSet ? ' in-set' : '')}>
                  {firstOfSet && <span className="set-label">Superset {e.superset}: do back to back</span>}
                  <div className="ex-row">
                    <Check checked={!!e.done} celebrate={false} onChange={(el) => toggle(e, el)} label={`Mark ${e.name} done`} />
                    <div className="ex-main">
                      <span className="ex-name">{e.name}</span>
                      <span className="ex-meta">{meta(e)}</span>
                    </div>
                    {!e.warmup && !/sec|min/.test(e.reps ?? "") && (
                      <input className="ex-weight" placeholder="lb" inputMode="decimal" defaultValue={e.weight ?? ''}
                        aria-label={`Weight used for ${e.name}`}
                        onBlur={(ev) => { const v = ev.target.value.trim(); if (v !== (e.weight ?? '')) patch(e.id, { weight: v || undefined }); }} />
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      {list.some((e) => e.intensity) && (
        <p className="muted small">Effort 6–8/10 means stop with about 2–4 good reps left. Log the weight you used to track progress.</p>
      )}
    </section>
  );
}

/** Edit mode: add, change, reorder, delete or paste exercises. */
export function ExerciseEditor({ value, onChange }: { value: Exercise[]; onChange: (v: Exercise[]) => void }) {
  const [paste, setPaste] = useState<string | null>(null);
  const set = (id: string, p: Partial<Exercise>) => onChange(value.map((e) => (e.id === id ? { ...e, ...p } : e)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const preview = paste ? parseExercises(paste) : [];

  return (
    <div className="field">
      <span>Exercises (optional)</span>
      {value.map((e, i) => (
        <div key={e.id} className="ex-edit">
          <input className="name" value={e.name} placeholder="Exercise" aria-label="Exercise name" onChange={(ev) => set(e.id, { name: ev.target.value })} />
          <div className="row ex-nums">
            <input inputMode="numeric" value={e.sets ?? ''} placeholder="Sets" aria-label="Sets"
              onChange={(ev) => set(e.id, { sets: ev.target.value ? Number(ev.target.value.replace(/\D/g, '')) || undefined : undefined })} />
            <input value={e.reps ?? ''} placeholder="Reps / time" aria-label="Reps or time" onChange={(ev) => set(e.id, { reps: ev.target.value || undefined })} />
            <input value={e.intensity ?? ''} placeholder="@6–8" aria-label="Effort" onChange={(ev) => set(e.id, { intensity: ev.target.value || undefined })} />
            <input value={e.superset ?? ''} placeholder="Set" aria-label="Superset letter" maxLength={2} className="tiny"
              onChange={(ev) => set(e.id, { superset: ev.target.value.toUpperCase() || undefined })} />
          </div>
          <div className="row ex-tools">
            <label className="inline-check"><input type="checkbox" checked={!!e.warmup} onChange={(ev) => set(e.id, { warmup: ev.target.checked || undefined })} /> Warm-up</label>
            <span className="spacer" />
            <button className="icon-btn small" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
            <button className="icon-btn small" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === value.length - 1}>↓</button>
            <button className="icon-btn small" aria-label={`Delete ${e.name || 'exercise'}`} onClick={() => onChange(value.filter((x) => x.id !== e.id))}>✕</button>
          </div>
        </div>
      ))}
      <div className="row wrap">
        <button className="btn" onClick={() => onChange([...value, { id: uid(), name: '' }])}>＋ Add exercise</button>
        <button className="btn" onClick={() => setPaste(paste == null ? '' : null)}>{paste == null ? 'Paste exercises' : 'Close paste'}</button>
      </div>
      {paste != null && (
        <div className="paste-box">
          <textarea rows={6} value={paste} onChange={(ev) => setPaste(ev.target.value)}
            placeholder={'One per line, for example:\nWarm-up\nDead Bug 1x10\nWorkout\nGoblet Box Squat 3x8 @6-8\nSuperset\nFloor Press 3x8 @6-8\nSA Bent Over Row 3x8 @6-8'} />
          {preview.length > 0 && <p className="muted small">Found {preview.length}: {preview.map((p) => p.name).join(', ')}</p>}
          <div className="row">
            <button className="btn" disabled={!preview.length} onClick={() => { onChange([...value, ...preview]); setPaste(null); }}>Add to list</button>
            <button className="btn primary" disabled={!preview.length} onClick={() => { onChange(preview); setPaste(null); }}>Replace list</button>
          </div>
        </div>
      )}
    </div>
  );
}
