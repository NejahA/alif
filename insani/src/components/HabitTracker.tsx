'use client';

import React, { useState } from 'react';
import { HabitItem } from '../types';
import { CheckCircle2, Circle, Flame, Plus, Sparkles, Heart, SunMedium, BookOpen } from 'lucide-react';

interface HabitTrackerProps {
  habits: HabitItem[];
  onToggleHabit: (id: string) => void;
  onAddHabit: (name: string, category: 'mindfulness' | 'kindness' | 'health' | 'growth') => void;
}

export const HabitTracker: React.FC<HabitTrackerProps> = ({
  habits,
  onToggleHabit,
  onAddHabit,
}) => {
  const [newHabitName, setNewHabitName] = useState('');
  const [newCategory, setNewCategory] = useState<'mindfulness' | 'kindness' | 'health' | 'growth'>('mindfulness');
  const [showAddForm, setShowAddForm] = useState(false);
  const [gratitudeText, setGratitudeText] = useState('');
  const [gratitudeLogs, setGratitudeLogs] = useState<string[]>([
    'Grateful for the morning sunlight and a warm cup of mint tea.',
    'Thankful for the stranger who smiled and held the door open.',
  ]);

  const completedCount = habits.filter((h) => h.completed).length;
  const progressPercent = habits.length > 0 ? Math.round((completedCount / habits.length) * 100) : 0;

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;
    onAddHabit(newHabitName.trim(), newCategory);
    setNewHabitName('');
    setShowAddForm(false);
  };

  const handleAddGratitude = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gratitudeText.trim()) return;
    setGratitudeLogs([gratitudeText.trim(), ...gratitudeLogs]);
    setGratitudeText('');
  };

  const categoryBadge = (cat: string) => {
    switch (cat) {
      case 'mindfulness':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'kindness':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'health':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  return (
    <div className="space-y-8">
      {/* Overview Progress Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-zinc-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <SunMedium className="w-5 h-5" />
            </span>
            <h3 className="text-xl font-bold text-zinc-900">Today's Nafs & Routine Harmony</h3>
          </div>
          <p className="text-sm text-zinc-500 max-w-lg">
            Gentle consistency over rigid perfection. Cultivating gratitude, compassionate deeds, and body-mind equilibrium.
          </p>
        </div>

        {/* Progress stat pill */}
        <div className="flex items-center gap-4 bg-zinc-50 px-6 py-4 rounded-2xl border border-zinc-100 shrink-0">
          <div className="relative flex items-center justify-center">
            <div className="text-center">
              <span className="text-2xl font-black text-emerald-700">{progressPercent}%</span>
            </div>
          </div>
          <div className="text-xs text-zinc-500">
            <p className="font-bold text-zinc-800 text-sm">{completedCount} of {habits.length} Complete</p>
            <p>Keep the positive momentum</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Habit Checklist (2 columns on large screens) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-bold text-zinc-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Daily Nourishment Rituals</span>
            </h4>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddForm ? 'Cancel' : 'Add Ritual'}</span>
            </button>
          </div>

          {/* Add Habit Inline Form */}
          {showAddForm && (
            <form onSubmit={handleAddHabit} className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 space-y-3">
              <input
                type="text"
                placeholder="E.g. Drink 2 cups of herbal tea, Send a prayer to someone..."
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 bg-white focus:outline-hidden focus:border-emerald-600"
              />
              <div className="flex items-center justify-between gap-3">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs bg-white text-zinc-700"
                >
                  <option value="mindfulness">Mindfulness & Meditation</option>
                  <option value="kindness">Kindness & Compassion</option>
                  <option value="health">Physical Health & Nutrition</option>
                  <option value="growth">Personal Growth</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition cursor-pointer"
                >
                  Save Habit
                </button>
              </div>
            </form>
          )}

          {/* Habits list */}
          <div className="space-y-2.5">
            {habits.map((habit) => (
              <div
                key={habit.id}
                onClick={() => onToggleHabit(habit.id)}
                className={`p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer ${
                  habit.completed
                    ? 'bg-emerald-50/50 border-emerald-200/80'
                    : 'bg-white hover:bg-zinc-50 border-zinc-200/80 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <button className="focus:outline-hidden">
                    {habit.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                    ) : (
                      <Circle className="w-5 h-5 text-zinc-300 hover:text-emerald-500" />
                    )}
                  </button>
                  <div>
                    <p className={`text-sm font-semibold transition-all ${
                      habit.completed ? 'line-through text-zinc-400' : 'text-zinc-800'
                    }`}>
                      {habit.name}
                    </p>
                    <span className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-md border mt-1 ${categoryBadge(habit.category)}`}>
                      {habit.category}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/60">
                  <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>{habit.streak}d streak</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Gratitude & Reflection Mini-Journal */}
        <div className="space-y-4">
          <h4 className="text-base font-bold text-zinc-800 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>Gratitude Diary (Shukr)</span>
          </h4>

          <div className="bg-white p-5 rounded-3xl border border-zinc-200/80 shadow-xs space-y-4">
            <form onSubmit={handleAddGratitude} className="space-y-2">
              <label className="text-xs font-semibold text-zinc-600">
                What filled your heart with peace today?
              </label>
              <textarea
                rows={2}
                placeholder="Record a blessing, a kindness received, or an inner realization..."
                value={gratitudeText}
                onChange={(e) => setGratitudeText(e.target.value)}
                className="w-full p-3 text-xs rounded-xl border border-zinc-200 focus:outline-hidden focus:border-emerald-600 resize-none text-zinc-800"
              />
              <button
                type="submit"
                className="w-full py-2 bg-zinc-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Heart className="w-3.5 h-3.5 fill-white/20" />
                <span>Save Gratitude Note</span>
              </button>
            </form>

            <div className="pt-2 border-t border-zinc-100 space-y-2.5 max-h-60 overflow-y-auto">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">Recent Reflections</span>
              {gratitudeLogs.map((log, idx) => (
                <div key={idx} className="p-3 bg-warmth-50/50 rounded-xl border border-amber-100 text-xs text-zinc-700 leading-relaxed italic">
                  "{log}"
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
