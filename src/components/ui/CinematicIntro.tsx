import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, FastForward } from 'lucide-react';
import { playStartupAmbience } from '../../utils/sound';

interface CinematicIntroProps {
  mode: 'full' | 'short';
  soundEnabled: boolean;
  onToggleSound: () => void;
  onComplete: () => void;
}

type ScenePhase = 'awakening' | 'initializing' | 'reveal' | 'transition';

const SYSTEM_MESSAGES = [
  'Loading core modules...',
  'Synchronizing user environment...',
  'Preparing dashboard...',
  'System initialization complete.',
];

export const CinematicIntro: React.FC<CinematicIntroProps> = ({
  mode,
  soundEnabled,
  onToggleSound,
  onComplete,
}) => {
  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const [phase, setPhase] = useState<ScenePhase>(
    prefersReducedMotion || mode === 'short' ? 'reveal' : 'awakening'
  );
  const [msgIndex, setMsgIndex] = useState(0);
  const [progress, setProgress] = useState(mode === 'short' ? 100 : 0);
  const [exiting, setExiting] = useState(false);
  const completedRef = useRef(false);

  // Static deterministic particle positions (GPU-friendly transform/opacity)
  const particles = useMemo(
    () => [
      { left: '14%', top: '22%', delay: '0.1s', size: 2 },
      { left: '24%', top: '68%', delay: '0.8s', size: 3 },
      { left: '33%', top: '34%', delay: '1.3s', size: 2 },
      { left: '42%', top: '76%', delay: '0.4s', size: 2 },
      { left: '58%', top: '24%', delay: '1.1s', size: 3 },
      { left: '66%', top: '64%', delay: '0.3s', size: 2 },
      { left: '75%', top: '32%', delay: '1.5s', size: 2 },
      { left: '84%', top: '72%', delay: '0.6s', size: 3 },
      { left: '20%', top: '48%', delay: '1.8s', size: 2 },
      { left: '80%', top: '46%', delay: '1.0s', size: 2 },
      { left: '48%', top: '16%', delay: '0.5s', size: 2 },
      { left: '52%', top: '82%', delay: '1.4s', size: 2 },
    ],
    []
  );

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, prefersReducedMotion ? 120 : 520);
  };

  useEffect(() => {
    if (prefersReducedMotion) {
      const t = window.setTimeout(finishIntro, 800);
      return () => window.clearTimeout(t);
    }

    if (mode === 'short') {
      const t1 = window.setTimeout(() => setPhase('transition'), 950);
      const t2 = window.setTimeout(finishIntro, 1550);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    // Full cinematic timeline (0 - 6.6s)
    // Scene 1: Awakening (0 - 1.5s)
    // Scene 2: NOX Initialization (1.5s - 3.1s)
    // Scene 3: Project Reveal + Creator Credit (3.1s - 4.8s)
    // Scene 4: Cinematic Transition (4.8s - 6.4s)
    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        setPhase('initializing');
        setProgress(25);
      }, 1450)
    );

    timers.push(
      window.setTimeout(() => {
        setMsgIndex(1);
        setProgress(52);
      }, 1850)
    );

    timers.push(
      window.setTimeout(() => {
        setMsgIndex(2);
        setProgress(78);
      }, 2250)
    );

    timers.push(
      window.setTimeout(() => {
        setMsgIndex(3);
        setProgress(100);
      }, 2650)
    );

    timers.push(
      window.setTimeout(() => {
        setPhase('reveal');
      }, 3050)
    );

    timers.push(
      window.setTimeout(() => {
        setPhase('transition');
      }, 4800)
    );

    timers.push(
      window.setTimeout(() => {
        finishIntro();
      }, 6100)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, prefersReducedMotion]);

  const handleSoundButton = () => {
    const nextState = !soundEnabled;
    onToggleSound();
    if (nextState) {
      playStartupAmbience();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PROJECT RESET 1.0 Startup Sequence"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#050505] text-[#F5F7FA] transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Scanlines */}
      <div className="nox-scanlines pointer-events-none absolute inset-0 opacity-60" />

      {/* Center Crimson Ambient Core */}
      <div
        className={`pointer-events-none absolute h-80 w-80 sm:h-[420px] sm:w-[420px] rounded-full bg-[radial-gradient(circle,rgba(178,13,45,0.28)_0%,rgba(230,57,80,0.08)_42%,transparent_72%)] transition-opacity duration-1000 ${
          phase === 'awakening' ? 'opacity-70' : 'opacity-100'
        } ${!prefersReducedMotion ? 'nox-pulse-core' : ''}`}
      />

      {/* Digital Particles */}
      {!prefersReducedMotion &&
        particles.map((p, idx) => (
          <span
            key={idx}
            className="nox-particle pointer-events-none absolute rounded-full bg-[#E63950]/70"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
            }}
          />
        ))}

      {/* Scene 4 Crimson Sweep Beam */}
      {phase === 'transition' && !prefersReducedMotion && (
        <div className="nox-sweep-beam pointer-events-none absolute inset-y-0 left-0 w-48 bg-gradient-to-r from-transparent via-[#E63950]/25 to-transparent blur-xl" />
      )}

      {/* Top User Controls */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleSoundButton}
          aria-label={soundEnabled ? 'Mute startup sound' : 'Enable startup sound'}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium tracking-wider text-[#8B95A7] hover:border-[#E63950]/50 hover:text-[#F5F7FA] transition-colors"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-3.5 w-3.5 text-[#E63950]" />
              <span>SOUND ON</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5" />
              <span>SOUND OFF</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={finishIntro}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#B20D2D]/50 bg-[#B20D2D]/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#F5F7FA] hover:bg-[#B20D2D]/35 transition-colors"
        >
          <span>SKIP INTRO</span>
          <FastForward className="h-3.5 w-3.5 text-[#E63950]" />
        </button>
      </div>

      {/* Center Stage */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center max-w-xl w-full">
        {/* Scene 1 & 2: Circular Scanner + Initialization */}
        {(phase === 'awakening' || phase === 'initializing') && (
          <div className="flex flex-col items-center">
            <div className="relative flex h-40 w-40 sm:h-48 sm:w-48 items-center justify-center">
              <div className="nox-scan-ring absolute inset-0 rounded-full border border-[#B20D2D]/45 border-t-[#E63950]" />
              <div className="nox-scan-ring-reverse absolute inset-3 rounded-full border border-dashed border-[#8B95A7]/30 border-b-[#E63950]/70" />
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#B20D2D]/40 bg-[#0D1220]/80">
                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2L20.5 6.8V17.2L12 22L3.5 17.2V6.8L12 2Z"
                    stroke="#E63950"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M8.5 15.5V8.5L15.5 15.5V8.5"
                    stroke="#F5F7FA"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {phase === 'initializing' && (
              <div className="mt-8 w-full max-w-xs space-y-3">
                <div className="text-xs font-bold tracking-[0.26em] text-[#E63950]">
                  INITIALIZING NOX SYSTEM...
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B20D2D] to-[#E63950] transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="h-5 font-mono text-[11px] tracking-wider text-[#8B95A7]">
                  {SYSTEM_MESSAGES[msgIndex]}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Scene 3 & 4: Brand Reveal + Permanent Creator Credit */}
        {(phase === 'reveal' || phase === 'transition') && (
          <div
            className={`nox-reveal-title flex flex-col items-center transition-all duration-700 ${
              phase === 'transition' ? 'opacity-20 scale-105 blur-[1px]' : 'opacity-100 scale-100'
            }`}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#B20D2D]/60 bg-[#0D1220] shadow-[0_0_24px_rgba(178,13,45,0.35)]">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M12 2L20.5 6.8V17.2L12 22L3.5 17.2V6.8L12 2Z"
                  stroke="#E63950"
                  strokeWidth="1.6"
                />
                <path
                  d="M8.5 15.5V8.5L15.5 15.5V8.5"
                  stroke="#F5F7FA"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="12" r="1.4" fill="#E63950" />
              </svg>
            </div>

            {/* 1. Primary Brand Identity */}
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-[0.22em] text-[#F5F7FA]">
              PROJECT RESET{' '}
              <span className="text-[#E63950]">1.0</span>
            </h1>

            {/* 2. Core Motto */}
            <p className="mt-3 text-xs sm:text-sm font-medium tracking-[0.24em] text-[#8B95A7] uppercase">
              DISCIPLINE IS BUILT. NOT GIVEN.
            </p>

            {/* 3. Permanent Creator Credit */}
            <div className="mt-6 flex items-center gap-2.5">
              <span className="h-px w-6 bg-[#B20D2D]/70" />
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-[#D1D5DB]">
                CREATED BY <span className="text-[#E63950]">BLOODY SENPAI</span>
              </p>
              <span className="h-px w-6 bg-[#B20D2D]/70" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
