import React, { useState } from 'react';
import {
  CalendarClock,
  Plus,
  Edit3,
  Trash2,
  Check,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { RoutineItem } from '../types';
import { NoxCard, ProgressBar, EmptyState } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { formatTime12h, getLocalDateKey } from '../utils/date';

const ROUTINE_CATEGORIES: RoutineItem['category'][] = [
  'routine',
  'study',
  'health',
  'break',
  'review',
];

const CATEGORY_BADGES: Record<RoutineItem['category'], string> = {
  routine: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  study: 'bg-[#B20D2D]/20 text-[#E63950] border-[#B20D2D]/40',
  health: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  break: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  review: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
};

export const Routine: React.FC = () => {
  const {
    data,
    addRoutineItem,
    updateRoutineItem,
    deleteRoutineItem,
    toggleRoutineCompletion,
  } = useApp();

  const todayKey = getLocalDateKey();
  const completedIds = data.routineCompletions[todayKey] || [];
  const total = data.routineItems.length;
  const doneCount = data.routineItems.filter((r) => completedIds.includes(r.id)).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoutineItem | null>(null);
  const [time, setTime] = useState('07:00');
  const [endTime, setEndTime] = useState('08:00');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<RoutineItem['category']>('study');
  const [error, setError] = useState('');

  const openAdd = () => {
    setEditing(null);
    setTime('08:00');
    setEndTime('09:00');
    setTitle('');
    setDescription('');
    setCategory('study');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (item: RoutineItem) => {
    setEditing(item);
    setTime(item.time);
    setEndTime(item.endTime || '');
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Activity title is required.');
      return;
    }
    if (!time) {
      setError('Start time is required.');
      return;
    }

    const payload = {
      time,
      endTime: endTime || undefined,
      title: title.trim(),
      description: description.trim(),
      category,
    };

    if (editing) {
      updateRoutineItem(editing.id, payload);
    } else {
      addRoutineItem(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="nox-panel rounded-xl p-4 sm:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-[#8B95A7]">
                Daily Routine Progress
              </div>
              <div className="mt-1 text-xl font-bold text-[#F5F7FA]">
                {doneCount} / {total} blocks completed ({pct}%)
              </div>
            </div>
            <div className="text-right text-xs text-[#8B95A7]">
              <div>Wake: {formatTime12h(data.settings.wakeUpTime)}</div>
              <div>Sleep: {formatTime12h(data.settings.sleepTime)}</div>
            </div>
          </div>
          <div className="mt-3">
            <ProgressBar value={pct} />
          </div>
        </div>

        <div className="nox-panel rounded-xl p-4 flex flex-col justify-between">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Schedule Controls</div>
          <button
            type="button"
            onClick={openAdd}
            className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#B20D2D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E63950]"
          >
            <Plus className="h-4 w-4" /> Add Time Block
          </button>
        </div>
      </div>

      <NoxCard
        title="Daily Visual Timeline"
        subtitle="6:00 AM to 10:30 PM structured schedule — fully editable"
        icon={<CalendarClock className="h-4 w-4" />}
      >
        {data.routineItems.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-5 w-5" />}
            title="Your routine timeline is empty"
            description="Add time blocks to structure your day from wake-up to sleep."
            action={
              <button
                type="button"
                onClick={openAdd}
                className="rounded-lg bg-[#B20D2D] px-4 py-2 text-xs font-semibold text-white"
              >
                Add First Block
              </button>
            }
          />
        ) : (
          <div className="relative pl-5 sm:pl-6 space-y-4 before:absolute before:left-2 sm:before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-[#8B95A7]/25">
            {data.routineItems.map((item) => {
              const done = completedIds.includes(item.id);
              return (
                <div key={item.id} className="relative">
                  {/* Timeline node */}
                  <span
                    className={`absolute -left-[17px] sm:-left-[19px] top-4 h-3 w-3 rounded-full border-2 ${
                      done
                        ? 'border-[#E63950] bg-[#E63950]'
                        : 'border-[#8B95A7] bg-[#070A12]'
                    }`}
                  />

                  <div
                    className={`rounded-xl border p-4 transition-colors ${
                      done
                        ? 'border-[#B20D2D]/45 bg-[#B20D2D]/10'
                        : 'border-[#8B95A7]/15 bg-[#0D1220]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleRoutineCompletion(item.id, todayKey)}
                          aria-label={`Mark ${item.title} complete`}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            done
                              ? 'border-[#E63950] bg-[#E63950] text-white'
                              : 'border-[#8B95A7]/40 bg-[#111827]'
                          }`}
                        >
                          {done && <Check className="h-3.5 w-3.5" />}
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#E63950]">
                              {formatTime12h(item.time)}
                              {item.endTime ? ` – ${formatTime12h(item.endTime)}` : ''}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${
                                CATEGORY_BADGES[item.category]
                              }`}
                            >
                              {item.category}
                            </span>
                          </div>
                          <h3
                            className={`mt-1 text-sm font-semibold ${
                              done ? 'line-through text-[#8B95A7]' : 'text-[#F5F7FA]'
                            }`}
                          >
                            {item.title}
                          </h3>
                          {item.description && (
                            <p className="mt-1 text-xs text-[#8B95A7] leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.title}`}
                          className="rounded-lg p-2 text-[#8B95A7] hover:bg-[#111827] hover:text-[#F5F7FA]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRoutineItem(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded-lg p-2 text-[#8B95A7] hover:bg-[#111827] hover:text-[#E63950]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </NoxCard>

      {/* Add/Edit Routine Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Routine Block' : 'Add Routine Block'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-[#B20D2D]/20 border border-[#E63950]/40 px-3 py-2 text-xs text-[#E63950]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">Start Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-sm text-[#F5F7FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                End Time (optional)
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-sm text-[#F5F7FA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">Activity Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Deep Study Block"
              maxLength={80}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RoutineItem['category'])}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-sm text-[#F5F7FA]"
            >
              {ROUTINE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">
              Description / Notes
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              maxLength={220}
              placeholder="Brief details for this time block..."
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2 text-sm text-[#F5F7FA]"
            />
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
              {editing ? 'Save Changes' : 'Add Block'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
