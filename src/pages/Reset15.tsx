import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Play,
  Pause,
  RotateCcw,
  Check,
  Wind,
  CheckCircle2,
  HeartHandshake,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NoxCard, ProgressBar } from '../components/ui/Card';
import { ParticleEngine } from '../components/ui/ParticleEngine';
import { formatDisplayDate, formatTimerSeconds } from '../utils/date';

const PROTOCOL_STEPS = [
  {
    step: 1,
    title: 'Stop and acknowledge the feeling',
    detail: 'Notice the urge or distraction without judging yourself. It is a temporary wave, not a command.',
  },
  {
    step: 2,
    title: 'Take a few slow breaths',
    detail: 'Follow the breathing circle: inhale steadily for 4 seconds, exhale slowly for 4 seconds.',
  },
  {
    step: 3,
    title: 'Move away from the immediate trigger',
    detail: 'Put down the device, close the tab, or step out of the room for a moment.',
  },
  {
    step: 4,
    title: 'Drink water or change environment',
    detail: 'Drink a glass of water and shift to a brighter or more open space.',
  },
  {
    step: 5,
    title: 'Take a short walk or do light movement',
    detail: 'Stretch your shoulders, walk around, or do 10–15 slow squats to reset your nervous system.',
  },
  {
    step: 6,
    title: 'Choose a useful next activity',
    detail: 'Pick one small, constructive action: 10 minutes of reading, tidying your desk, or a study block.',
  },
  {
    step: 7,
    title: 'Reflect briefly on what helped',
    detail: 'Note what triggered the moment and what helped you regain clarity.',
  },
];

