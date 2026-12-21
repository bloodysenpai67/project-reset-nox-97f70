import React, { useState } from 'react';
import {
  BookOpen,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Check,
  Clock,
  CheckCircle2,
  PlusCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NoxCard, ProgressBar, EmptyState } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { ParticleEngine } from '../components/ui/ParticleEngine';
import {
  formatDisplayDate,
  formatDurationMinutes,
  formatTimerSeconds,
  getLastNDays,
  getLocalDateKey,
} from '../utils/date';

const SUBJECT_COLORS = ['#E63950', '#3B82F6', '#10B981', '#F59E0B', '#A855F7', '#06B6D4'];

export const Study: React.FC = () => {
  const {
    data,
    addSubject,
    deleteSubject,
    addChapter,
    toggleChapter,
    deleteChapter,
    studyTimer,
    setStudyPreset,
    setStudyMeta,
    startStudyTimer,
    pauseStudyTimer,
    resumeStudyTimer,
    resetStudyTimer,
    finishStudySessionEarly,
    logManualStudySession,
    deleteStudySession,
  } = useApp();

  const todayKey = getLocalDateKey();
  const last7 = getLastNDays(7, todayKey);

  const todayMinutes = data.studySessions
    .filter((s) => s.date === todayKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const weeklyMinutes = data.studySessions
    .filter((s) => last7.includes(s.date))
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const targetMinutes = data.settings.dailyStudyTargetMinutes;
  const targetPct = targetMinutes > 0 ? Math.min(100, Math.round((todayMinutes / targetMinutes) * 100)) : 0;

  // Add Subject modal
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [subName, setSubName] = useState('');
  const [subColor, setSubColor] = useState(SUBJECT_COLORS[0]);
  const [subTargetHours, setSubTargetHours] = useState('20');
  const [subError, setSubError] = useState('');

  // Manual Log modal
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manSubjectId, setManSubjectId] = useState('');
  const [manTopic, setManTopic] = useState('');
  const [manMinutes, setManMinutes] = useState('45');
  const [manError, setManError] = useState('');

  // Chapter input state per subject
  const [chapterDrafts, setChapterDrafts] = useState<Record<string, string>>({});

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) {
      setSubError('Please enter a subject name.');
      return;
    }
    const hrs = Number(subTargetHours);
    if (Number.isNaN(hrs) || hrs <= 0) {
      setSubError('Target hours must be greater than 0.');
      return;
    }
    addSubject(subName.trim(), subColor, hrs);
    setSubName('');
    setSubTargetHours('20');
    setSubError('');
    setSubjectModalOpen(false);
  };

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(manMinutes);
    if (Number.isNaN(mins) || mins < 1 || mins > 720) {
      setManError('Duration must be between 1 and 720 minutes.');
      return;
    }
    logManualStudySession(manSubjectId, manTopic, mins, todayKey);
    setManTopic('');
    setManMinutes('45');
    setManError('');
    setManualModalOpen(false);
  };

  const handleAddChapter = (subjectId: string) => {
    const title = (chapterDrafts[subjectId] || '').trim();
    if (!title) return;
    addChapter(subjectId, title);
    setChapterDrafts((prev) => ({ ...prev, [subjectId]: '' }));
  };

  const timerProgressPct =
    studyTimer.presetMinutes > 0
      ? Math.round(
          ((studyTimer.presetMinutes * 60 - studyTimer.remainingSeconds) /
            (studyTimer.presetMinutes * 60)) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="nox-panel rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Today's Study</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-[#F5F7FA]">
              {formatDurationMinutes(todayMinutes)}
            </span>
            <span className="text-xs text-[#E63950] font-semibold">{targetPct}% of target</span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={targetPct} />
          </div>
          <div className="mt-1.5 text-[11px] text-[#8B95A7]">
            Daily target: {formatDurationMinutes(targetMinutes)}
          </div>
        </div>

        <div className="nox-panel rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Weekly Study (7d)</div>
          <div className="mt-1.5 text-2xl font-bold text-[#F5F7FA]">
            {formatDurationMinutes(weeklyMinutes)}
          </div>
          <div className="mt-1.5 text-xs text-[#8B95A7]">
            Sessions last 7 days: {data.studySessions.filter((s) => last7.includes(s.date)).length}
          </div>
        </div>

        <div className="nox-panel rounded-xl p-4 flex flex-col justify-between">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Quick Actions</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSubjectModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B20D2D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#E63950]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Subject
            </button>
            <button
              type="button"
              onClick={() => setManualModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs font-medium text-[#F5F7FA] hover:border-[#E63950]/50"
            >
              <PlusCircle className="h-3.5 w-3.5 text-[#E63950]" /> Log Session
            </button>
          </div>
        </div>
      </div>

      {/* Focus Timer + Active Session Config */}
      <NoxCard
        title="Focus Timer"
        subtitle="Paused time is never counted toward your study statistics"
        icon={<Clock className="h-4 w-4" />}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="relative overflow-hidden lg:col-span-5 flex flex-col items-center justify-center rounded-xl border border-[#8B95A7]/15 bg-[#0D1220] p-6">
            {studyTimer.mode === 'running' && (
              <ParticleEngine
                mode="focus"
                interactive={false}
                className="absolute inset-0 z-0 opacity-60"
              />
            )}
            <div className="relative z-10 flex flex-col items-center w-full">
            <div className="flex gap-2 mb-4">
              {[25, 50, 90].map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={studyTimer.mode !== 'idle'}
                  onClick={() => setStudyPreset(m)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                    studyTimer.presetMinutes === m
                      ? 'border-[#E63950] bg-[#B20D2D]/25 text-[#F5F7FA]'
                      : 'border-[#8B95A7]/20 bg-[#111827] text-[#8B95A7] disabled:opacity-40'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>

            <div className="font-mono text-5xl sm:text-6xl font-bold tracking-tight text-[#F5F7FA]">
              {formatTimerSeconds(studyTimer.remainingSeconds)}
            </div>

            <div className="mt-2 text-xs text-[#8B95A7]">
              Active elapsed:{' '}
              <span className="font-mono text-[#F5F7FA]">
                {formatTimerSeconds(studyTimer.elapsedActiveSeconds)}
              </span>
              {studyTimer.mode === 'paused' && (
                <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  PAUSED
                </span>
              )}
            </div>

            <div className="w-full mt-4">
              <ProgressBar value={timerProgressPct} heightClass="h-1.5" />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 w-full">
              {studyTimer.mode === 'idle' && (
                <button
                  type="button"
                  onClick={startStudyTimer}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B20D2D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#E63950]"
                >
                  <Play className="h-4 w-4" /> Start Session
                </button>
              )}
              {studyTimer.mode === 'running' && (
                <button
                  type="button"
                  onClick={pauseStudyTimer}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <Pause className="h-4 w-4" /> Pause
                </button>
              )}
              {studyTimer.mode === 'paused' && (
                <button
                  type="button"
                  onClick={resumeStudyTimer}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Play className="h-4 w-4" /> Resume
                </button>
              )}
              {studyTimer.mode !== 'idle' && (
                <button
                  type="button"
                  onClick={finishStudySessionEarly}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <CheckCircle2 className="h-4 w-4" /> Finish & Log
                </button>
              )}
              <button
                type="button"
                onClick={resetStudyTimer}
                aria-label="Reset study timer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#8B95A7]/25 bg-[#111827] px-3.5 py-2.5 text-xs font-medium text-[#8B95A7] hover:text-[#F5F7FA]"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1.5">
                Subject
              </label>
              <select
                value={studyTimer.subjectId}
                onChange={(e) => setStudyMeta(e.target.value, studyTimer.topic)}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
              >
                <option value="">General Study</option>
                {data.subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1.5">
                Chapter / Topic
              </label>
              <input
                type="text"
                value={studyTimer.topic}
                onChange={(e) => setStudyMeta(studyTimer.subjectId, e.target.value)}
                placeholder="e.g., Linear Algebra - Eigenvalues"
                maxLength={120}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA] placeholder:text-[#8B95A7]/60 focus:border-[#E63950] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-[#8B95A7]/15 bg-[#0D1220]/70 p-4 text-xs text-[#8B95A7] leading-relaxed">
              <strong className="text-[#F5F7FA]">Focus Protocol:</strong> Place your phone out of reach, close unrelated tabs, and commit to one topic until the timer completes. If you pause, the timer stops counting study time immediately.
            </div>
          </div>
        </div>
      </NoxCard>

      {/* Subjects & Chapters */}
      <NoxCard
        title="Subjects & Chapters"
        subtitle="Organize your syllabus and track subject-wise progress"
        icon={<BookOpen className="h-4 w-4" />}
        action={
          <button
            type="button"
            onClick={() => setSubjectModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-1.5 text-xs font-medium text-[#F5F7FA] hover:border-[#E63950]/50"
          >
            <Plus className="h-3.5 w-3.5 text-[#E63950]" /> New Subject
          </button>
        }
      >
        {data.subjects.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="No subjects added yet"
            description="Add your subjects and chapters to track topic completion and subject-wise study hours."
            action={
              <button
                type="button"
                onClick={() => setSubjectModalOpen(true)}
                className="rounded-lg bg-[#B20D2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E63950]"
              >
                Add First Subject
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.subjects.map((sub) => {
              const loggedMins = data.studySessions
                .filter((s) => s.subjectId === sub.id)
                .reduce((sum, s) => sum + s.durationMinutes, 0);
              const targetMins = sub.targetHours * 60;
              const pct = targetMins > 0 ? Math.min(100, Math.round((loggedMins / targetMins) * 100)) : 0;
              const completedChaps = sub.chapters.filter((c) => c.completed).length;

              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-[#8B95A7]/20 bg-[#0D1220]/90 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#F5F7FA] truncate">
                          {sub.name}
                        </h3>
                        <p className="text-[11px] text-[#8B95A7]">
                          {formatDurationMinutes(loggedMins)} / {sub.targetHours}h •{' '}
                          {completedChaps}/{sub.chapters.length} chapters
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSubject(sub.id)}
                      aria-label={`Delete ${sub.name}`}
                      className="rounded-lg p-1.5 text-[#8B95A7] hover:bg-[#111827] hover:text-[#E63950]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <ProgressBar value={pct} heightClass="h-1.5" />

                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {sub.chapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[#111827] px-2.5 py-1.5 text-xs border border-[#8B95A7]/10"
                      >
                        <button
                          type="button"
                          onClick={() => toggleChapter(sub.id, ch.id)}
                          className="flex items-center gap-2 text-left min-w-0 flex-1"
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              ch.completed
                                ? 'border-[#E63950] bg-[#E63950] text-white'
                                : 'border-[#8B95A7]/40'
                            }`}
                          >
                            {ch.completed && <Check className="h-3 w-3" />}
                          </span>
                          <span
                            className={`truncate ${
                              ch.completed ? 'line-through text-[#8B95A7]' : 'text-[#F5F7FA]'
                            }`}
                          >
                            {ch.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteChapter(sub.id, ch.id)}
                          aria-label={`Delete chapter ${ch.title}`}
                          className="text-[#8B95A7] hover:text-[#E63950]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={chapterDrafts[sub.id] || ''}
                      onChange={(e) =>
                        setChapterDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddChapter(sub.id);
                        }
                      }}
                      placeholder="Add chapter or topic..."
                      className="flex-1 rounded-lg border border-[#8B95A7]/20 bg-[#111827] px-2.5 py-1.5 text-xs text-[#F5F7FA] placeholder:text-[#8B95A7]/60 focus:border-[#E63950] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddChapter(sub.id)}
                      className="rounded-lg border border-[#8B95A7]/25 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-[#F5F7FA] hover:border-[#E63950]/50"
                    >
                      Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </NoxCard>

      {/* Study History */}
      <NoxCard title="Study Session History" subtitle="Recent completed & logged sessions">
        {data.studySessions.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-5 w-5" />}
            title="No study sessions recorded yet"
            description="Start the focus timer or log a manual study block to build your study history."
          />
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {data.studySessions.slice(0, 30).map((ses) => (
              <div
                key={ses.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#8B95A7]/15 bg-[#0D1220] px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#F5F7FA] truncate">
                    {ses.subjectName} — <span className="font-normal text-[#8B95A7]">{ses.topic}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8B95A7]">
                    {formatDisplayDate(ses.date)} •{' '}
                    {ses.completedFull ? 'Completed full block' : 'Partial block'}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="rounded-lg bg-[#B20D2D]/20 border border-[#B20D2D]/40 px-2.5 py-1 font-mono font-semibold text-[#E63950]">
                    {formatDurationMinutes(ses.durationMinutes)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteStudySession(ses.id)}
                    aria-label="Delete study session"
                    className="text-[#8B95A7] hover:text-[#E63950]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </NoxCard>

      {/* Add Subject Modal */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title="Add Study Subject"
      >
        <form onSubmit={handleAddSubject} className="space-y-4">
          {subError && (
            <div className="rounded-lg bg-[#B20D2D]/20 border border-[#E63950]/40 px-3 py-2 text-xs text-[#E63950]">
              {subError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">Subject Name</label>
            <input
              type="text"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="e.g., Mathematics, Physics, System Design"
              maxLength={60}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">
              Target Hours (for syllabus goal)
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={subTargetHours}
              onChange={(e) => setSubTargetHours(e.target.value)}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1.5">Color Tag</label>
            <div className="flex gap-2">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSubColor(c)}
                  className={`h-7 w-7 rounded-full border-2 ${
                    subColor === c ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSubjectModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs text-[#8B95A7] hover:text-[#F5F7FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#B20D2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E63950]"
            >
              Add Subject
            </button>
          </div>
        </form>
      </Modal>

      {/* Manual Study Log Modal */}
      <Modal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        title="Log Study Session Manually"
      >
        <form onSubmit={handleManualLog} className="space-y-4">
          {manError && (
            <div className="rounded-lg bg-[#B20D2D]/20 border border-[#E63950]/40 px-3 py-2 text-xs text-[#E63950]">
              {manError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">Subject</label>
            <select
              value={manSubjectId}
              onChange={(e) => setManSubjectId(e.target.value)}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA]"
            >
              <option value="">General Study</option>
              {data.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">Topic</label>
            <input
              type="text"
              value={manTopic}
              onChange={(e) => setManTopic(e.target.value)}
              placeholder="What did you study?"
              maxLength={120}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8B95A7] mb-1">
              Duration (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={720}
              value={manMinutes}
              onChange={(e) => setManMinutes(e.target.value)}
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setManualModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs text-[#8B95A7] hover:text-[#F5F7FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#B20D2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E63950]"
            >
              Log Session
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
