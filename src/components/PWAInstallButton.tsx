import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BottomSheetModal } from './BottomSheetModal';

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

        <BottomSheetModal
          isOpen={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Install NXT LVL on iOS"
          maxWidthClass="max-w-sm"
        >
          <div className="space-y-4">
            <ol className="space-y-3 text-sm text-[var(--rpg-text)]">
              <li className="flex items-start gap-2.5">
                <span className="font-pixel text-xs text-[var(--rpg-accent-hi)] font-bold">1.</span>
                <span>Tap the <strong>Share</strong> button in Safari&apos;s bottom toolbar (square with upward arrow).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-pixel text-xs text-[var(--rpg-accent-hi)] font-bold">2.</span>
                <span>Scroll down the share sheet and tap <strong>Add to Home Screen</strong>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-pixel text-xs text-[var(--rpg-accent-hi)] font-bold">3.</span>
                <span>Launch NXT LVL from your home screen for full offline immersion.</span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="rpg-btn rpg-btn-primary w-full mt-4"
            >
              Got It
            </button>
          </div>
        </BottomSheetModal>
      </>
    );
  }

  return null;
};
