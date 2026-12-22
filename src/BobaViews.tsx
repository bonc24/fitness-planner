import { addDays, shortDate, todayStr, weekRange } from './dates';
import { bobaHistory, bobaWeek, type BobaWeek } from './boba';
import type { Store } from './store';

const range = (m: string) => `${shortDate(m)} – ${shortDate(addDays(m, 6))}`;

/** The boba card at the top of a week. */
export function BobaCard({ store, monday }: { store: Store; monday: string }) {
  const s = store.state;
  if (s.bobaOff) return null;
  const w = bobaWeek(s, monday, todayStr());
  if (w.status === 'not-started') return null;
  const dots = Array.from({ length: w.min }, (_, i) => <i key={i} className={i < w.days ? 'on' : ''} />);
  return (
    <div className="boba-wrap">
      {w.banned && (
        <div className="boba banned" role="status">
          <span className="boba-emoji">🚫🧋</span>
          <div><strong>No boba this week</strong><small>Last week had {w.prevDays} workout {w.prevDays === 1 ? 'day' : 'days'} (needed {w.min}).</small></div>
        </div>
      )}
      <div className={'boba ' + w.status}>
        <span className="boba-emoji">🧋</span>
        <div>
          <strong>{label(w)}</strong>
          <small>{w.days}/{w.min} workout days{w.status === 'upcoming' ? '' : ' this week'}</small>
        </div>
        <span className="boba-dots" aria-hidden="true">{dots}</span>
      </div>
    </div>
  );
}

function label(w: BobaWeek) {
  const left = w.min - w.days;
  switch (w.status) {
    case 'earned': return 'Boba earned for next week ✓';
    case 'missed': return 'Missed: no boba the following week';
    case 'in-progress': return `${left} more workout ${left === 1 ? 'day' : 'days'} to keep boba next week`;
    default: return `Do ${w.min} workout days to keep boba the week after`;
  }
}

/** History in the Goals tab. */
export function BobaSection({ store }: { store: Store }) {
  const s = store.state;
  if (s.bobaOff) return null;
  const today = todayStr();
  const { weeks, streak, missed } = bobaHistory(s, today);
  return (
    <section className="card boba-history">
      <h2 className="section">🧋 Boba rule</h2>
      <p className="small">Fewer than {s.bobaMin ?? 3} workout days in a week means no boba the next week.</p>
      {weeks.length === 0 ? (
        <p className="muted small">Starts the week of Jan 4, 2027.</p>
      ) : (
        <>
          <div className="stats">
            <div className="stat"><span>Streak</span><strong>{streak}</strong><small>{streak === 1 ? 'week' : 'weeks'} in a row</small></div>
            <div className="stat"><span>Boba-free weeks</span><strong>{missed}</strong><small>so far</small></div>
          </div>
          <table className="weigh-table">
            <thead><tr><th>Week</th><th>Days</th><th>Result</th></tr></thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.monday}>
                  <td>{range(w.monday)}</td>
                  <td>{w.days}/{w.min}</td>
                  <td>{w.status === 'earned' ? <span className="down">✓ Boba earned</span>
                    : w.status === 'missed' ? <span className="upw">✗ No boba next week</span>
                      : <span className="muted">In progress</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

export const weekLabel = weekRange;
