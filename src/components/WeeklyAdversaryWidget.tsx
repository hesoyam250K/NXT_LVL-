import React from 'react';
import { Shield, Swords, Trophy } from 'lucide-react';
import { WeeklyBoss, WeeklyBossState } from '../types/rpg';
import { ComicStar } from './ComicAccents';
import { PixelIcon } from './PixelSprites';

interface WeeklyAdversaryWidgetProps {
  boss: WeeklyBoss;
  state: WeeklyBossState;
  onClaimReward: () => void;
  onOpenCard?: () => void;
}

export const WeeklyAdversaryWidget: React.FC<WeeklyAdversaryWidgetProps> = ({
  boss,
  state,
  onClaimReward,
  onOpenCard,
}) => {
  const hpPct = Math.max(0, Math.min(100, Math.round((state.currentHealth / state.maxHealth) * 100)));
  const isDefeated = state.defeated || state.currentHealth <= 0;

  return (
    <section className="notebook-entry p-4 sm:p-5 space-y-3.5 border-2 border-[var(--rpg-border-hi)] bg-[var(--rpg-panel)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Swords className="w-5 h-5 text-[var(--rpg-danger)] shrink-0" />
          <div>
            <span className="font-pixel text-[10px] text-[var(--rpg-danger)] uppercase tracking-wider">
              The Weekly Adversary
            </span>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--rpg-text)]">
              {boss.name}
            </h2>
          </div>
        </div>

        <div className="rpg-panel-inner px-2.5 py-1 border-[var(--rpg-danger)] shrink-0">
          <span className="font-pixel text-xs text-[var(--rpg-danger)] font-mono-num">
            {isDefeated ? 'DEFEATED' : `${hpPct}% HP`}
          </span>
        </div>
      </div>

      <p className="text-xs text-[var(--rpg-muted)] italic">
        &ldquo;{boss.description}&rdquo;
      </p>

      {/* Boss Health Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs font-mono-num text-[var(--rpg-muted)]">
          <span className="font-semibold text-[var(--rpg-text)]">{boss.title}</span>
          <span>
            {Math.max(0, state.currentHealth)} / {state.maxHealth} HP
          </span>
        </div>
        <div
          className="rpg-bar-track h-4 w-full"
          role="progressbar"
          aria-valuenow={hpPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`h-full transition-[width] duration-300 rpg-bar-segments ${
              isDefeated ? 'bg-[var(--rpg-accent)]' : 'bg-[var(--rpg-danger)]'
            }`}
            style={{ width: `${hpPct}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 text-xs text-[var(--rpg-muted)]">
          <Shield className="w-3.5 h-3.5 text-[var(--rpg-gold)]" />
          <span>Reward: <strong className="text-[var(--rpg-gold-hi)]">+{boss.rewardXp} XP</strong> + &ldquo;{boss.rewardTitle}&rdquo;</span>
        </div>

        {isDefeated && !state.rewardClaimed ? (
          <button
            type="button"
            onClick={onClaimReward}
            className="rpg-btn rpg-btn-gold text-xs px-3 py-1.5 animate-bounce"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Claim Victory Reward</span>
          </button>
        ) : isDefeated && state.rewardClaimed && onOpenCard ? (
          <button
            type="button"
            onClick={onOpenCard}
            className="rpg-btn text-xs px-3 py-1.5"
          >
            <ComicStar size={12} color="var(--rpg-gold)" />
            <span>View Victory Card</span>
          </button>
        ) : (
          <span className="text-xs text-[var(--rpg-muted)] font-mono-num">
            Complete daily quests &amp; habits to strike the boss!
          </span>
        )}
      </div>
    </section>
  );
};
