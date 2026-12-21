import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './pages/Dashboard';
import { Study } from './pages/Study';
import { Reset15 } from './pages/Reset15';
import { Habits } from './pages/Habits';
import { Routine } from './pages/Routine';
import { Journal } from './pages/Journal';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';

const MainRouter: React.FC = () => {
  const { activeRoute, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#070A12] flex flex-col items-center justify-center text-[#F5F7FA]">
        <div className="h-10 w-10 rounded-full border-2 border-[#B20D2D] border-t-transparent animate-spin" />
        <p className="mt-4 text-xs font-semibold tracking-[0.2em] text-[#8B95A7]">
          INITIALIZING NOX COMMAND OS...
        </p>
      </div>
    );
  }

  return (
    <AppShell>
      {activeRoute === 'dashboard' && <Dashboard />}
      {activeRoute === 'study' && <Study />}
      {activeRoute === 'reset15' && <Reset15 />}
      {activeRoute === 'habits' && <Habits />}
      {activeRoute === 'routine' && <Routine />}
      {activeRoute === 'journal' && <Journal />}
      {activeRoute === 'analytics' && <Analytics />}
      {activeRoute === 'settings' && <Settings />}
    </AppShell>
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
