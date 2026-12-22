import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, pointerWithin, rectIntersection,
  useDraggable, useDroppable, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { addDays, DAY_LONG, daysBetween, shortDate, timeRange, todayStr, weekRange } from './dates';
import { FunPickSheet } from './FunPickSheet';
import { HiitSheet } from './HiitSheet';
import { DaySheet } from './DaySheet';
import { BobaCard } from './BobaViews';
import { BOBA_START, bobaMin, workoutDays } from './boba';
import { ItemSheet } from './ItemSheet';
import { canPlace, type Store } from './store';
import { KIND_LABEL, type Item } from './types';
import { Check, Sheet } from './ui';
import { Change, sortedWeighIns, WeighInSheet } from './WeightView';

// Prefer dropping onto an item (insert before it), else onto the day under the finger.
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  const items = hits.filter((h) => String(h.id).startsWith('item:'));
  if (items.length) return items;
  return hits.length ? hits : rectIntersection(args);
};

export function currentWeekIndex(start: string, weeks: number) {
  const w = Math.floor(daysBetween(start, todayStr()) / 7);
  return Math.min(Math.max(w, 0), weeks - 1);
}

export function WeekView({ store, toast, week, setWeek }: {
  store: Store; toast: (m: string) => void; week: number; setWeek: (w: number) => void;
}) {
  const { state } = store;
  const monday = addDays(state.startDate, week * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const today = todayStr();

  const byDate = useMemo(() => {
    const m = new Map<string, Item[]>();
    for (const it of state.items) {
      if (it.date < monday || it.date > days[6]) continue;
      (m.get(it.date) ?? m.set(it.date, []).get(it.date)!).push(it);
    }
    m.forEach((l) => l.sort((a, b) => a.order - b.order));
    return m;
  }, [state.items, monday]); // eslint-disable-line react-hooks/exhaustive-deps

  const weekItems = days.flatMap((d) => byDate.get(d) ?? []);
  const planned = weekItems.filter((i) => !i.optional || i.done);
  const done = weekItems.filter((i) => i.done).length;
  const cals = weekItems.reduce((n, i) => n + (i.calories ?? 0), 0);

  const [editing, setEditing] = useState<Item | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [picking, setPicking] = useState<Item | null>(null);
  const [hiit, setHiit] = useState<Item | null>(null);
  const [weekList, setWeekList] = useState(false);
  const [dragging, setDragging] = useState<Item | null>(null);
  const [weighing, setWeighing] = useState(false);
  const [dayMenu, setDayMenu] = useState<string | null>(null);
  const restDays = new Set(state.restDays ?? []);

  const weighIns = sortedWeighIns(state);
  const wi = weighIns.findIndex((x) => x.date === monday);
  const weighPill = wi >= 0 ? (
    <button className="weigh-pill" onClick={() => setWeighing(true)}>
      ⚖ {+weighIns[wi].value.toFixed(1)} lb {wi > 0 && <Change diff={weighIns[wi].value - weighIns[wi - 1].value} />}
    </button>
  ) : (
    <button className="weigh-pill todo" onClick={() => setWeighing(true)}>⚖ Log Monday weigh-in</button>
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor),
  );

  const onDragStart = (e: DragStartEvent) => {
    setDragging(state.items.find((i) => i.id === e.active.id) ?? null);
    navigator.vibrate?.(10);
  };
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const over = e.over?.id ? String(e.over.id) : null;
    const item = state.items.find((i) => i.id === e.active.id);
    if (!over || !item) return;
    let date: string, before: string | undefined;
    if (over.startsWith('item:')) {
      const target = state.items.find((i) => i.id === over.slice(5));
      if (!target || target.id === item.id) return;
      date = target.date; before = target.id;
    } else {
      date = over.slice(4);
    }
    const why = canPlace(item, date);
    if (why) { toast(why); return; }
    store.moveItem(item.id, date, before);
    if (date !== item.date) toast(`Moved ${item.title || 'fun pick'} to ${DAY_LONG[days.indexOf(date)]}`);
  };

  // Swipe left/right on the header to change weeks.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 40) setWeek(Math.min(Math.max(week + (dx < 0 ? 1 : -1), 0), state.weeks - 1));
  };

  const thisWeek = currentWeekIndex(state.startDate, state.weeks);

  return (
    <>
      <header className="week-head" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <button className="icon-btn" aria-label="Previous week" disabled={week === 0} onClick={() => setWeek(week - 1)}>‹</button>
        <button className="week-title" onClick={() => setWeekList(true)} aria-label="Choose a week">
          <span className="eyebrow">Week {week + 1} of {state.weeks}</span>
          <span className="range">{weekRange(monday)} ▾</span>
        </button>
        <button className="icon-btn" aria-label="Next week" disabled={week === state.weeks - 1} onClick={() => setWeek(week + 1)}>›</button>
      </header>

      <div className="week-meta">
        <div className="progress" aria-label={`${done} of ${planned.length} done`}>
          <div className="bar"><span style={{ width: `${planned.length ? (done / planned.length) * 100 : 0}%` }} /></div>
          <span>{done}/{planned.length} done{cals > 0 && <> · 🔥 {cals.toLocaleString()} cal</>}</span>
        </div>
        {week !== thisWeek && <button className="chip" onClick={() => setWeek(thisWeek)}>{today < state.startDate ? 'Week 1' : 'This week'}</button>}
      </div>

      <BobaCard store={store} monday={monday} />

      {weekItems.length === 0 && (
        <div className="empty-week">
          <p>Nothing planned this week yet.</p>
          <button className="btn primary" onClick={() => { store.fillWeek(monday); toast('Filled from your weekly template'); }}>
            Fill from weekly template
          </button>
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onDragStart}
        onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
        <div className="days">
          {days.map((d, i) => (
            <Day key={d} date={d} label={DAY_LONG[i]} isToday={d === today} items={byDate.get(d) ?? []}
              blocked={!!dragging && !!canPlace(dragging, d)} extra={i === 0 ? weighPill : undefined}
              rest={restDays.has(d)} onMenu={() => setDayMenu(d)}
              onAdd={() => setAdding(d)} onEdit={setEditing} onPick={setPicking} onHiit={setHiit}
              onToggle={(it) => {
                // Heads-up when this check-off reaches the boba minimum for the week.
                if (!it.done && !state.bobaOff && monday >= BOBA_START) {
                  const before = workoutDays(state, monday);
                  const after = before + (state.items.some((x) => x.done && x.date === it.date) ? 0 : 1);
                  if (before < bobaMin(state) && after >= bobaMin(state)) toast('🧋 Boba earned for next week!');
                }
                store.toggleDone(it.id);
              }} />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {dragging && <div className="item overlay"><ItemBody item={dragging} /></div>}
        </DragOverlay>
      </DndContext>

      {weekItems.length > 0 && (
        <p className="hint">Drag ⠿ to move a workout to another day. Tap a workout to see its details; tap Edit there to change it.</p>
      )}

      {editing && <ItemSheet store={store} toast={toast} item={editing} onClose={() => setEditing(null)}
        onHiit={(it) => { setEditing(null); setHiit(it); }} onPickFun={(it) => { setEditing(null); setPicking(it); }} />}
      {adding && <ItemSheet store={store} toast={toast} date={adding} onClose={() => setAdding(null)} />}
      {picking && <FunPickSheet store={store} current={picking.title} onClose={() => setPicking(null)}
        onPick={(title) => { store.updateItem(picking.id, { title }); setPicking(null); }} />}
      {hiit && <HiitSheet store={store} item={hiit} onClose={() => setHiit(null)} />}
      {dayMenu && <DaySheet store={store} toast={toast} date={dayMenu} onClose={() => setDayMenu(null)} />}
      {weighing && <WeighInSheet store={store} toast={toast} date={monday} onClose={() => setWeighing(false)} />}
      {weekList && <WeekList store={store} current={week} onClose={() => setWeekList(false)}
        onChoose={(w) => { setWeek(w); setWeekList(false); }} />}
    </>
  );
}

function Day({ date, label, isToday, items, blocked, extra, rest, onMenu, onAdd, onEdit, onPick, onHiit, onToggle }: {
  date: string; label: string; isToday: boolean; items: Item[]; blocked: boolean; extra?: ReactNode;
  rest: boolean; onMenu: () => void;
  onAdd: () => void; onEdit: (i: Item) => void; onPick: (i: Item) => void; onHiit: (i: Item) => void; onToggle: (i: Item) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: 'day:' + date });
  const sunday = label === 'Sunday';
  const restLook = rest || (sunday && items.length === 0);
  return (
    <section ref={setNodeRef} className={'day' + (isOver && !blocked ? ' over' : '') + (blocked ? ' blocked' : '') + (isToday ? ' today' : '') + (restLook ? ' rest' : '')}>
      <div className="day-head">
        <h3>{label} <span>{shortDate(date)}</span>{isToday && <em>Today</em>}{rest && <em className="rest-tag">🌙 Rest</em>}</h3>
        <div className="day-btns">
          <button className="icon-btn small" onClick={onMenu} aria-label={`${label} options`}>⋯</button>
          <button className="icon-btn small" onClick={onAdd} aria-label={`Add to ${label}`}>＋</button>
        </div>
      </div>
      {extra}
      {items.length === 0 && <p className="day-empty">{restLook ? '🌙 Rest day' : 'Nothing planned'}</p>}
      {items.map((it) => (
        <ItemRow key={it.id} item={it} onEdit={onEdit} onPick={onPick} onHiit={onHiit} onToggle={onToggle} />
      ))}
    </section>
  );
}

function ItemRow({ item, onEdit, onPick, onHiit, onToggle }: {
  item: Item; onEdit: (i: Item) => void; onPick: (i: Item) => void; onHiit: (i: Item) => void; onToggle: (i: Item) => void;
}) {
  const drag = useDraggable({ id: item.id, disabled: item.fixed });
  const drop = useDroppable({ id: 'item:' + item.id });
  const unpicked = item.kind === 'fun' && !item.title;
  return (
    <div ref={(n) => { drag.setNodeRef(n); drop.setNodeRef(n); }}
      className={`item k-${item.kind}` + (item.done ? ' done' : '') + (drag.isDragging ? ' ghost' : '') + (drop.isOver ? ' drop-before' : '')}>
      <Check checked={item.done} onChange={() => onToggle(item)} label={`Mark ${item.title || 'fun pick'} done`} />
      <div className="item-main">
        {unpicked ? (
          <button className="pick-btn" onClick={() => onPick(item)}>
            ＋ Choose a fun pick{item.optional && <small> (optional)</small>}
          </button>
        ) : (
          <button className="item-tap" onClick={() => onEdit(item)}><ItemBody item={item} /></button>
        )}
        {item.kind === 'hiit' && !item.done && (
          <button className="mini-link" onClick={() => onHiit(item)}>▶ Videos & 40/20 timer</button>
        )}
        {item.kind === 'fun' && item.title && !item.done && (
          <button className="mini-link" onClick={() => onPick(item)}>Change pick</button>
        )}
      </div>
      {item.fixed ? (
        <span className="handle locked" title="Fixed day" aria-label="Fixed to this day">🔒</span>
      ) : (
        <button className="handle" {...drag.listeners} {...drag.attributes} aria-label={`Drag ${item.title || 'fun pick'}`}>⠿</button>
      )}
    </div>
  );
}

function ItemBody({ item }: { item: Item }) {
  return (
    <>
      <span className="item-title"><i className="dot" />{item.title || 'Fun pick'}</span>
      <span className="item-sub">
        {(item.startTime || item.endTime) && <span className="item-when">{timeRange(item.startTime, item.endTime)} · </span>}
        {item.calories != null && <span className="item-when">{item.calories} cal · </span>}
        {!!item.exercises?.length && <span className="item-when">{item.exercises.filter((e) => e.done).length
          ? `${item.exercises.filter((e) => e.done).length}/${item.exercises.length}` : item.exercises.length} exercises · </span>}
        {KIND_LABEL[item.kind]}{item.optional && ' · optional'}{item.link && ' · link'}
        {item.notes && <> · {item.notes}</>}
      </span>
    </>
  );
}

function WeekList({ store, current, onClose, onChoose }: {
  store: Store; current: number; onClose: () => void; onChoose: (w: number) => void;
}) {
  const { state } = store;
  const rows = Array.from({ length: state.weeks }, (_, w) => {
    const mon = addDays(state.startDate, w * 7), sun = addDays(mon, 6);
    const its = state.items.filter((i) => i.date >= mon && i.date <= sun);
    return { w, mon, total: its.filter((i) => !i.optional || i.done).length, done: its.filter((i) => i.done).length, empty: its.length === 0 };
  });
  return (
    <Sheet title="Jump to a week" onClose={onClose}
      footer={<button className="btn" onClick={() => store.setWeeks(state.weeks + 4)}>Add 4 more weeks</button>}>
      <ul className="week-list">
        {rows.map((r) => (
          <li key={r.w}>
            <button className={r.w === current ? 'current' : ''} onClick={() => onChoose(r.w)}>
              <span>Week {r.w + 1}</span>
              <span className="muted">{weekRange(r.mon)}</span>
              <span className="count">{r.empty ? 'empty' : `${r.done}/${r.total}`}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
