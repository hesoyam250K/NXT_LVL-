import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Download,
  Play,
  RefreshCw,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AppBackupPayload, AppSettings, ThemeId } from '../types/rpg';
import { THEME_OPTIONS } from '../utils/progression';
import { playSound } from '../utils/sound';
import { validateBackupPayload } from '../db/indexedDb';
import { APP_BUILD_ID } from '../utils/appVersion';
import { usePWAUpdate } from '../hooks/usePWAUpdate';
import { BrandLogo } from '../components/BrandLogo';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { BottomSheetModal } from '../components/BottomSheetModal';

interface SettingsViewProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportJson: () => Promise<void>;
  onConfirmImportPayload: (payload: AppBackupPayload) => Promise<void>;
  onResetSection: (section: 'missions' | 'habits' | 'goals' | 'stats' | 'codex') => Promise<void>;
  onResetAll: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  isOpen,
  settings,
  onClose,
  onUpdateSettings,
  onExportJson,
  onConfirmImportPayload,
  onResetSection,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pendingImport, setPendingImport] = useState<AppBackupPayload | null>(null);
  const [showResetSection, setShowResetSection] = useState(false);
  const [pendingReset, setPendingReset] = useState<
    'missions' | 'habits' | 'goals' | 'stats' | 'codex' | 'all' | null
  >(null);
  const [resetInput, setResetInput] = useState('');
  const {
    status: updateStatus,
    message: updateMessage,
    hasWaitingUpdate,
    isChecking: isCheckingUpdate,
    isInstalling: isInstallingUpdate,
    isBusy: isUpdatingApp,
    checkForUpdate,
    resetTransientStatus,
  } = usePWAUpdate();

  useEffect(() => {
    if (!isOpen) {
      resetTransientStatus();
    }
  }, [isOpen, resetTransientStatus]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!validateBackupPayload(parsed)) {
        setStatusMsg({ type: 'err', text: 'Invalid NXT LVL backup file.' });
        return;
      }
      setPendingImport(parsed);
      setStatusMsg(null);
    } catch {
      setStatusMsg({ type: 'err', text: 'Could not read JSON file.' });
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    await onConfirmImportPayload(pendingImport);
    setPendingImport(null);
    setStatusMsg({ type: 'ok', text: 'Backup restored successfully.' });
  };

  const executeReset = async () => {
    if (!pendingReset) return;
    if (pendingReset === 'all') {
      if (resetInput.trim().toUpperCase() !== 'RESET') return;
      await onResetAll();
      setPendingReset(null);
      setResetInput('');
      onClose();
      return;
    }
    await onResetSection(pendingReset);
    setStatusMsg({ type: 'ok', text: `Reset ${pendingReset} completed.` });
    setPendingReset(null);
  };

  return (
    <BottomSheetModal
      isOpen={isOpen}
      onClose={onClose}
      title="Settings"
      titleAccentColor="var(--rpg-accent-hi)"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {statusMsg && (
          <div
            className={`rpg-panel-inner px-3 py-2 text-xs font-medium ${
              statusMsg.type === 'ok'
                ? 'border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)]'
                : 'border-[var(--rpg-danger)] text-[var(--rpg-danger)]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* 1. Colour Themes */}
        <section className="space-y-2.5">
          <h3 className="font-display text-sm font-bold text-[var(--rpg-text)]">
            Theme
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {THEME_OPTIONS.map((t) => {
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t.id as ThemeId })}
                  className={`p-3 text-left border-2 transition-colors ${
                    active
                      ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] shadow-[2px_2px_0_var(--rpg-ink)]'
                      : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] hover:border-[var(--rpg-border-hi)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[var(--rpg-text)]">
                      {t.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {t.swatches.map((hex, idx) => (
                        <span
                          key={idx}
                          className="w-3.5 h-3.5 border border-[var(--rpg-ink)]"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--rpg-muted)]">{t.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Audio & Preferences */}
        <section className="space-y-3 pt-3 border-t-2 border-[var(--rpg-border)]">
          <h3 className="font-display text-sm font-bold text-[var(--rpg-text)]">
            Sound &amp; Preferences
          </h3>

          <div className="rpg-panel-inner p-3 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[var(--rpg-accent-hi)]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[var(--rpg-muted)]" />
                )}
                <span className="text-sm font-medium text-[var(--rpg-text)]">
                  Sound Effects
                </span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                className={`min-h-[40px] px-3 text-xs font-pixel border-2 ${
                  settings.soundEnabled
                    ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e] shadow-[2px_2px_0_var(--rpg-ink)]'
                    : 'bg-[var(--rpg-surface)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                }`}
              >
                {settings.soundEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {settings.soundEnabled && (
              <div className="flex items-center gap-2.5">
                <span className="text-xs text-[var(--rpg-muted)] w-14 shrink-0">Volume</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={settings.soundVolume}
                  onChange={(e) => onUpdateSettings({ soundVolume: Number(e.target.value) })}
                  className="flex-1 accent-[var(--rpg-accent)]"
                />
                <span className="font-mono-num text-xs text-[var(--rpg-text)] w-10 text-right shrink-0">
                  {settings.soundVolume}%
                </span>
                <button
                  type="button"
                  onClick={() => playSound('complete', true, settings.soundVolume)}
                  className="min-h-[36px] px-2.5 text-[11px] font-semibold border border-[var(--rpg-border-hi)] bg-[var(--rpg-surface)] text-[var(--rpg-text)] hover:border-[var(--rpg-accent)] inline-flex items-center gap-1 shrink-0"
                >
                  <Play className="w-3 h-3" />
                  <span>Test</span>
                </button>
              </div>
            )}
          </div>

          <div className="rpg-panel-inner p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[var(--rpg-text)]">Daily XP Goal</p>
              <p className="text-[11px] text-[var(--rpg-muted)]">Shown in Today&apos;s Progress</p>
            </div>
            <input
              type="number"
              min={25}
              max={1000}
              step={25}
              value={settings.dailyXpTarget}
              onChange={(e) =>
                onUpdateSettings({
                  dailyXpTarget: Math.max(25, Math.min(1000, Number(e.target.value) || 100)),
                })
              }
              className="w-24 min-h-[42px] bg-[var(--rpg-bg)] border-2 border-[var(--rpg-border)] px-2.5 font-mono-num text-base sm:text-sm text-[var(--rpg-text)]"
            />
          </div>

          <div className="rpg-panel-inner p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[var(--rpg-text)]">Auto-Suggest Attribute</p>
              <p className="text-[11px] text-[var(--rpg-muted)]">
                Picks a matching attribute as you type a quest
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ suggestAttributes: !settings.suggestAttributes })
              }
              className={`min-h-[40px] px-3 text-xs font-pixel border-2 ${
                settings.suggestAttributes
                  ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e] shadow-[2px_2px_0_var(--rpg-ink)]'
                  : 'bg-[var(--rpg-surface)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
              }`}
            >
              {settings.suggestAttributes ? 'ON' : 'OFF'}
            </button>
          </div>
        </section>

        {/* 3. Offline App & Backup */}
        <section className="space-y-3 pt-3 border-t-2 border-[var(--rpg-border)]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--rpg-text)]">
              Backup &amp; Offline App
            </h3>
            <PWAInstallButton compact />
          </div>

          <div className="rpg-panel-inner p-3 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 flex items-center gap-3">
              <BrandLogo size={28} />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-medium text-[var(--rpg-text)]">Update</p>
                  <span className="font-mono-num text-[10px] text-[var(--rpg-muted)]">
                    {APP_BUILD_ID}
                  </span>
                </div>
                <p
                  aria-live="polite"
                  className={`text-[11px] leading-snug ${
                    updateStatus === 'up-to-date' || updateStatus === 'installing'
                      ? 'text-[var(--rpg-accent-hi)] font-medium'
                      : updateStatus === 'offline'
                      ? 'text-[var(--rpg-gold-hi)] font-medium'
                      : updateStatus === 'error' || updateStatus === 'unavailable'
                      ? 'text-[var(--rpg-danger)] font-medium'
                      : 'text-[var(--rpg-muted)]'
                  }`}
                >
                  {updateStatus === 'idle' && hasWaitingUpdate
                    ? 'A new version is ready. Tap Update to install.'
                    : updateMessage}
                </p>
                {isInstallingUpdate && (
                  <p className="text-[10px] text-[var(--rpg-muted)]">
                    Preparing the new version safely...
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={isUpdatingApp}
              onClick={() => {
                playSound('click', settings.soundEnabled, settings.soundVolume);
                void checkForUpdate();
              }}
              aria-busy={isUpdatingApp}
              className={`rpg-btn min-h-[40px] px-3 text-xs shrink-0 ${
                hasWaitingUpdate && !isUpdatingApp ? 'rpg-btn-primary' : ''
              } disabled:opacity-60 disabled:cursor-not-allowed`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isUpdatingApp ? 'animate-spin' : ''}`} />
              <span>
                {isCheckingUpdate
                  ? 'Checking...'
                  : isInstallingUpdate
                  ? 'Installing...'
                  : 'Update'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={async () => {
                await onExportJson();
                setStatusMsg({ type: 'ok', text: 'Backup saved to your device.' });
              }}
              className="rpg-btn w-full"
            >
              <Download className="w-4 h-4 text-[var(--rpg-gold)]" />
              <span>Export Save</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rpg-btn w-full"
            >
              <Upload className="w-4 h-4 text-[var(--rpg-accent-hi)]" />
              <span>Import Save</span>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          {pendingImport && (
            <div className="rpg-panel-inner border-[var(--rpg-gold)] p-3 space-y-2.5">
              <p className="font-display text-sm font-bold text-[var(--rpg-gold-hi)]">
                Restore This Backup?
              </p>
              <p className="text-xs text-[var(--rpg-muted)]">
                Character: <strong className="text-[var(--rpg-text)]">{pendingImport.profile.name}</strong> ·{' '}
                {pendingImport.missions.length} quests · {pendingImport.habits.length} habits ·{' '}
                {(pendingImport.goals || []).length} goals · {(pendingImport.codexEntries || []).length} codex. This replaces current data.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="rpg-btn flex-1"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmImport()}
                  className="rpg-btn rpg-btn-gold flex-1"
                >
                  Restore
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 4. Collapsible Reset Options (tucked away to avoid accidental taps) */}
        <section className="pt-3 border-t-2 border-[var(--rpg-border)] space-y-3">
          <button
            type="button"
            onClick={() => setShowResetSection((v) => !v)}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
            aria-expanded={showResetSection}
          >
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--rpg-danger)]">
                Reset Data
              </h3>
              <p className="text-[11px] text-[var(--rpg-muted)]">
                Clear individual sections or start over
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--rpg-muted)] shrink-0">
              <span>{showResetSection ? 'Hide' : 'Options'}</span>
              {showResetSection ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </button>

          {showResetSection && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'missions', label: 'Clear Quests' },
                    { id: 'habits', label: 'Clear Habits' },
                    { id: 'goals', label: 'Clear Goals' },
                    { id: 'stats', label: 'Clear History' },
                    { id: 'codex', label: 'Clear Codex' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPendingReset(item.id)}
                    className="min-h-[44px] px-2.5 py-2 text-xs font-medium border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] hover:border-[var(--rpg-danger)]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {pendingReset && pendingReset !== 'all' && (
                <div className="rpg-panel-inner border-[var(--rpg-danger)] p-3 space-y-2.5">
                  <p className="text-xs text-[var(--rpg-text)]">
                    Clear all data in <strong>{pendingReset}</strong>? Your character XP and level stay safe.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingReset(null)}
                      className="rpg-btn flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void executeReset()}
                      className="rpg-btn rpg-btn-danger flex-1"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              )}

              {pendingReset !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setPendingReset('all')}
                  className="rpg-btn rpg-btn-danger w-full"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Everything</span>
                </button>
              ) : (
                <div className="rpg-panel-inner border-[var(--rpg-danger)] p-3 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-[var(--rpg-text)]">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[var(--rpg-danger)] mt-0.5" />
                    <span>
                      Erase everything (character, XP, quests, habits, goals, codex, history). Type{' '}
                      <strong className="font-mono-num">RESET</strong> to confirm.
                    </span>
                  </div>
                  <input
                    type="text"
                    value={resetInput}
                    onChange={(e) => setResetInput(e.target.value)}
                    placeholder="Type RESET"
                    className="w-full min-h-[44px] bg-[var(--rpg-bg)] border-2 border-[var(--rpg-danger)] px-3 text-base sm:text-sm text-[var(--rpg-text)]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingReset(null);
                        setResetInput('');
                      }}
                      className="rpg-btn flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={resetInput.trim().toUpperCase() !== 'RESET'}
                      onClick={() => void executeReset()}
                      className="rpg-btn rpg-btn-danger flex-1"
                    >
                      Erase All
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </BottomSheetModal>
  );
};
