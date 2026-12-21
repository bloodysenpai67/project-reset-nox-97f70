import React, { useRef, useState } from 'react';
import {
  Settings as SettingsIcon,
  Download,
  Upload,
  Trash2,
  Volume2,
  VolumeX,
  Smartphone,
  AlertTriangle,
  CheckSquare,
  CalendarClock,
  Palette,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ParticleQualitySetting, ThemePreset } from '../types';
import { NoxCard } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { validateImportedJson } from '../storage/db';
import { playTacticalChime } from '../utils/sound';
import { getLocalDateKey } from '../utils/date';
import { detectWebGLCapabilities, resolveParticleCount } from '../utils/webglCapabilities';

const THEMES: { id: ThemePreset; label: string; desc: string }[] = [
  { id: 'obsidian', label: 'NOX Obsidian', desc: 'Deep #070A12 tactical dark' },
  { id: 'crimson', label: 'Crimson Pulse', desc: 'Enhanced red ambient glow' },
  { id: 'slate', label: 'Tactical Slate', desc: 'Slightly softer #0B101B slate' },
];

export const Settings: React.FC = () => {
  const {
    data,
    updateSettings,
    setActiveRoute,
    importData,
    resetAllData,
    showToast,
    installPromptEvent,
    triggerPwaInstall,
    isInstalledPwa,
  } = useApp();

  const [displayName, setDisplayName] = useState(data.settings.displayName);
  const [targetHours, setTargetHours] = useState(
    String(Number((data.settings.dailyStudyTargetMinutes / 60).toFixed(2)))
  );
  const [wakeUpTime, setWakeUpTime] = useState(data.settings.wakeUpTime);
  const [sleepTime, setSleepTime] = useState(data.settings.sleepTime);
  const [profileError, setProfileError] = useState('');

  const [importError, setImportError] = useState('');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setProfileError('Display name cannot be empty.');
      return;
    }
    const hrs = Number(targetHours);
    if (Number.isNaN(hrs) || hrs < 0.25 || hrs > 16) {
      setProfileError('Daily study target must be between 0.25 and 16 hours.');
      return;
    }
    setProfileError('');
    updateSettings({
      displayName: trimmedName,
      dailyStudyTargetMinutes: Math.round(hrs * 60),
      wakeUpTime,
      sleepTime,
    });
    showToast('Profile and schedule settings saved.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project-reset-backup-${getLocalDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup exported as JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = validateImportedJson(text);
      if (!result.valid) {
        setImportError(result.error);
        return;
      }
      importData(result.data);
      setDisplayName(result.data.settings.displayName);
      setTargetHours(
        String(Number((result.data.settings.dailyStudyTargetMinutes / 60).toFixed(2)))
      );
      setWakeUpTime(result.data.settings.wakeUpTime);
      setSleepTime(result.data.settings.sleepTime);
    } catch {
      setImportError('Failed to read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmReset = async () => {
    if (confirmText.trim().toUpperCase() !== 'RESET') return;
    await resetAllData();
    setDisplayName('Operator');
    setTargetHours('4');
    setWakeUpTime('06:00');
    setSleepTime('22:30');
    setConfirmText('');
    setResetModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile & Targets */}
        <NoxCard
          title="Profile & Daily Targets"
          subtitle="Personalize your operator profile and core schedule"
          icon={<SettingsIcon className="h-4 w-4" />}
        >
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileError && (
              <div className="rounded-lg bg-[#B20D2D]/20 border border-[#E63950]/40 px-3 py-2 text-xs text-[#E63950]">
                {profileError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                Daily Study Target (hours)
              </label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                max="16"
                value={targetHours}
                onChange={(e) => setTargetHours(e.target.value)}
                className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                  Wake-up Time
                </label>
                <input
                  type="time"
                  value={wakeUpTime}
                  onChange={(e) => setWakeUpTime(e.target.value)}
                  className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-sm text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#8B95A7] mb-1">
                  Sleep Time
                </label>
                <input
                  type="time"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                  className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-sm text-[#F5F7FA]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#B20D2D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#E63950]"
            >
              Save Profile Settings
            </button>
          </form>
        </NoxCard>

        {/* Preferences & Quick Customization */}
        <div className="space-y-6">
          <NoxCard
            title="Interface & Sound Preferences"
            subtitle="Customize tactical theme and timer audio"
            icon={<Palette className="h-4 w-4" />}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[#8B95A7]/15 bg-[#0D1220] p-3.5">
                <div className="flex items-center gap-2.5">
                  {data.settings.soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#E63950]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#8B95A7]" />
                  )}
                  <div>
                    <div className="text-xs font-semibold text-[#F5F7FA]">
                      Timer Completion Chimes
                    </div>
                    <div className="text-[11px] text-[#8B95A7]">
                      Offline Web Audio chimes on focus/reset completion
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playTacticalChime('complete')}
                    className="rounded-lg border border-[#8B95A7]/25 px-2.5 py-1 text-[11px] text-[#8B95A7] hover:text-[#F5F7FA]"
                  >
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ soundEnabled: !data.settings.soundEnabled })}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      data.settings.soundEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-[#111827] text-[#8B95A7] border border-[#8B95A7]/25'
                    }`}
                  >
                    {data.settings.soundEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Cinematic Intro Controls */}
              <div className="rounded-xl border border-[#8B95A7]/15 bg-[#0D1220] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#F5F7FA]">
                      Cinematic Entry Animation
                    </div>
                    <div className="text-[11px] text-[#8B95A7]">
                      Play NOX startup sequence on launch
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSettings({ introEnabled: !data.settings.introEnabled })}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      data.settings.introEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-[#111827] text-[#8B95A7] border border-[#8B95A7]/25'
                    }`}
                  >
                    {data.settings.introEnabled ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#8B95A7]/10">
                  <div>
                    <div className="text-xs font-semibold text-[#F5F7FA]">
                      Startup Sound (Off by Default)
                    </div>
                    <div className="text-[11px] text-[#8B95A7]">
                      Optional futuristic ambience on intro
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent('nox:replay-intro'))}
                      className="rounded-lg border border-[#B20D2D]/50 bg-[#B20D2D]/15 px-2.5 py-1 text-[11px] font-medium text-[#F5F7FA] hover:bg-[#B20D2D]/30"
                    >
                      Replay Intro
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings({ introSoundEnabled: !data.settings.introSoundEnabled })
                      }
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        data.settings.introSoundEnabled
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-[#111827] text-[#8B95A7] border border-[#8B95A7]/25'
                      }`}
                    >
                      {data.settings.introSoundEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>

              {/* GPU Particle Engine Quality */}
              {(() => {
                const caps = detectWebGLCapabilities();
                const activeCount = resolveParticleCount(data.settings.particleQuality, caps);
                const tiers: { id: ParticleQualitySetting; label: string }[] = [
                  { id: 'auto', label: `Auto (${caps.recommendedTier})` },
                  { id: 'high', label: 'High (262k)' },
                  { id: 'medium', label: 'Mid (32k)' },
                  { id: 'low', label: 'Low (8k)' },
                  { id: 'off', label: 'Off' },
                ];
                return (
                  <div className="rounded-xl border border-[#8B95A7]/15 bg-[#0D1220] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[#F5F7FA]">
                          GPU Particle Engine (WebGL)
                        </div>
                        <div className="text-[11px] text-[#8B95A7]">
                          {caps.webglSupported
                            ? `${caps.webgl2 ? 'WebGL2' : 'WebGL1'} • ${activeCount.toLocaleString()} active particles`
                            : 'WebGL unsupported — CSS fallback active'}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {tiers.map((t) => {
                        const active = data.settings.particleQuality === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => updateSettings({ particleQuality: t.id })}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                              active
                                ? 'border-[#E63950] bg-[#B20D2D]/20 text-[#F5F7FA]'
                                : 'border-[#8B95A7]/20 bg-[#111827] text-[#8B95A7] hover:text-[#F5F7FA]'
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div>
                <div className="text-xs font-medium text-[#8B95A7] mb-2">Theme Preset</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {THEMES.map((t) => {
                    const active = data.settings.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateSettings({ theme: t.id })}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-[#E63950] bg-[#B20D2D]/15'
                            : 'border-[#8B95A7]/15 bg-[#0D1220] hover:border-[#8B95A7]/35'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#F5F7FA]">{t.label}</div>
                        <div className="mt-0.5 text-[10px] text-[#8B95A7]">{t.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveRoute('habits')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-xs font-medium text-[#F5F7FA] hover:border-[#E63950]/50"
                >
                  <CheckSquare className="h-3.5 w-3.5 text-[#E63950]" />
                  Customize Habits
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRoute('routine')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2.5 text-xs font-medium text-[#F5F7FA] hover:border-[#E63950]/50"
                >
                  <CalendarClock className="h-3.5 w-3.5 text-[#E63950]" />
                  Customize Routine
                </button>
              </div>
            </div>
          </NoxCard>

          {/* PWA Installation */}
          <NoxCard
            title="Install as Mobile / Desktop App (PWA)"
            subtitle="Works offline after installation"
            icon={<Smartphone className="h-4 w-4" />}
          >
            {isInstalledPwa ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                PROJECT RESET 1.0 is currently running as an installed Progressive Web App.
              </div>
            ) : installPromptEvent ? (
              <div className="space-y-3">
                <p className="text-xs text-[#8B95A7]">
                  Your browser supports direct PWA installation for offline access and home-screen launch.
                </p>
                <button
                  type="button"
                  onClick={triggerPwaInstall}
                  className="rounded-xl bg-[#B20D2D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E63950]"
                >
                  Install PROJECT RESET 1.0
                </button>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-[#8B95A7] leading-relaxed">
                <p>
                  <strong className="text-[#F5F7FA]">Android Chrome:</strong> Tap the{' '}
                  <span className="text-[#F5F7FA]">⋮ menu</span> in Chrome and select{' '}
                  <span className="text-[#F5F7FA]">Add to Home screen</span> or{' '}
                  <span className="text-[#F5F7FA]">Install app</span>.
                </p>
                <p>
                  <strong className="text-[#F5F7FA]">Desktop Chrome / Edge:</strong> Click the install icon in the address bar.
                </p>
              </div>
            )}
          </NoxCard>
        </div>
      </div>

      {/* Data Management & Privacy */}
      <NoxCard
        title="Local Data Management & Backup"
        subtitle="Export, import, or reset your local IndexedDB storage"
        icon={<Download className="h-4 w-4" />}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 leading-relaxed flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <strong>Important Storage Notice:</strong> All your study sessions, habits, routines, and private journal entries are stored locally in your browser (IndexedDB). Clearing browser site data or uninstalling the browser without exporting will erase locally stored information. Export a JSON backup regularly.
            </div>
          </div>

          {importError && (
            <div className="rounded-lg bg-[#B20D2D]/20 border border-[#E63950]/40 px-3 py-2 text-xs text-[#E63950]">
              {importError}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-4 py-2.5 text-xs font-semibold text-[#F5F7FA] hover:border-[#E63950]/50"
            >
              <Download className="h-4 w-4 text-[#E63950]" />
              Export Data as JSON
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-4 py-2.5 text-xs font-semibold text-[#F5F7FA] hover:border-emerald-400/50"
            >
              <Upload className="h-4 w-4 text-emerald-400" />
              Import JSON Backup
            </button>

            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E63950]/40 bg-[#B20D2D]/15 px-4 py-2.5 text-xs font-semibold text-[#E63950] hover:bg-[#B20D2D]/30"
            >
              <Trash2 className="h-4 w-4" />
              Reset Application Data
            </button>
          </div>
        </div>
      </NoxCard>

      {/* About & Application Information */}
      <NoxCard
        title="About & Application Information"
        subtitle="PROJECT RESET 1.0 // NOX Command OS"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-[#8B95A7]/15 bg-[#0D1220] p-4 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E63950]">
              PROJECT RESET 1.0
            </div>
            <p className="text-[#F5F7FA] font-medium">
              DISCIPLINE IS BUILT. NOT GIVEN.
            </p>
            <p className="text-[#8B95A7] leading-relaxed">
              Personal productivity, habit tracking, study management, and self-discipline command centre powered by the local NOX engine.
            </p>
          </div>

          <div className="rounded-xl border border-[#8B95A7]/15 bg-[#0D1220] p-4 space-y-1.5 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B95A7]">
                Creator & Architecture
              </div>
              <p className="mt-1.5 text-sm font-semibold uppercase tracking-[0.2em] text-[#F5F7FA]">
                CREATED BY <span className="text-[#E63950]">BLOODY SENPAI</span>
              </p>
            </div>
            <div className="pt-2 text-[11px] text-[#8B95A7]">
              Offline-First PWA • Local IndexedDB Storage • Zero External Trackers
            </div>
          </div>
        </div>
      </NoxCard>

      {/* Explicit Reset Confirmation Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => {
          setResetModalOpen(false);
          setConfirmText('');
        }}
        title="Confirm Full Data Reset"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#8B95A7] leading-relaxed">
            This will permanently erase all study sessions, subjects, habit completions, journal entries, and RESET-15 logs stored in this browser, and restore default habits and routine.
          </p>
          <div>
            <label className="block text-xs font-medium text-[#F5F7FA] mb-1.5">
              Type <span className="font-mono text-[#E63950]">RESET</span> to confirm:
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="RESET"
              className="w-full rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] px-3.5 py-2 text-sm text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setResetModalOpen(false);
                setConfirmText('');
              }}
              className="rounded-xl px-4 py-2 text-xs text-[#8B95A7] hover:text-[#F5F7FA]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={confirmText.trim().toUpperCase() !== 'RESET'}
              onClick={handleConfirmReset}
              className="rounded-xl bg-[#B20D2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E63950] disabled:opacity-40"
            >
              Permanently Reset Data
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
