import { useEffect, useRef, useState } from 'react';
import { confetti } from './confetti';
import type { Store } from './store';
import type { Item } from './types';
import { Sheet } from './ui';

const MOVES = ['Rower', 'Wall balls', 'Kettlebell swings', 'Mountain climbers'];
const ROUNDS = 10, WORK = 40, REST = 20;

function beep(ctx: AudioContext | null, freq: number, ms = 150) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = freq; g.gain.value = 0.15;
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + ms / 1000);
}

export function HiitSheet({ store, item, onClose }: { store: Store; item: Item; onClose: () => void }) {
  const [t, setT] = useState(0); // elapsed seconds
  const [running, setRunning] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');

  const total = ROUNDS * (WORK + REST);
  const round = Math.min(Math.floor(t / (WORK + REST)), ROUNDS - 1);
  const inRound = t - round * (WORK + REST);
  const working = inRound < WORK;
  const left = working ? WORK - inRound : WORK + REST - inRound;
  const finished = t >= total;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setT((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    if (finished) {
      setRunning(false); beep(ctx.current, 880, 600); navigator.vibrate?.([200, 100, 200]);
      store.updateItem(item.id, { done: true });
      confetti();
      return;
    }
    if (inRound === 0 || inRound === WORK) { beep(ctx.current, inRound === 0 ? 880 : 440, 300); navigator.vibrate?.(150); }
    else if (left <= 3) beep(ctx.current, 660, 80);
  }, [t]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    ctx.current ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    void ctx.current.resume();
    if (finished) setT(0);
    setRunning(true);
  };

  const choose = (title: string, link: string) => {
    store.updateItem(item.id, { link, notes: `Video: ${title}` });
    window.open(link, '_blank', 'noreferrer');
  };

  return (
    <Sheet title="HIIT finisher, 10 min" onClose={() => { setRunning(false); onClose(); }}>
      <div className={'timer' + (finished ? ' fin' : working ? ' work' : ' rest')}>
        {finished ? <strong>Done! Marked complete.</strong> : <>
          <span className="eyebrow">Round {round + 1} of {ROUNDS} · {working ? 'WORK' : 'REST'}</span>
          <span className="big">{left}</span>
          <span>{working ? MOVES[round % 4] : `Next: ${MOVES[(round + 1) % 4]}`}</span>
        </>}
        <div className="bar"><span style={{ width: `${(t / total) * 100}%` }} /></div>
        <div className="row center">
          {running
            ? <button className="btn" onClick={() => setRunning(false)}>Pause</button>
            : <button className="btn primary" onClick={start}>{t === 0 || finished ? 'Start 40/20' : 'Resume'}</button>}
          {t > 0 && <button className="btn" onClick={() => { setRunning(false); setT(0); }}>Reset</button>}
        </div>
        <small className="muted">Keep the screen on. Beeps at each switch.</small>
      </div>

      <h3 className="section">Free YouTube videos</h3>
      <p className="muted small">Each opens YouTube for that creator's 10-minute HIIT videos. Choosing one saves the link to this workout.</p>
      <ul className="video-list">
        {store.state.videos.map((v) => (
          <li key={v.id}>
            <button onClick={() => choose(v.title, v.url)}>
              <strong>{v.title}</strong>{v.note && <span className="muted">{v.note}</span>}
            </button>
            <button className="icon-btn small" aria-label={`Remove ${v.title}`}
              onClick={() => confirm(`Remove ${v.title}?`) && store.removeVideo(v.id)}>✕</button>
          </li>
        ))}
      </ul>
      <div className="field">
        <span>Add a favorite video</span>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="row">
          <input type="url" placeholder="https://youtube.com/…" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button className="btn" disabled={!/^https?:\/\//.test(url.trim())}
            onClick={() => { store.addVideo({ title: name.trim() || 'My HIIT video', url: url.trim() }); setUrl(''); setName(''); }}>Add</button>
        </div>
      </div>
    </Sheet>
  );
}
