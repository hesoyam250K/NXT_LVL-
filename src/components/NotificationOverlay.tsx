import React from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw } from 'lucide-react';
import { BestiaryCreature, BESTIARY_TIER_MAP } from '../utils/bestiaryData';
import { ComicStar } from './ComicAccents';
import { PixelIcon } from './PixelSprites';

export interface ToastItem {
  id: string;
  type?: 'xp' | 'success' | 'achievement' | 'info';
  title?: string;
  message: string;
  icon?: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface NotificationOverlayProps {
  toasts: ToastItem[];
  achievement?: {
    id: string;
    title: string;
    description: string;
  } | null;
  creatureDiscovery?: {
    creature: BestiaryCreature;
  } | null;
  onDismissToast?: (id: string) => void;
  onDismissAchievement?: () => void;
  onDismissCreatureDiscovery?: () => void;
}

export const NotificationOverlay: React.FC<NotificationOverlayProps> = ({
  toasts,
  achievement,
  creatureDiscovery,
  onDismissToast,
  onDismissAchievement,
  onDismissCreatureDiscovery,
}) => {
  if (toasts.length === 0 && !achievement && !creatureDiscovery) return null;

  const discoveryTier = creatureDiscovery
    ? BESTIARY_TIER_MAP[creatureDiscovery.creature.tier]
    : null;

  return createPortal(
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-0 left-0 right-0 z-50 pointer-events-none pt-[calc(0.75rem+env(safe-area-inset-top,0px))] flex flex-col items-center gap-2 px-3 sm:px-4"
    >
      {/* New Creature Discovered Banner */}
      {creatureDiscovery && discoveryTier && (
        <div
          role="alert"
          onClick={onDismissCreatureDiscovery}
          className="pointer-events-auto w-full max-w-sm rpg-panel-gold p-3 flex items-center gap-3 animate-comic-burst shadow-[4px_4px_0_var(--rpg-ink)] cursor-pointer select-none"
        >
          <div className="w-14 h-14 shrink-0 bg-[var(--rpg-panel-inner)] border-2 border-[var(--rpg-ink)] shadow-[2px_2px_0_var(--rpg-ink)] flex items-center justify-center p-1">
            <img
              src={creatureDiscovery.creature.image}
              alt={creatureDiscovery.creature.name}
              draggable={false}
              className="w-full h-full object-contain pixel-art select-none"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <ComicStar size={11} color="var(--rpg-gold)" />
              <p className="font-pixel text-[10px] text-[var(--rpg-gold-hi)] font-bold tracking-wider">
                NEW CREATURE DISCOVERED!
              </p>
            </div>
            <p className="font-display text-sm font-extrabold text-[var(--rpg-text)] truncate mt-0.5">
              {creatureDiscovery.creature.name}
            </p>
            <p className="text-[11px] font-semibold truncate" style={{ color: discoveryTier.color }}>
              Tier {discoveryTier.roman} · {creatureDiscovery.creature.tierName}
            </p>
          </div>
        </div>
      )}

      {/* Achievement Unlocked Prominent Banner */}
      {achievement && (
        <div
          role="alert"
          onClick={onDismissAchievement}
          className="pointer-events-auto w-full max-w-sm rpg-panel-gold p-3 flex items-center gap-3 animate-comic-burst shadow-[4px_4px_0_var(--rpg-ink)] cursor-pointer select-none"
        >
          <div className="shrink-0">
            <PixelIcon name="trophy" size={26} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <ComicStar size={11} color="var(--rpg-gold)" />
              <p className="font-pixel text-[11px] text-[var(--rpg-gold-hi)] font-bold tracking-wider">
                ACHIEVEMENT UNLOCKED
              </p>
            </div>
            <p className="text-xs font-bold text-[var(--rpg-text)] truncate mt-0.5">
              {achievement.title}
            </p>
            <p className="text-[11px] text-[var(--rpg-muted)] truncate">
              {achievement.description}
            </p>
          </div>
        </div>
      )}

      {/* Floating Compact Toasts with optional one-tap Undo */}
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          onClick={() => onDismissToast?.(toast.id)}
          className="pointer-events-auto max-w-[calc(100vw-1.5rem)] rpg-panel px-3.5 py-2 border-2 border-[var(--rpg-accent)] text-xs font-pixel text-[var(--rpg-accent-hi)] flex items-center gap-2.5 animate-comic-burst shadow-[4px_4px_0_var(--rpg-ink)] cursor-pointer select-none"
        >
          <ComicStar size={13} color="var(--rpg-gold)" className="shrink-0" />
          <span className="truncate">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toast.onUndo?.();
                onDismissToast?.(toast.id);
              }}
              className="ml-1 px-2 py-0.5 bg-[var(--rpg-panel-inner)] border border-[var(--rpg-border-hi)] text-[var(--rpg-text)] hover:border-[var(--rpg-gold)] inline-flex items-center gap-1 text-[10px] shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{toast.undoLabel || 'Undo'}</span>
            </button>
          )}
        </div>
      ))}
    </div>,
    document.body
  );
};

