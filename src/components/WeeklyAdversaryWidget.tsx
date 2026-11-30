import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Shield, Swords, Trophy } from 'lucide-react';
import { WeeklyBoss, WeeklyBossState } from '../types/rpg';
import { getWeekCycleBounds, WEEKLY_ADVERSARY_ENABLED } from '../utils/boss';
import { ComicStar } from './ComicAccents';

interface WeeklyAdversaryWidgetProps {
  boss: WeeklyBoss;
  state: WeeklyBossState;
  weeklyCompletionsCount: number;
  onClaimReward: () => void;
  onOpenCard?: () => void;
}

export const WeeklyAdversaryWidget: React.FC<WeeklyAdversaryWidgetProps> = ({
  boss,
  state,
  weeklyCompletionsCount,
  onClaimReward,
  onOpenCard,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!WEEKLY_ADVERSARY_ENABLED) return null;

  const hpPct = Math.max(
    0,
    Math.min(100, Math.round((state.currentHealth / Math.max(1, state.maxHealth)) * 100))
  );
  const defeatedPct = 100 - hpPct;
  const isDefeated = state.defeated || state.currentHealth <= 0;
  const { daysRemaining } = useMemo(() => getWeekCycleBounds(), []);

  return (
    <section className="rpg-panel p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
        >
          <Swords className="w-4 h-4 text-[var(--rpg-danger)] shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] text-[var(--rpg-muted)]">
              <span className="font-semibold text-[var(--rpg-danger)]">Weekly Adversary</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {daysRemaining === 0 ? 'Ends tonight' : `${daysRemaining}d left`}
              </span>
            </div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[var(--rpg-text)] truncate">
              {boss.name}
            </h2>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`font-pixel text-[11px] font-mono-num ${
              isDefeated ? 'text-[var(--rpg-accent-hi)]' : 'text-[var(--rpg-danger)]'
            }`}
          >
            {isDefeated ? 'DEFEATED' : `${defeatedPct}%`}
          </span>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Hide boss details' : 'Show boss details'}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] cursor-pointer"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Boss Health Bar */}
      <div className="space-y-1">
        <div
          className="rpg-bar-track h-3.5 w-full"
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
        <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--rpg-muted)]">
          <span>{Math.max(0, state.currentHealth)} / {state.maxHealth} HP left</span>
          <span>{weeklyCompletionsCount} strikes this week</span>
        </div>
      </div>

      {/* Action / Claim Strip */}
      {isDefeated && !state.rewardClaimed ? (
        <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--rpg-gold-hi)]">
            Boss defeated — claim your reward!
          </span>
          <button
            type="button"
            onClick={onClaimReward}
            className="rpg-btn rpg-btn-gold text-xs px-3 py-1.5"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Claim +{boss.rewardXp} XP</span>
          </button>
        </div>
      ) : isDefeated && state.rewardClaimed && onOpenCard ? (
        <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[var(--rpg-accent-hi)] font-medium">
            Reward claimed · &ldquo;{boss.rewardTitle}&rdquo;
          </span>
          <button
            type="button"
            onClick={onOpenCard}
            className="rpg-btn text-xs px-3 py-1.5"
          >
            <ComicStar size={12} color="var(--rpg-gold)" />
            <span>Victory Card</span>
          </button>
        </div>
      ) : null}

      {/* Expandable Details */}
      {expanded && (
        <div className="pt-2 border-t border-[var(--rpg-border)] space-y-1.5 text-xs text-[var(--rpg-muted)]">
          <p className="italic">{boss.description}</p>
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[var(--rpg-gold)] shrink-0" />
            <span>
              Reward: <strong className="text-[var(--rpg-gold-hi)]">+{boss.rewardXp} XP</strong> &amp; title{' '}
              <strong className="text-[var(--rpg-text)]">&ldquo;{boss.rewardTitle}&rdquo;</strong>
            </span>
          </div>
          <p className="text-[11px]">
            Every quest and habit you complete this week deals 15 damage.
          </p>
        </div>
      )}
    </section>
  );
};
