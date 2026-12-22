import { useRef, useState } from 'react';
import { addDays, daysBetween, longDate, todayStr } from './dates';
import { confetti } from './confetti';
import { hapticSupport, iosTooOld } from './haptics';
import { isState, migrate, type Store } from './store';
import { HapticOverlay, Toggle } from './ui';

export function SettingsView({ store, toast }: { store: Store; toast: (m: string) => void }) {
  const { state } = store;
  const file = useRef<HTMLInputElement>(null);
  const [newPick, setNewPick] = useState('');

  const exportData = async () => {
    const today = todayStr();
    const name = `fitness-backup-${today}.json`;
    const blob = new Blob([JSON.stringify({ ...state, lastBackup: today }, null, 2)], { type: 'application/json' });
    const f = new File([blob], name, { type: 'application/json' });
    // On phones, the share sheet lets you save to Files, iCloud Drive, Google Drive or email it.
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f], title: name }); store.markBackedUp(today); return; }
      catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    store.markBackedUp(today);
  };

  const importData = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (!isState(data)) throw new Error('bad');
      if (!confirm('Replace everything in the app with this backup? Your current data will be overwritten.')) return;
      store.replace(migrate(data));
      toast('Backup restored');
    } catch {
      toast("That file isn't a Fitness Planner backup.");
    }
  };

  const emptyWeeks = Array.from({ length: state.weeks }, (_, w) => addDays(state.startDate, w * 7))
    .filter((mon) => !state.items.some((i) => i.date >= mon && i.date <= addDays(mon, 6)));
  const since = state.lastBackup ? daysBetween(state.lastBackup, todayStr()) : null;

  return (
    <div className="page">
      <header className="page-head"><h1>Settings</h1></header>

      <section className="card">
        <h2 className="section">Backup</h2>
        <p className="muted small">Your plan is saved only on this device, in this browser. Export a backup now and then, and before changing phones or clearing browser data.</p>
        <p className="small">{state.lastBackup ? <>Last backup: {longDate(state.lastBackup)}{since! > 14 && <strong className="warn"> · over 2 weeks ago</strong>}</> : <strong className="warn">No backup yet.</strong>}</p>
        <div className="row">
          <button className="btn primary" onClick={exportData}>Export backup</button>
          <button className="btn" onClick={() => file.current?.click()}>Import backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importData(f); e.target.value = ''; }} />
        </div>
      </section>

      <section className="card">
        <h2 className="section">Fun pick list</h2>
        <div className="row">
          <input value={newPick} placeholder="Add an option" onChange={(e) => setNewPick(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && newPick.trim()) { store.addFunPick(newPick.trim()); setNewPick(''); } }} />
          <button className="btn" disabled={!newPick.trim()} onClick={() => { store.addFunPick(newPick.trim()); setNewPick(''); }}>Add</button>
        </div>
        <ul className="tag-list">
          {state.funPicks.map((p) => (
            <li key={p}>{p}<button aria-label={`Remove ${p}`} onClick={() => store.removeFunPick(p)}>✕</button></li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="section">Plan</h2>
        <p className="muted small">The calendar runs {state.weeks} weeks from {longDate(state.startDate)}, {state.startDate.slice(0, 4)}. {emptyWeeks.length} weeks are empty.</p>
        <div className="row wrap">
          <button className="btn" disabled={!emptyWeeks.length} onClick={() => {
            if (confirm(`Fill all ${emptyWeeks.length} empty weeks from the weekly template?`)) {
              emptyWeeks.forEach((m) => store.fillWeek(m)); toast(`Filled ${emptyWeeks.length} weeks`);
            }
          }}>Fill empty weeks from template</button>
          <button className="btn" onClick={() => store.setWeeks(state.weeks + 4)}>Add 4 weeks</button>
        </div>
      </section>

      <section className="card">
        <h2 className="section">🧋 Boba rule</h2>
        <Toggle label="Track the boba rule" hint="Fewer workout days than the minimum means no boba the next week"
          checked={!state.bobaOff} onChange={(v) => store.setBoba({ off: !v })} />
        {!state.bobaOff && (
          <label className="field inline">
            <span>Workout days needed per week</span>
            <select value={state.bobaMin ?? 3} onChange={(e) => store.setBoba({ min: Number(e.target.value) })} style={{ width: 'auto' }}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}
      </section>

      <section className="card">
        <h2 className="section">Vibration</h2>
        <p className="small">{{
          vibrate: 'This device can vibrate. You should feel a short-long buzz.',
          'ios-tap': iosTooOld()
            ? 'iPhones only allow a haptic tap from websites on iOS 18 or later. Update iOS to feel it.'
            : 'iPhones (in Safari or Chrome) only allow one light haptic tap per tap of your finger, not a long buzz. Make sure Settings → Sounds & Haptics → System Haptics is on.',
          ipad: "iPads don't have a vibration motor, so they can't vibrate. You'll still see the confetti.",
          none: "This browser doesn't support vibration. You'll still see the confetti.",
        }[hapticSupport()]}</p>
        <button className="btn" onClick={(e) => confetti(e.currentTarget)}>Test vibration<HapticOverlay /></button>
      </section>

      <section className="card">
        <h2 className="section">Add to your home screen</h2>
        <p className="small"><strong>iPhone (Safari):</strong> tap Share, then “Add to Home Screen”.<br />
          <strong>Android (Chrome):</strong> tap ⋮, then “Add to Home screen” or “Install app”.</p>
        <p className="muted small">After the first visit it works offline.</p>
      </section>

      <section className="card">
        <h2 className="section">Start over</h2>
        <p className="muted small">Erases everything on this device and restores the original plan.</p>
        <button className="btn danger" onClick={() => {
          if (prompt('Type RESET to erase everything on this device.') === 'RESET') { store.reset(); toast('Reset to the original plan'); }
        }}>Reset app</button>
      </section>
    </div>
  );
}
