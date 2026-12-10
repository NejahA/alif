import { useState, useEffect, useMemo } from 'react';
import { Flame, Plus, Trash2, Target, Zap, Trophy, Check } from 'lucide-react';

interface Habit {
  id: string;
  name: string;
  xpPerCheck: number;
  /** ISO dates (YYYY-MM-DD) on which this habit was completed. */
  completions: string[];
}

const ACCENT = '#f472b6';
const XP_PER_LEVEL = 100;
const DEFAULT_HABITS: Habit[] = [
  { id: 'h1', name: 'Morning workout', xpPerCheck: 20, completions: [] },
  { id: 'h2', name: 'Read 20 pages', xpPerCheck: 15, completions: [] },
  { id: 'h3', name: 'Drink 2L water', xpPerCheck: 10, completions: [] },
];

/** Local YYYY-MM-DD key so habit history stays timezone-stable. */
function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function lastNDays(n: number): Date[] {
  const out: Date[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(d);
  }
  return out;
}

/** Current consecutive-day streak ending today (or yesterday if today is empty). */
function currentStreak(completions: string[]): number {
  const set = new Set(completions);
  let streak = 0;
  const cursor = new Date();
  // Allow the streak to survive until the end of today even if unchecked yet.
  if (!set.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (set.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export default function HabitsTab() {
  const [habits, setHabits] = useState<Habit[]>(() => {
    const saved = localStorage.getItem('alif_habits');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return DEFAULT_HABITS;
  });
  const [newName, setNewName] = useState('');
  const [newXp, setNewXp] = useState('15');

  useEffect(() => {
    localStorage.setItem('alif_habits', JSON.stringify(habits));
  }, [habits]);

  const totalXp = useMemo(
    () => habits.reduce((sum, h) => sum + h.completions.length * h.xpPerCheck, 0),
    [habits],
  );
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const levelProgress = totalXp % XP_PER_LEVEL;
  const bestStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, currentStreak(h.completions)), 0),
    [habits],
  );

  const days = lastNDays(7);
  const today = dayKey(new Date());

  const toggle = (habitId: string, key: string) => {
    setHabits(habits.map(h => {
      if (h.id !== habitId) return h;
      const has = h.completions.includes(key);
      return {
        ...h,
        completions: has
          ? h.completions.filter(c => c !== key)
          : [...h.completions, key],
      };
    }));
  };

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setHabits([
      ...habits,
      { id: Date.now().toString(), name: newName.trim(), xpPerCheck: Math.max(1, Number(newXp) || 10), completions: [] },
    ]);
    setNewName('');
    setNewXp('15');
  };

  const removeHabit = (id: string) => setHabits(habits.filter(h => h.id !== id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="hero-banner">
        <h2>🔥 Habits & XP Progression</h2>
        <p>Build daily rituals, earn experience for every check-in, and level up your routines.</p>
      </div>

      {/* Gamification stats */}
      <div className="cards-grid">
        <div className="card">
          <span className="card-title"><Trophy size={13} style={{ verticalAlign: '-2px' }} /> Level</span>
          <span className="card-value" style={{ color: ACCENT }}>Lv. {level}</span>
        </div>
        <div className="card">
          <span className="card-title"><Zap size={13} style={{ verticalAlign: '-2px' }} /> Total XP</span>
          <span className="card-value" style={{ color: '#fbbf24' }}>{totalXp} XP</span>
        </div>
        <div className="card">
          <span className="card-title"><Target size={13} style={{ verticalAlign: '-2px' }} /> Active Habits</span>
          <span className="card-value">{habits.length}</span>
        </div>
        <div className="card">
          <span className="card-title"><Flame size={13} style={{ verticalAlign: '-2px' }} /> Best Streak</span>
          <span className="card-value" style={{ color: '#f87171' }}>{bestStreak} days</span>
        </div>
      </div>

      {/* Level progress bar */}
      <div className="interactive-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#94a3b8' }}>
          <span>Progress to Level {level + 1}</span>
          <span style={{ color: ACCENT }}>{levelProgress} / {XP_PER_LEVEL} XP</span>
        </div>
        <div style={{ height: '10px', background: 'rgba(255,255,255,0.06)', borderRadius: '6px', overflow: 'hidden' }}>
          <div style={{
            width: `${(levelProgress / XP_PER_LEVEL) * 100}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${ACCENT}, #a855f7)`,
            transition: 'width 0.3s ease',
          }} />
        </div>
      </div>

      {/* Add habit */}
      <form onSubmit={addHabit} className="interactive-panel" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: '10px' }}>
        <input
          className="greet-input"
          style={{ flex: 1, minWidth: '200px' }}
          placeholder="New habit (e.g. Meditate 10 min)"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <input
          type="number"
          min={1}
          className="greet-input"
          style={{ width: '110px', flex: 'none' }}
          placeholder="XP"
          value={newXp}
          onChange={(e) => setNewXp(e.target.value)}
        />
        <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Plus size={16} /> Add Habit
        </button>
      </form>

      {/* Habit list with 7-day grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {habits.length === 0 && (
          <div style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>No habits yet. Add one above.</div>
        )}
        {habits.map(habit => {
          const streak = currentStreak(habit.completions);
          return (
            <div key={habit.id} className="interactive-panel" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', gap: '16px', flexWrap: 'wrap' }}>
              <div style={{ minWidth: '180px' }}>
                <div style={{ fontWeight: 600, color: '#f1f5f9', fontSize: '14px' }}>{habit.name}</div>
                <div style={{ display: 'flex', gap: '10px', marginTop: '4px', fontSize: '11px' }}>
                  <span style={{ color: '#fbbf24' }}>{habit.xpPerCheck} XP / check</span>
                  <span style={{ color: streak > 0 ? '#f87171' : '#64748b', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                    <Flame size={12} /> {streak} day streak
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {days.map(d => {
                    const key = dayKey(d);
                    const done = habit.completions.includes(key);
                    return (
                      <button
                        key={key}
                        onClick={() => toggle(habit.id, key)}
                        title={key}
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: done ? `1px solid ${ACCENT}` : '1px solid rgba(255,255,255,0.1)',
                          background: done ? 'rgba(244, 114, 182, 0.2)' : 'rgba(11, 15, 25, 0.6)',
                          color: done ? ACCENT : '#475569',
                          outline: key === today ? `1px solid ${ACCENT}66` : 'none',
                        }}
                      >
                        <Check size={14} style={{ opacity: done ? 1 : 0.25 }} />
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => removeHabit(habit.id)}
                  style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
