import React, { useState } from 'react';
import {
  CheckSquare,
  Plus,
  Edit3,
  Trash2,
  Check,
  Flame,
  Calendar,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Habit } from '../types';
import { NoxCard, ProgressBar, EmptyState } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import {
  calculateCurrentStreak,
  calculateHabitStreak,
  calculateLongestStreak,
  formatDisplayDate,
  formatShortDay,
  getCurrentWeekDays,
  getLastNDays,
  getLocalDateKey,
} from '../utils/date';

const CATEGORIES: Habit['category'][] = ['discipline', 'study', 'health', 'mindfulness'];

export const Habits: React.FC = () => {
  const { data, addHabit, updateHabit, deleteHabit, toggleHabitCompletion } = useApp();
  const todayKey = getLocalDateKey();
  const weekDays = getCurrentWeekDays();
  const last14Days = getLastNDays(14, todayKey).reverse();

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Habit['category']>('discipline');
  const [targetTime, setTargetTime] = useState('');
  const [error, setError] = useState('');

  const selectedDoneIds = data.habitCompletions[selectedDate] || [];
  const totalHabits = data.habits.length;
  const completedCount = data.habits.filter((h) => selectedDoneIds.includes(h.id)).length;
  const completionPct = totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;

  const currentStreak = calculateCurrentStreak(data.habitCompletions, totalHabits, todayKey);
  const longestStreak = calculateLongestStreak(data.habitCompletions);

  const openCreateModal = () => {
    setEditingHabit(null);
    setTitle('');
    setCategory('discipline');
    setTargetTime('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (h: Habit) => {
    setEditingHabit(h);
    setTitle(h.title);
    setCategory(h.category);
    setTargetTime(h.targetTime || '');
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Habit title is required.');
      return;
    }
    if (editingHabit) {
      updateHabit(editingHabit.id, {
        title: title.trim(),
        category,
        targetTime: targetTime.trim() || undefined,
      });
    } else {
      addHabit(title.trim(), category, targetTime.trim() || undefined);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="nox-panel rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">
            {selectedDate === todayKey ? "Today's Completion" : formatDisplayDate(selectedDate)}
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-[#F5F7FA]">{completionPct}%</span>
            <span className="text-xs text-[#8B95A7]">
              {completedCount} / {totalHabits} habits
            </span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={completionPct} />
          </div>
        </div>

        <div className="nox-panel rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Current Streak</div>
          <div className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#F5F7FA]">
            <Flame className="h-5 w-5 text-[#E63950]" />
            <span>{currentStreak} days</span>
          </div>
          <div className="mt-1 text-xs text-[#8B95A7]">Longest streak: {longestStreak} days</div>
        </div>

        <div className="nox-panel rounded-xl p-4 flex flex-col justify-between">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Habit Controls</div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B20D2D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E63950]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Custom Habit
            </button>
          </div>
        </div>
      </div>

      {/* Weekly Calendar Strip */}
      <NoxCard
        title="Weekly Calendar"
        subtitle="Select any day to inspect or update habit completions"
        icon={<Calendar className="h-4 w-4" />}
      >
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((dayKey) => {
            const done = (data.habitCompletions[dayKey] || []).length;
            const pct = totalHabits > 0 ? Math.round((done / totalHabits) * 100) : 0;
            const isSelected = dayKey === selectedDate;
            const isToday = dayKey === todayKey;

            return (
              <button
                key={dayKey}
                type="button"
                onClick={() => setSelectedDate(dayKey)}
                className={`flex flex-col items-center rounded-xl border p-2.5 transition-colors ${
                  isSelected
                    ? 'border-[#E63950] bg-[#B20D2D]/20 text-[#F5F7FA]'
                    : 'border-[#8B95A7]/15 bg-[#0D1220] text-[#8B95A7] hover:border-[#8B95A7]/35'
                }`}
              >
                <span className="text-[11px] font-medium">{formatShortDay(dayKey)}</span>
                <span className="mt-0.5 text-sm font-bold text-[#F5F7FA]">
                  {dayKey.split('-')[2]}
                </span>
                <span
                  className={`mt-1 text-[10px] font-semibold ${
                    pct >= 80 ? 'text-emerald-400' : pct > 0 ? 'text-[#E63950]' : 'text-[#8B95A7]'
                  }`}
                >
                  {pct}%
                </span>
                {isToday && (
                  <span className="mt-0.5 h-1 w-4 rounded-full bg-[#E63950]" />
                )}
              </button>
            );
          })}
        </div>
      </NoxCard>

      {/* Habit List */}
      <NoxCard
        title={`Habits — ${selectedDate === todayKey ? 'Today' : formatDisplayDate(selectedDate)}`}
        subtitle="All default and custom habits can be edited or removed"
        icon={<CheckSquare className="h-4 w-4" />}
      >
        {data.habits.length === 0 ? (
          <EmptyState
            icon={<CheckSquare className="h-5 w-5" />}
            title="No habits configured"
            description="Add daily habits to build consistency and track your streaks."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="rounded-lg bg-[#B20D2D] px-4 py-2 text-xs font-semibold text-white"
              >
                Add Habit
              </button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {data.habits.map((habit) => {
              const done = selectedDoneIds.includes(habit.id);
              const hStreak = calculateHabitStreak(habit.id, data.habitCompletions, todayKey);
              return (
                <div
                  key={habit.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    done
                      ? 'border-[#B20D2D]/45 bg-[#B20D2D]/12'
                      : 'border-[#8B95A7]/15 bg-[#0D1220]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleHabitCompletion(habit.id, selectedDate)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        done
                          ? 'border-[#E63950] bg-[#E63950] text-white'
                          : 'border-[#8B95A7]/40 bg-[#111827]'
                      }`}
                    >
                      {done && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          done ? 'line-through text-[#8B95A7]' : 'text-[#F5F7FA]'
                        }`}
                      >
                        {habit.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#8B95A7]">
                        <span className="capitalize rounded bg-[#111827] px-1.5 py-0.5 border border-[#8B95A7]/15">
                          {habit.category}
                        </span>
                        {habit.targetTime && <span>Target: {habit.targetTime}</span>}
                        <span className="inline-flex items-center gap-1 text-[#E63950]">
                          <Flame className="h-3 w-3" /> {hStreak}d streak
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(habit)}
                      aria-label={`Edit ${habit.title}`}
                      className="rounded-lg p-2 text-[#8B95A7] hover:bg-[#111827] hover:text-[#F5F7FA]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHabit(habit.id)}
                      aria-label={`Delete ${habit.title}`}
                      className="rounded-lg p-2 text-[#8B95A7] hover:bg-[#111827] hover:text-[#E63950]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </NoxCard>

      {/* Historical Habit Records */}
      <NoxCard title="Historical Habit Records (14 Days)" subtitle="Daily completion history">
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {last14Days.map((dayKey) => {
            const count = (data.habitCompletions[dayKey] || []).length;
            const pct = totalHabits > 0 ? Math.round((count / totalHabits) * 100) : 0;
            return (
              <button
                key={dayKey}
                type="button"
                onClick={() => setSelectedDate(dayKey)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  selectedDate === dayKey
                    ? 'border-[#E63950] bg-[#B20D2D]/15'
                    : 'border-[#8B95A7]/15 bg-[#0D1220] hover:border-[#8B95A7]/30'
                }`}
              >
                <div className="text-[11px] text-[#8B95A7]">{formatDisplayDate(dayKey)}</div>
                <div className="mt-1 text-sm font-bold text-[#F5F7FA]">{pct}%</div>
                <div className="text-[10px] text-[#8B95A7]">
                  {count}/{totalHabits} done
                </div>
              </button>
            );
          })}
        </div>
      </NoxCard>

      {/* Add/Edit Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingHabit ? 'Edit Habit' : 'Add Custom Habit'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-[#B20D2D]/20 border border-[#E63950]/40 px-3 py-2 text-xs text-[#E63950]">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">Habit Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Read 20 pages before sleep"
              maxLength={80}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Habit['category'])}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-sm text-[#F5F7FA]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                Target Time (optional)
              </label>
              <input
                type="time"
                value={targetTime}
                onChange={(e) => setTargetTime(e.target.value)}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-sm text-[#F5F7FA]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs text-[#8B95A7] hover:text-[#F5F7FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#B20D2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E63950]"
            >
              {editingHabit ? 'Save Changes' : 'Add Habit'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
