import React, { useMemo, useState } from 'react';
import { ArrowLeft, Lock, Skull } from 'lucide-react';
import {
  ActivityLog,
  CharacterProfile,
  Goal,
  Habit,
  HabitLog,
  Mission,
} from '../types/rpg';
import {
  BESTIARY_CREATURES,
  BESTIARY_TIERS,
  BESTIARY_TIER_MAP,
  BestiaryCreature,
  BestiaryTier,
  CREATURES_BY_TIER,
  computeBestiaryStats,
} from '../utils/bestiaryData';
import { formatShortDate } from '../utils/date';
import { CreatureSprite } from '../components/CreatureSprite';
import { ComicStar, HandUnderline } from '../components/ComicAccents';
import { BottomSheetModal } from '../components/BottomSheetModal';

interface BestiaryViewProps {
  profile: CharacterProfile;
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  activityLogs: ActivityLog[];
  onBack: () => void;
}

export const BestiaryView: React.FC<BestiaryViewProps> = ({
  profile,
  missions,
  habits,
  habitLogs,
  goals,
  activityLogs,
  onBack,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | BestiaryTier>('all');
  const [selectedCreature, setSelectedCreature] = useState<BestiaryCreature | null>(null);

  const stats = useMemo(
    () =>
      computeBestiaryStats({
        profile,
        missions,
        habits,
        habitLogs,
        goals,
        activityLogs,
      }),
    [profile, missions, habits, habitLogs, goals, activityLogs]
  );

  const totalCount = BESTIARY_CREATURES.length;
  const discoveredPct = Math.round((stats.discoveredCount / totalCount) * 100);

  const visibleTiers =
    tierFilter === 'all'
      ? BESTIARY_TIERS
      : BESTIARY_TIERS.filter((t) => t.tier === tierFilter);

  const selectedStat = selectedCreature ? stats.byCreature[selectedCreature.id] : undefined;
  const selectedTierMeta = selectedCreature ? BESTIARY_TIER_MAP[selectedCreature.tier] : null;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] rpg-panel flex items-center justify-center cursor-pointer shrink-0"
          aria-label="Back to character"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rpg-text)]">
            Monster Codex
          </h1>
          <HandUnderline color="var(--rpg-gold)" className="w-28" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5">
            Defeat quests, habits, and goal bosses to catalog every creature
          </p>
        </div>
      </div>

      {/* Discovery Progress Overview */}
      <section className="notebook-entry p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <ComicStar size={14} color="var(--rpg-gold)" />
            <span className="font-display text-sm font-extrabold text-[var(--rpg-text)]">
              Compendium Progress
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono-num">
            <span>
              <strong className="text-[var(--rpg-gold-hi)]">{stats.discoveredCount}</strong>
              <span className="text-[var(--rpg-muted)]"> / {totalCount} discovered</span>
            </span>
            <span className="text-[var(--rpg-border-hi)]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Skull className="w-3.5 h-3.5 text-[var(--rpg-accent-hi)]" />
              <strong className="text-[var(--rpg-accent-hi)]">{stats.totalDefeats}</strong>
              <span className="text-[var(--rpg-muted)]">defeats</span>
            </span>
          </div>
        </div>

        <div
          className="rpg-bar-track h-3.5 w-full"
          role="progressbar"
          aria-valuenow={discoveredPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[var(--rpg-gold)] rpg-bar-segments transition-[width] duration-300"
            style={{ width: `${discoveredPct}%` }}
          />
        </div>
      </section>

      {/* Tier Filter Bar */}
      <div className="rpg-panel p-1.5 grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        <button
          type="button"
          onClick={() => setTierFilter('all')}
          className={`min-h-[38px] px-2 text-xs font-display font-bold border-2 cursor-pointer ${
            tierFilter === 'all'
              ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
              : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
          }`}
        >
          All (30)
        </button>
        {BESTIARY_TIERS.map((tier) => {
          const tierCreatures = CREATURES_BY_TIER[tier.tier];
          const tierDiscovered = tierCreatures.filter(
            (c) => stats.byCreature[c.id]?.discovered
          ).length;
          const active = tierFilter === tier.tier;
          return (
            <button
              key={tier.tier}
              type="button"
              onClick={() => setTierFilter(tier.tier)}
              className={`min-h-[38px] px-1.5 text-xs font-display font-bold border-2 cursor-pointer ${
                active
                  ? 'bg-[var(--rpg-surface)] text-[var(--rpg-text)] shadow-[2px_2px_0_var(--rpg-ink)]'
                  : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
              }`}
              style={{ borderColor: active ? tier.color : undefined }}
            >
              T{tier.roman} ({tierDiscovered}/6)
            </button>
          );
        })}
      </div>

      {/* Tier Sections */}
      <div className="space-y-5">
        {visibleTiers.map((tierMeta) => {
          const creatures = CREATURES_BY_TIER[tierMeta.tier];
          const tierDiscovered = creatures.filter(
            (c) => stats.byCreature[c.id]?.discovered
          ).length;

          return (
            <section key={tierMeta.tier} className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2 px-0.5">
                <div className="min-w-0">
                  <h2
                    className="font-display text-base font-extrabold"
                    style={{ color: tierMeta.color }}
                  >
                    Tier {tierMeta.roman} — {tierMeta.name}
                  </h2>
                  <p className="text-[11px] text-[var(--rpg-muted)]">
                    {tierMeta.description}
                  </p>
                </div>
                <span className="text-xs font-mono-num text-[var(--rpg-muted)] shrink-0">
                  {tierDiscovered}/6 · {tierMeta.xpLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {creatures.map((creature) => {
                  const cStat = stats.byCreature[creature.id];
                  const discovered = Boolean(cStat?.discovered);

                  if (!discovered) {
                    return (
                      <div
                        key={creature.id}
                        className="rpg-panel p-3 flex flex-col items-center text-center gap-2 bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] opacity-80"
                      >
                        <CreatureSprite creature={creature} size={84} locked />
                        <div className="space-y-0.5 w-full">
                          <div className="flex items-center justify-center gap-1 text-[var(--rpg-muted)]">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span className="font-pixel text-xs tracking-wider">???</span>
                          </div>
                          <p
                            className="text-[10px] font-semibold"
                            style={{ color: tierMeta.color }}
                          >
                            Tier {tierMeta.roman} · {tierMeta.xpLabel}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  const firstDateShort = cStat?.firstDiscoveredAt
                    ? formatShortDate(cStat.firstDiscoveredAt.slice(0, 10))
                    : null;
                  const { slayerRank } = cStat;

                  return (
                    <button
                      key={creature.id}
                      type="button"
                      onClick={() => setSelectedCreature(creature)}
                      className="notebook-entry rpg-interactive p-3 flex flex-col items-center text-center gap-2 hover:border-[var(--rpg-gold)] cursor-pointer"
                    >
                      <CreatureSprite
                        creature={creature}
                        size={84}
                        showTierGlow
                      />
                      <div className="min-w-0 w-full space-y-1.5">
                        <h3 className="font-display text-sm font-extrabold text-[var(--rpg-text)] truncate">
                          {creature.name}
                        </h3>
                        <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono-num">
                          <span
                            className="px-1.5 py-0.5 border border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] font-semibold"
                            style={{ color: tierMeta.color }}
                          >
                            Tier {tierMeta.roman}
                          </span>
                          <span className="text-[var(--rpg-accent-hi)] font-bold">
                            {cStat.defeats} defeated
                          </span>
                        </div>
                        <div className="flex items-center justify-center">
                          <span
                            className="inline-block px-1.5 py-0.5 text-[10px] font-display font-extrabold border-2 bg-[var(--rpg-panel-inner)] uppercase tracking-wide"
                            style={{
                              borderColor: slayerRank.color,
                              color: slayerRank.color,
                            }}
                          >
                            {slayerRank.label}
                          </span>
                        </div>
                        {slayerRank.isMastered ? (
                          <p
                            className="text-[10px] font-pixel font-bold tracking-wider"
                            style={{ color: slayerRank.color }}
                          >
                            MAX RANK — MASTERED
                          </p>
                        ) : (
                          <div className="space-y-1 text-left">
                            <div className="flex items-center justify-between gap-1 text-[9px] font-mono-num text-[var(--rpg-muted)]">
                              <span className="shrink-0">
                                {cStat.defeats}/{slayerRank.nextThreshold}
                              </span>
                              <span className="truncate">
                                {slayerRank.remainingToNext} to {slayerRank.nextRankLabel}
                              </span>
                            </div>
                            <div
                              className="rpg-bar-track h-2 w-full"
                              role="progressbar"
                              aria-valuenow={slayerRank.progressPercent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`${creature.name} slayer rank progress`}
                            >
                              <div
                                className="h-full rpg-bar-segments transition-[width] duration-300"
                                style={{
                                  width: `${slayerRank.progressPercent}%`,
                                  backgroundColor: slayerRank.color,
                                }}
                              />
                            </div>
                          </div>
                        )}
                        <p className="text-[11px] text-[var(--rpg-muted)] line-clamp-2 leading-snug">
                          {creature.lore}
                        </p>
                        {firstDateShort && (
                          <p className="text-[10px] font-mono-num text-[var(--rpg-muted)]">
                            Found {firstDateShort}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Creature Detail Inspect Sheet */}
      <BottomSheetModal
        isOpen={Boolean(selectedCreature)}
        onClose={() => setSelectedCreature(null)}
        title={selectedCreature ? selectedCreature.name : ''}
        titleAccentColor={selectedTierMeta?.color || 'var(--rpg-gold-hi)'}
        maxWidthClass="max-w-sm"
      >
        {selectedCreature && selectedStat && selectedTierMeta && (
          <div className="space-y-4">
            <div className="flex flex-col items-center text-center gap-3">
              <CreatureSprite creature={selectedCreature} size={136} showTierGlow />
              <div className="space-y-1">
                <p
                  className="font-pixel text-[11px] font-bold tracking-wider"
                  style={{ color: selectedTierMeta.color }}
                >
                  TIER {selectedTierMeta.roman} · {selectedCreature.tierName.toUpperCase()}
                </p>
                <h3 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
                  {selectedCreature.name}
                </h3>
              </div>
            </div>

            <div className="rpg-panel-inner p-3 text-xs text-[var(--rpg-text)] leading-relaxed">
              {selectedCreature.lore}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rpg-panel-inner p-3">
                <p className="text-[var(--rpg-muted)]">Total Defeats</p>
                <p className="mt-1 font-mono-num text-base font-bold text-[var(--rpg-accent-hi)]">
                  {selectedStat.defeats}
                </p>
              </div>
              <div className="rpg-panel-inner p-3">
                <p className="text-[var(--rpg-muted)]">First Discovered</p>
                <p className="mt-1 font-mono-num text-sm font-bold text-[var(--rpg-gold-hi)]">
                  {selectedStat.firstDiscoveredAt
                    ? formatShortDate(selectedStat.firstDiscoveredAt.slice(0, 10))
                    : 'Recorded'}
                </p>
              </div>
            </div>

            <div className="rpg-panel-inner p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--rpg-muted)]">Slayer Rank</span>
                <span
                  className="px-2 py-0.5 text-[11px] font-display font-extrabold border-2 bg-[var(--rpg-surface)] uppercase tracking-wide"
                  style={{
                    borderColor: selectedStat.slayerRank.color,
                    color: selectedStat.slayerRank.color,
                  }}
                >
                  {selectedStat.slayerRank.label}
                </span>
              </div>

              {selectedStat.slayerRank.isMastered ? (
                <div
                  className="py-1.5 px-2 border-2 text-center font-pixel text-[11px] font-bold tracking-wider bg-[var(--rpg-surface)]"
                  style={{
                    borderColor: selectedStat.slayerRank.color,
                    color: selectedStat.slayerRank.color,
                  }}
                >
                  MAX RANK — MASTERED
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                    <span className="text-[var(--rpg-text)] font-semibold">
                      {selectedStat.defeats} / {selectedStat.slayerRank.nextThreshold} defeats
                    </span>
                    <span className="text-[var(--rpg-muted)]">
                      {selectedStat.slayerRank.remainingToNext}{' '}
                      {selectedStat.slayerRank.remainingToNext === 1 ? 'defeat' : 'defeats'} to{' '}
                      {selectedStat.slayerRank.nextRankLabel}
                    </span>
                  </div>
                  <div
                    className="rpg-bar-track h-3 w-full"
                    role="progressbar"
                    aria-valuenow={selectedStat.slayerRank.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Slayer rank progression"
                  >
                    <div
                      className="h-full rpg-bar-segments transition-[width] duration-300"
                      style={{
                        width: `${selectedStat.slayerRank.progressPercent}%`,
                        backgroundColor: selectedStat.slayerRank.color,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="rpg-panel-inner p-2.5 text-[11px] text-[var(--rpg-muted)] text-center font-mono-num">
              Encountered in {selectedCreature.xpLabel} activities
            </div>
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
};
