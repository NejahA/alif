import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, ChevronLeft, ChevronRight, CalendarDays, Clock } from 'lucide-react';

interface Event {
  id: string;
  title: string;
  /** ISO date (YYYY-MM-DD) the event falls on. */
  date: string;
  time: string;
  color: string;
}

const ACCENT = '#22d3ee';
const EVENT_COLORS = ['#22d3ee', '#f472b6', '#a3e635', '#fb923c', '#a855f7'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function dayKey(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function CalendarTab() {
  const [events, setEvents] = useState<Event[]>(() => {
    const saved = localStorage.getItem('alif_events');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return [];
  });
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(dayKey(today.getFullYear(), today.getMonth(), today.getDate()));
  const [form, setForm] = useState({ title: '', time: '09:00' });

  useEffect(() => {
    localStorage.setItem('alif_events', JSON.stringify(events));
  }, [events]);

  const todayKey = dayKey(today.getFullYear(), today.getMonth(), today.getDate());

  /** 6x7 grid covering the visible month, including leading/trailing days. */
  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = first.getDay();
    const out: { key: string; day: number; inMonth: boolean }[] = [];
    const gridStart = new Date(viewYear, viewMonth, 1 - startOffset);
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      out.push({
        key: dayKey(d.getFullYear(), d.getMonth(), d.getDate()),
        day: d.getDate(),
        inMonth: d.getMonth() === viewMonth,
      });
    }
    return out;
  }, [viewYear, viewMonth]);

  const eventsByDay = useMemo(() => {
    const map: Record<string, Event[]> = {};
    for (const ev of events) (map[ev.date] ??= []).push(ev);
    return map;
  }, [events]);

  const selectedEvents = (eventsByDay[selectedDate] ?? [])
    .slice()
    .sort((a, b) => a.time.localeCompare(b.time));

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setEvents([
      ...events,
      {
        id: Date.now().toString(),
        title: form.title.trim(),
        date: selectedDate,
        time: form.time || '09:00',
        color: EVENT_COLORS[events.length % EVENT_COLORS.length],
      },
    ]);
    setForm({ title: '', time: '09:00' });
  };

  const removeEvent = (id: string) => setEvents(events.filter(ev => ev.id !== id));

  const upcoming = useMemo(
    () => events.filter(ev => ev.date >= todayKey).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5),
    [events, todayKey],
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="hero-banner">
        <h2>🗓️ Calendar & Agenda</h2>
        <p>Plan your month, schedule events, and keep an eye on what's coming next.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
        {/* Month grid */}
        <div className="interactive-panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button onClick={() => shiftMonth(-1)} style={navBtnStyle}><ChevronLeft size={18} /></button>
            <div style={{ fontSize: '16px', fontWeight: 700, color: '#f1f5f9' }}>
              {MONTHS[viewMonth]} {viewYear}
            </div>
            <button onClick={() => shiftMonth(1)} style={navBtnStyle}><ChevronRight size={18} /></button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginTop: '8px' }}>
            {WEEKDAYS.map(w => (
              <div key={w} style={{ textAlign: 'center', fontSize: '11px', color: '#64748b', fontWeight: 600, padding: '4px 0' }}>{w}</div>
            ))}
            {cells.map(cell => {
              const dayEvents = eventsByDay[cell.key] ?? [];
              const isSelected = cell.key === selectedDate;
              const isToday = cell.key === todayKey;
              return (
                <button
                  key={cell.key}
                  onClick={() => setSelectedDate(cell.key)}
                  style={{
                    position: 'relative',
                    height: '54px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    padding: '6px',
                    border: isSelected ? `1px solid ${ACCENT}` : '1px solid rgba(255,255,255,0.06)',
                    background: isSelected ? 'rgba(34, 211, 238, 0.12)' : 'rgba(11, 15, 25, 0.4)',
                    opacity: cell.inMonth ? 1 : 0.35,
                  }}
                >
                  <span style={{ fontSize: '12px', color: isToday ? ACCENT : '#cbd5e1', fontWeight: isToday ? 700 : 500 }}>
                    {cell.day}
                  </span>
                  <div style={{ display: 'flex', gap: '3px', marginTop: '4px', flexWrap: 'wrap' }}>
                    {dayEvents.slice(0, 4).map(ev => (
                      <span key={ev.id} style={{ width: '6px', height: '6px', borderRadius: '50%', background: ev.color }} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Day detail + add */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="interactive-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: ACCENT, fontWeight: 600, fontSize: '14px' }}>
              <CalendarDays size={16} /> {selectedDate}
            </div>

            <form onSubmit={addEvent} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                className="greet-input"
                placeholder="Event title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="time"
                  className="greet-input"
                  style={{ flex: 1 }}
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                />
                <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Plus size={16} /> Add
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {selectedEvents.length === 0 ? (
                <div style={{ fontSize: '13px', color: '#64748b', padding: '8px 0' }}>No events on this day.</div>
              ) : selectedEvents.map(ev => (
                <div key={ev.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(11,15,25,0.5)', borderRadius: '8px', borderLeft: `3px solid ${ev.color}` }}>
                  <div>
                    <div style={{ fontSize: '13px', color: '#f1f5f9', fontWeight: 500 }}>{ev.title}</div>
                    <div style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={11} /> {ev.time}
                    </div>
                  </div>
                  <button onClick={() => removeEvent(ev.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="interactive-panel">
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Upcoming</div>
            {upcoming.length === 0 ? (
              <div style={{ fontSize: '13px', color: '#64748b' }}>Nothing scheduled ahead.</div>
            ) : upcoming.map(ev => (
              <div key={ev.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#f1f5f9' }}>{ev.title}</span>
                <span style={{ color: '#64748b' }}>{ev.date} · {ev.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '8px',
  width: '34px',
  height: '34px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#94a3b8',
  cursor: 'pointer',
};
