import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { CinematicIntro } from './components/ui/CinematicIntro';
import { Dashboard } from './pages/Dashboard';
import { NoxAI } from './pages/NoxAI';
import { Study } from './pages/Study';
import { Reset15 } from './pages/Reset15';
import { Habits } from './pages/Habits';
import { Routine } from './pages/Routine';
import { Journal } from './pages/Journal';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';

const SEEN_INTRO_KEY = 'project_reset_seen_intro_v1';

const MainRouter: React.FC = () => {
  const { activeRoute, isLoading, data, updateSettings } = useApp();

  const [introState, setIntroState] = useState<{
    visible: boolean;
    mode: 'full' | 'short';
    key: number;
  }>(() => {
    try {
      const seen = localStorage.getItem(SEEN_INTRO_KEY) === '1';
      return {
        visible: true,
        mode: seen ? 'short' : 'full',
        key: 0,
      };
    } catch {
      return { visible: true, mode: 'full', key: 0 };
    }
  });

  // If user disabled intro in persisted settings, dismiss it once data loads
  useEffect(() => {
    if (!isLoading && !data.settings.introEnabled && introState.visible && introState.key === 0) {
      setIntroState((prev) => ({ ...prev, visible: false }));
    }
  }, [isLoading, data.settings.introEnabled, introState.visible, introState.key]);

  // Allow Settings "Replay Full Intro" button to trigger full sequence
  useEffect(() => {
    const handleReplay = () => {
      setIntroState((prev) => ({
        visible: true,
        mode: 'full',
        key: prev.key + 1,
      }));
    };
    window.addEventListener('nox:replay-intro', handleReplay);
    return () => window.removeEventListener('nox:replay-intro', handleReplay);
  }, []);

  const handleIntroComplete = () => {
    try {
      localStorage.setItem(SEEN_INTRO_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setIntroState((prev) => ({ ...prev, visible: false }));
  };

  return (
    <>
      {introState.visible && (
        <CinematicIntro
          key={introState.key}
          mode={introState.mode}
          soundEnabled={data.settings.introSoundEnabled}
          onToggleSound={() =>
            updateSettings({ introSoundEnabled: !data.settings.introSoundEnabled })
          }
          onComplete={handleIntroComplete}
        />
      )}

      {isLoading ? (
        <div className="min-h-screen bg-[#070A12] flex flex-col items-center justify-center text-[#F5F7FA]">
          <div className="h-10 w-10 rounded-full border-2 border-[#B20D2D] border-t-transparent animate-spin" />
          <p className="mt-4 text-xs font-semibold tracking-[0.2em] text-[#8B95A7]">
            INITIALIZING NOX COMMAND OS...
          </p>
        </div>
      ) : (
        <AppShell>
          {activeRoute === 'dashboard' && <Dashboard />}
          {activeRoute === 'nox' && <NoxAI />}
          {activeRoute === 'study' && <Study />}
          {activeRoute === 'reset15' && <Reset15 />}
          {activeRoute === 'habits' && <Habits />}
          {activeRoute === 'routine' && <Routine />}
          {activeRoute === 'journal' && <Journal />}
          {activeRoute === 'analytics' && <Analytics />}
          {activeRoute === 'settings' && <Settings />}
        </AppShell>
      )}
    </>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainRouter />
    </AppProvider>
  );
}

export default App;
