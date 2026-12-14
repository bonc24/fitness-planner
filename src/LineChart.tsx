import { useEffect, useRef, useState } from 'react';
import { shortDate, toDate } from './dates';

export interface Pt { date: string; value: number }

function niceStep(raw: number, time: boolean) {
  const steps = time ? [1, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600] : [];
  if (time) return steps.find((s) => s >= raw) ?? 3600;
  const p = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= raw) ?? 10) * p;
}

export function LineChart({ points, format, label, time = false, goal, height = 150 }: {
  points: Pt[]; format: (v: number) => string; label: string; time?: boolean;
  goal?: Pt[]; // optional dashed reference line, e.g. goal pace
  height?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = height, L = 44, R = 16, T = 14, B = 24;
  const xs = points.map((p) => toDate(p.date).getTime());
  const gx = (goal ?? []).map((p) => toDate(p.date).getTime());
  const vs = [...points, ...(goal ?? [])].map((p) => p.value);
  let [x0, x1] = [Math.min(...xs, ...gx), Math.max(...xs, ...gx)];
  if (x0 === x1) { x0 -= 864e5 * 15; x1 += 864e5 * 15; }
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const step = niceStep(((hi - lo) || Math.max(Math.abs(hi) * 0.2, 2)) / 2, time);
  let y0 = Math.floor(lo / step) * step, y1 = Math.ceil(hi / step) * step;
  if (y0 === lo && lo - step >= 0) y0 -= step;
  if (y1 === hi) y1 += step;
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (w - L - R);
  const sy = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const ticks: number[] = [];
  for (let v = y0; v <= y1 + 1e-9; v += step) ticks.push(v);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(xs[i]).toFixed(1)},${sy(p.value).toFixed(1)}`).join('');

  const gd = goal?.map((p, i) => `${i ? 'L' : 'M'}${sx(gx[i]).toFixed(1)},${sy(p.value).toFixed(1)}`).join('');

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    let best = 0;
    xs.forEach((v, i) => { if (Math.abs(sx(v) - x) < Math.abs(sx(xs[best]) - x)) best = i; });
    setHover(best);
  };
  const h = hover != null ? points[hover] : null;
  const last = points.length - 1;

  return (
    <div className="chart" ref={wrap}>
      {goal && (
        <div className="legend" aria-hidden="true">
          <span><i className="sw line" />{label}</span><span><i className="sw dash" />Goal pace</span>
        </div>
      )}
      <svg width={w} height={H} role="img" aria-label={`${label} over time`}
        onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={L} x2={w - R} y1={sy(t)} y2={sy(t)} className="grid" />
            <text x={L - 6} y={sy(t)} className="axis" textAnchor="end" dominantBaseline="middle">{format(t)}</text>
          </g>
        ))}
        <text x={L} y={H - 6} className="axis">{shortDate(points[0].date)}</text>
        {points.length > 1 && <text x={w - R} y={H - 6} className="axis" textAnchor="end">{shortDate(new Date(x1).toISOString().slice(0, 10))}</text>}
        {h && <line className="crosshair" x1={sx(xs[hover!])} x2={sx(xs[hover!])} y1={T} y2={H - B} />}
        {gd && <path d={gd} className="goal" />}
        <path d={d} className="line" />
        {points.map((p, i) => (
          <circle key={p.date} cx={sx(xs[i])} cy={sy(p.value)} r={hover === i ? 6 : 4} className="pt" />
        ))}
        {!h && <text x={sx(xs[last])} y={sy(points[last].value) - 10} className="val"
          textAnchor={points.length > 1 ? 'end' : 'middle'}>{format(points[last].value)}</text>}
      </svg>
      {h && (
        <div className="tip" style={{ left: Math.min(Math.max(sx(xs[hover!]), 60), w - 60), top: sy(h.value) - 8 + (goal ? 26 : 0) }}>
          <strong>{format(h.value)}</strong><span>{shortDate(h.date)}</span>
        </div>
      )}
    </div>
  );
}
