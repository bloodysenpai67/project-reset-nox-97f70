import React, { useMemo, useState } from 'react';
import {
  NotebookPen,
  Plus,
  Search,
  Edit3,
  Trash2,
  Lock,
  BatteryCharging,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { JournalEntry, MoodType } from '../types';
import { NoxCard, EmptyState } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { formatDisplayDate, getLocalDateKey } from '../utils/date';

const MOODS: MoodType[] = [
  'Focused',
  'Calm',
  'Motivated',
  'Neutral',
  'Tired',
  'Stressed',
  'Distracted',
];

export const Journal: React.FC = () => {
  const { data, addJournalEntry, updateJournalEntry, deleteJournalEntry } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterMood, setFilterMood] = useState<string>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);

  const [date, setDate] = useState(getLocalDateKey());
  const [mood, setMood] = useState<MoodType>('Focused');
  const [energyLevel, setEnergyLevel] = useState(7);
  const [trigger, setTrigger] = useState('');
  const [whatHappened, setWhatHappened] = useState('');
  const [howResponded, setHowResponded] = useState('');
  const [improvement, setImprovement] = useState('');
  const [error, setError] = useState('');

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.journalEntries.filter((entry) => {
      if (filterDate && entry.date !== filterDate) return false;
      if (filterMood !== 'ALL' && entry.mood !== filterMood) return false;
      if (q) {
        const haystack = [
          entry.trigger,
          entry.whatHappened,
          entry.howResponded,
          entry.improvement,
          entry.mood,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [data.journalEntries, searchQuery, filterDate, filterMood]);

  const openNew = () => {
    setEditing(null);
    setDate(getLocalDateKey());
    setMood('Focused');
    setEnergyLevel(7);
    setTrigger('');
    setWhatHappened('');
    setHowResponded('');
    setImprovement('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setDate(entry.date);
    setMood(entry.mood);
    setEnergyLevel(entry.energyLevel);
    setTrigger(entry.trigger);
    setWhatHappened(entry.whatHappened);
    setHowResponded(entry.howResponded);
    setImprovement(entry.improvement);
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatHappened.trim() && !trigger.trim()) {
      setError('Please enter at least what happened or the trigger/distraction.');
      return;
    }

    const payload = {
      date: date || getLocalDateKey(),
      mood,
      energyLevel: Math.max(1, Math.min(10, energyLevel)),
      trigger: trigger.trim(),
      whatHappened: whatHappened.trim(),
      howResponded: howResponded.trim(),
      improvement: improvement.trim(),
    };

    if (editing) {
      updateJournalEntry(editing.id, payload);
    } else {
      addJournalEntry(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Privacy Note */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#8B95A7]/20 bg-[#111827]/90 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D1220] border border-[#8B95A7]/25 text-[#E63950]">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-[#F5F7FA]">
              Private Journal & Trigger Tracker
            </h1>
            <p className="mt-0.5 text-xs text-[#8B95A7]">
              100% local & private. Entries are stored only in your browser’s IndexedDB and never leave your device.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#B20D2D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E63950] shrink-0"
        >
          <Plus className="h-4 w-4" /> New Entry
        </button>
      </div>

      {/* Search & Filters */}
      <NoxCard title="Filter & Search" subtitle={`${filteredEntries.length} matching entries`}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8B95A7]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search triggers, notes..."
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] pl-9 pr-3 py-2 text-xs text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
            />
          </div>

          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            aria-label="Filter by date"
            className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs text-[#F5F7FA]"
          />

          <div className="flex gap-2">
            <select
              value={filterMood}
              onChange={(e) => setFilterMood(e.target.value)}
              aria-label="Filter by mood"
              className="flex-1 rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs text-[#F5F7FA]"
            >
              <option value="ALL">All Moods</option>
              {MOODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            {(searchQuery || filterDate || filterMood !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setFilterDate('');
                  setFilterMood('ALL');
                }}
                className="rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs text-[#8B95A7] hover:text-[#F5F7FA]"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </NoxCard>

      {/* Entries List */}
      {filteredEntries.length === 0 ? (
        <EmptyState
          icon={<NotebookPen className="h-5 w-5" />}
          title={data.journalEntries.length === 0 ? 'No journal entries yet' : 'No matching entries'}
          description={
            data.journalEntries.length === 0
              ? 'Log your mood, energy, triggers, and reflections to understand your behavioral patterns.'
              : 'Try clearing or adjusting your search and filter criteria.'
          }
          action={
            data.journalEntries.length === 0 ? (
              <button
                type="button"
                onClick={openNew}
                className="rounded-lg bg-[#B20D2D] px-4 py-2 text-xs font-semibold text-white"
              >
                Write First Entry
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry) => (
            <article
              key={entry.id}
              className="nox-panel rounded-xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#F5F7FA]">
                    {formatDisplayDate(entry.date)}
                  </span>
                  <span className="text-[11px] text-[#8B95A7]">
                    {new Date(entry.createdAt).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span className="rounded-full border border-[#B20D2D]/40 bg-[#B20D2D]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#E63950]">
                    {entry.mood}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#8B95A7]/20 bg-[#0D1220] px-2.5 py-0.5 text-[11px] text-[#8B95A7]">
                    <BatteryCharging className="h-3 w-3 text-emerald-400" />
                    Energy {entry.energyLevel}/10
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    aria-label="Edit journal entry"
                    className="rounded-lg p-1.5 text-[#8B95A7] hover:bg-[#0D1220] hover:text-[#F5F7FA]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteJournalEntry(entry.id)}
                    aria-label="Delete journal entry"
                    className="rounded-lg p-1.5 text-[#8B95A7] hover:bg-[#0D1220] hover:text-[#E63950]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {entry.trigger && (
                  <div className="rounded-lg bg-[#0D1220] p-3 border border-[#8B95A7]/10">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#E63950]">
                      Trigger / Distraction
                    </div>
                    <p className="mt-1 text-[#F5F7FA] leading-relaxed">{entry.trigger}</p>
                  </div>
                )}
                {entry.whatHappened && (
                  <div className="rounded-lg bg-[#0D1220] p-3 border border-[#8B95A7]/10">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A7]">
                      What Happened
                    </div>
                    <p className="mt-1 text-[#F5F7FA] leading-relaxed">{entry.whatHappened}</p>
                  </div>
                )}
                {entry.howResponded && (
                  <div className="rounded-lg bg-[#0D1220] p-3 border border-[#8B95A7]/10">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A7]">
                      How I Responded
                    </div>
                    <p className="mt-1 text-[#F5F7FA] leading-relaxed">{entry.howResponded}</p>
                  </div>
                )}
                {entry.improvement && (
                  <div className="rounded-lg bg-[#0D1220] p-3 border border-[#8B95A7]/10">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                      What Could Be Improved
                    </div>
                    <p className="mt-1 text-[#F5F7FA] leading-relaxed">{entry.improvement}</p>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Journal Entry' : 'New Journal Entry'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-[#B20D2D]/20 border border-[#E63950]/40 px-3 py-2 text-xs text-[#E63950]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs text-[#F5F7FA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">Mood</label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as MoodType)}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs text-[#F5F7FA]"
              >
                {MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                Energy Level ({energyLevel}/10)
              </label>
              <input
                type="range"
                min={1}
                max={10}
                value={energyLevel}
                onChange={(e) => setEnergyLevel(Number(e.target.value))}
                className="w-full accent-[#E63950] mt-1.5"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">
              Trigger or Distraction
            </label>
            <input
              type="text"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              placeholder="What triggered the distraction or shift in focus?"
              maxLength={160}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2 text-xs text-[#F5F7FA]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">
              What Happened
            </label>
            <textarea
              value={whatHappened}
              onChange={(e) => setWhatHappened(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="Describe the situation objectively..."
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2 text-xs text-[#F5F7FA]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">
              How You Responded
            </label>
            <textarea
              value={howResponded}
              onChange={(e) => setHowResponded(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="What action did you take?"
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2 text-xs text-[#F5F7FA]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">
              What Could Be Improved
            </label>
            <textarea
              value={improvement}
              onChange={(e) => setImprovement(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="One practical adjustment for next time..."
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2 text-xs text-[#F5F7FA]"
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
              {editing ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
