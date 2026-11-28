import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`rpg-btn rpg-btn-primary ${compact ? 'min-h-[38px] px-2.5 py-1 text-[11px]' : ''}`}
        aria-label="Install app"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`rpg-btn ${compact ? 'min-h-[38px] px-2.5 py-1 text-[11px]' : ''}`}
          aria-label="Install app on iOS"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4">
            <div className="rpg-panel w-full sm:max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5">
              <h3 className="font-display text-base font-extrabold text-[var(--rpg-accent-hi)]">
                Install NXT LVL
              </h3>
              <ol className="mt-3 space-y-2.5 text-sm text-[var(--rpg-text)]">
                <li>1. Tap <strong>Share</strong> in Safari&apos;s toolbar.</li>
                <li>2. Tap <strong>Add to Home Screen</strong>.</li>
                <li>3. Open NXT LVL from your home screen offline.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="rpg-btn rpg-btn-primary mt-5 w-full"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
