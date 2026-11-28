import React from 'react';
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
  if (newLevel === null) return null;

  const rank = getRankForLevel(newLevel);
  const milestone = MILESTONE_REWARDS.find((m) => m.level === newLevel);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="rpg-panel-gold w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain p-5 sm:p-6 text-center animate-comic-burst">
        <div className="flex justify-center mb-3">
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
          Continue
        </button>
      </div>
    </div>
  );
};
