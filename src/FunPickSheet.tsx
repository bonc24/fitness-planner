import { useState } from 'react';
import type { Store } from './store';
import { Sheet } from './ui';

export function FunPickSheet({ store, current, onPick, onClose }: {
  store: Store; current: string; onPick: (title: string) => void; onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [save, setSave] = useState(true);
  const [manage, setManage] = useState(false);
  const picks = store.state.funPicks;
  const text = q.trim();
  const shown = text ? picks.filter((p) => p.toLowerCase().includes(text.toLowerCase())) : picks;
  const exact = picks.some((p) => p.toLowerCase() === text.toLowerCase());

  const useOwn = () => {
    if (!text) return;
    if (save && !exact) store.addFunPick(text);
    onPick(text);
  };

  return (
    <Sheet title="Fun pick" onClose={onClose}
      footer={<>
        <button className="btn" onClick={() => setManage(!manage)}>{manage ? 'Done editing' : 'Edit list'}</button>
        <span className="spacer" />
        {current && <button className="btn" onClick={() => onPick('')}>Clear pick</button>}
      </>}>
      <div className="field">
        <span>Type your own or search</span>
        <div className="row">
          <input autoFocus value={q} placeholder="e.g. Salsa class" onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && useOwn()} />
          <button className="btn primary" disabled={!text} onClick={useOwn}>Use</button>
        </div>
        {text && !exact && (
          <label className="inline-check">
            <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} /> Also add to my list
          </label>
        )}
      </div>
      <ul className="pick-list">
        {shown.map((p) => (
          <li key={p}>
            <button className={p === current ? 'on' : ''} onClick={() => !manage && onPick(p)}>{p}</button>
            {manage && (
              <button className="icon-btn small" aria-label={`Remove ${p}`}
                onClick={() => store.removeFunPick(p)}>✕</button>
            )}
          </li>
        ))}
        {shown.length === 0 && <li className="muted">No match. Tap Use to add “{text}”.</li>}
      </ul>
    </Sheet>
  );
}
