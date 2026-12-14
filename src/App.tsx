import { useCallback, useRef, useState } from 'react';
import { MilestonesView } from './MilestonesView';
import { SettingsView } from './SettingsView';
import { useStore } from './store';
import { TestsView } from './TestsView';
import { WeightView } from './WeightView';
import { currentWeekIndex, WeekView } from './WeekView';

type Tab = 'week' | 'weight' | 'tests' | 'milestones' | 'settings';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'week', label: 'Week', icon: 'M4 5h16v15H4zM4 9h16M9 3v4M15 3v4' },
  { id: 'weight', label: 'Weight', icon: 'M5 20h14l-2-12H7zM12 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM10 14l2-2' },
  { id: 'tests', label: 'Tests', icon: 'M4 19h16M6 16l4-5 3 3 5-7' },
  { id: 'milestones', label: 'Goals', icon: 'M6 21V4M6 4h11l-2 4 2 4H6' },
  { id: 'settings', label: 'Settings', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4' },
];

export default function App() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>('week');
  const [week, setWeekRaw] = useState(() => currentWeekIndex(store.state.startDate, store.state.weeks));
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number>();
  const toast = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 2600);
  }, []);
  const setWeek = (w: number) => { setWeekRaw(w); window.scrollTo({ top: 0 }); };

  return (
    <div className="app">
      <main>
        {tab === 'week' && <WeekView store={store} toast={toast} week={week} setWeek={setWeek} />}
        {tab === 'weight' && <WeightView store={store} toast={toast} />}
        {tab === 'tests' && <TestsView store={store} toast={toast} />}
        {tab === 'milestones' && <MilestonesView store={store} />}
        {tab === 'settings' && <SettingsView store={store} toast={toast} />}
      </main>
      {msg && <div className="toast" role="status">{msg}</div>}
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => { setTab(t.id); window.scrollTo({ top: 0 }); }}
            aria-current={tab === t.id ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.icon} /></svg>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
