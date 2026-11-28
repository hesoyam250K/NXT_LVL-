import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { ArchetypeId, Gender } from '../types/rpg';
import { getRankForLevel, MILESTONE_REWARDS } from '../utils/progression';
import { PixelAvatar, PixelIcon } from './PixelSprites';
import { ComicStar, InkDivider } from './ComicAccents';

interface LevelUpModalProps {
  newLevel: number | null;
  archetype: ArchetypeId;
  gender: Gender;
  onClose: () => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  newLevel,
  archetype,
  gender,
  onClose,
}) => {
  const [dragY, setDragY] = useState(0);
  const touchStartYRef = useRef(0);
  const touchCurrentYRef = useRef(0);

  // Background scroll locking
  useEffect(() => {
    if (newLevel === null) return;
    const scrollY = window.scrollY;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
      window.scrollTo(0, scrollY);
    };
  }, [newLevel]);

  if (newLevel === null) return null;

  const rank = getRankForLevel(newLevel);
  const milestone = MILESTONE_REWARDS.find((m) => m.level === newLevel);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
    touchCurrentYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const currentY = e.touches[0].clientY;
    const deltaY = currentY - touchStartYRef.current;
    if (deltaY > 0) {
      touchCurrentYRef.current = currentY;
      setDragY(deltaY);
    } else {
      setDragY(0);
    }
  };

  const handleTouchEnd = () => {
    const deltaY = touchCurrentYRef.current - touchStartYRef.current;
    if (deltaY > 75) {
      setDragY(200);
      setTimeout(() => {
        setDragY(0);
        onClose();
      }, 100);
    } else {
      setDragY(0);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 p-0 sm:p-4 backdrop-blur-[2px] animate-fade-in"
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
          transition: dragY > 0 ? 'none' : 'transform 180ms ease',
        }}
        className="rpg-panel-gold w-full sm:max-w-sm max-h-[92dvh] overflow-y-auto overscroll-contain p-5 sm:p-6 text-center animate-comic-burst rounded-t-2xl sm:rounded-sm shadow-[6px_6px_0_var(--rpg-ink)] relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden -mt-2 pb-3 flex justify-center cursor-grab active:cursor-grabbing">
          <div className="w-12 h-1.5 rounded-full bg-[var(--rpg-gold)] opacity-70" />
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex justify-center mb-3 mt-1">
          <div className="border-2 border-[var(--rpg-ink)] shadow-[4px_4px_0_var(--rpg-ink)] bg-[var(--rpg-panel-inner)] p-1.5 inline-flex items-center justify-center animate-pixel-float">
            <PixelAvatar archetype={archetype} gender={gender} size={88} />
          </div>
        </div>

        <div className="inline-flex items-center justify-center gap-2">
          <ComicStar size={14} color="var(--rpg-gold)" />
          <p className="font-pixel text-xs text-[var(--rpg-gold-hi)] tracking-wider">
            LEVEL UP!
          </p>
          <ComicStar size={14} color="var(--rpg-gold)" />
        </div>

        <h2 className="font-display text-3xl font-extrabold text-[var(--rpg-text)] mt-1 font-mono-num">
          Level {newLevel}
        </h2>
        <p className="mt-1 text-sm font-semibold" style={{ color: rank.color }}>
          Rank: {rank.name}
        </p>

        {milestone && (
          <>
            <InkDivider accent="var(--rpg-gold)" className="my-3" />
            <div className="notebook-entry p-3 text-left border-[var(--rpg-gold)]">
              <div className="flex items-center gap-2 font-pixel text-[11px] text-[var(--rpg-gold-hi)]">
                <PixelIcon name="crown" size={16} />
                <span>Title Unlocked</span>
              </div>
              <p className="mt-1.5 font-display text-sm font-bold text-[var(--rpg-text)]">
                {milestone.rewardTitle}
              </p>
              <p className="mt-0.5 text-xs text-[var(--rpg-muted)]">{milestone.description}</p>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="rpg-btn rpg-btn-primary w-full mt-5"
        >
          Continue Adventure
        </button>
      </div>
    </div>,
    document.body
  );
};