export const Reset15: React.FC = () => {
  const {
    data,
    reset15Timer,
    startReset15,
    pauseReset15,
    resumeReset15,
    resetReset15,
    completeReset15,
  } = useApp();

  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [triggerNote, setTriggerNote] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [reflection, setReflection] = useState('');
  const [breathPhase, setBreathPhase] = useState<'Inhale slowly' | 'Exhale gently'>('Inhale slowly');

  useEffect(() => {
    const id = window.setInterval(() => {
      setBreathPhase((p) => (p === 'Inhale slowly' ? 'Exhale gently' : 'Inhale slowly'));
    }, 4000);
    return () => window.clearInterval(id);
  }, []);

  const toggleStep = (stepNum: number) => {
    setCheckedSteps((prev) =>
      prev.includes(stepNum) ? prev.filter((s) => s !== stepNum) : [...prev, stepNum]
    );
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    completeReset15(triggerNote, nextAction, reflection);
    setTriggerNote('');
    setNextAction('');
    setReflection('');
    setCheckedSteps([]);
  };

  const totalSec = 15 * 60;
  const pct = Math.round(((totalSec - reset15Timer.remainingSeconds) / totalSec) * 100);

  return (
    <div className="space-y-6">
      {/* Calm Header Banner */}
      <div className="rounded-xl border border-emerald-500/25 bg-gradient-to-r from-[#0D1220] via-[#111827] to-[#0D1220] p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-[#F5F7FA]">
              RESET-15 — Urge & Distraction Reset Protocol
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#8B95A7]">
              Urges and distractions are normal human signals, not personal failures. Give yourself 15 calm minutes to create space between the impulse and your next choice.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Breathing Circle & 15-Minute Countdown */}
        <div className="lg:col-span-5 space-y-5">
          <NoxCard
            title="15-Minute Reset Timer"
            subtitle="Breathe and let the wave pass"
            icon={<Wind className="h-4 w-4" />}
            className="relative overflow-hidden"
          >
            <ParticleEngine
              mode="reset15"
              interactive={true}
              className="absolute inset-0 z-0 opacity-60"
            />
            <div className="relative z-10 flex flex-col items-center py-4">
              {/* Breathing Circle */}
              <div className="relative flex h-44 w-44 items-center justify-center">
                <div
                  className={`absolute inset-0 rounded-full bg-emerald-500/15 border border-emerald-400/35 ${
                    reset15Timer.mode === 'running' ? 'animate-nox-breathe' : ''
                  }`}
                />
                <div className="relative z-10 flex flex-col items-center text-center">
                  <div className="font-mono text-4xl font-bold text-[#F5F7FA]">
                    {formatTimerSeconds(reset15Timer.remainingSeconds)}
                  </div>
                  <div className="mt-1.5 text-xs font-medium text-emerald-300">
                    {reset15Timer.mode === 'completed'
                      ? '15 minutes complete'
                      : breathPhase}
                  </div>
                </div>
              </div>

              <div className="w-full mt-5">
                <ProgressBar
                  value={pct}
                  colorClass="bg-gradient-to-r from-emerald-600 to-teal-400"
                  heightClass="h-1.5"
                />
              </div>

              <div className="mt-5 flex flex-wrap justify-center gap-2.5 w-full">
                {reset15Timer.mode === 'idle' && (
                  <button
                    type="button"
                    onClick={startReset15}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Play className="h-4 w-4" /> Start 15m Reset
                  </button>
                )}
                {reset15Timer.mode === 'running' && (
                  <button
                    type="button"
                    onClick={pauseReset15}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-500"
                  >
                    <Pause className="h-4 w-4" /> Pause
                  </button>
                )}
                {reset15Timer.mode === 'paused' && (
                  <button
                    type="button"
                    onClick={resumeReset15}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Play className="h-4 w-4" /> Resume
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    resetReset15();
                    setCheckedSteps([]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-4 py-2.5 text-xs font-medium text-[#8B95A7] hover:text-[#F5F7FA]"
                >
                  <RotateCcw className="h-4 w-4" /> Reset
                </button>
              </div>
            </div>
          </NoxCard>

          {/* Completion & Reflection Form */}
          <NoxCard
            title="Completion Summary & Notes"
            subtitle="Private, stored only on your device"
            icon={<CheckCircle2 className="h-4 w-4" />}
          >
            <form onSubmit={handleSaveSession} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                  Optional trigger note
                </label>
                <input
                  type="text"
                  value={triggerNote}
                  onChange={(e) => setTriggerNote(e.target.value)}
                  placeholder="e.g., Boredom, fatigue, phone notification..."
                  maxLength={140}
                  className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs text-[#F5F7FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                  Chosen next activity
                </label>
                <input
                  type="text"
                  value={nextAction}
                  onChange={(e) => setNextAction(e.target.value)}
                  placeholder="e.g., Drink water and start 25m study block"
                  maxLength={140}
                  className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs text-[#F5F7FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                  Brief reflection on what helped
                </label>
                <textarea
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  rows={2}
                  maxLength={300}
                  placeholder="What shifted your mindset?"
                  className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-xs text-[#F5F7FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#B20D2D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E63950] transition-colors"
              >
                Complete & Log RESET-15
              </button>
            </form>
          </NoxCard>
        </div>

        {/* Right: 7-Step Guided Protocol + History */}
        <div className="lg:col-span-7 space-y-5">
          <NoxCard
            title="Guided 7-Step Protocol"
            subtitle="Move through each step at your own pace"
            icon={<ShieldAlert className="h-4 w-4" />}
          >
            <div className="space-y-2.5">
              {PROTOCOL_STEPS.map((item) => {
                const done = checkedSteps.includes(item.step);
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => toggleStep(item.step)}
                    className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : 'border-[#8B95A7]/15 bg-[#0D1220] hover:border-[#8B95A7]/30'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                        done
                          ? 'border-emerald-400 bg-emerald-500 text-white'
                          : 'border-[#8B95A7]/40 text-[#8B95A7]'
                      }`}
                    >
                      {done ? <Check className="h-3 w-3" /> : item.step}
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-[#F5F7FA]">{item.title}</div>
                      <p className="mt-0.5 text-xs text-[#8B95A7] leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </NoxCard>

          <NoxCard
            title="Recent RESET-15 Logs"
            subtitle={`${data.reset15Sessions.length} session${data.reset15Sessions.length === 1 ? '' : 's'} recorded`}
          >
            {data.reset15Sessions.length === 0 ? (
              <p className="text-xs text-[#8B95A7]">
                No RESET-15 sessions logged yet. Whenever you complete a reset, your reflection will appear here privately.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {data.reset15Sessions.slice(0, 15).map((ses) => (
                  <div
                    key={ses.id}
                    className="rounded-xl border border-[#8B95A7]/15 bg-[#0D1220] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F5F7FA]">
                        {formatDisplayDate(ses.date)}
                      </span>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        {Math.round(ses.durationSeconds / 60)}m reset
                      </span>
                    </div>
                    {ses.triggerNote && (
                      <div className="text-[#8B95A7]">
                        <strong className="text-[#F5F7FA]">Trigger:</strong> {ses.triggerNote}
                      </div>
                    )}
                    {ses.nextAction && (
                      <div className="text-[#8B95A7]">
                        <strong className="text-[#F5F7FA]">Next action:</strong> {ses.nextAction}
                      </div>
                    )}
                    {ses.reflection && (
                      <div className="text-[#8B95A7]">
                        <strong className="text-[#F5F7FA]">What helped:</strong> {ses.reflection}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </NoxCard>
        </div>
      </div>
    </div>
  );
};
