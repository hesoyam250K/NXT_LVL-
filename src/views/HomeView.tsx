import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Plus,
  RotateCcw,
  Star,
  Target,
} from 'lucide-react';
import {
  ActivityLog,
  AppSection,
  CharacterProfile,
  Goal,
  Habit,
  HabitLog,
  Mission,
  WeeklyBoss,
  WeeklyBossState,
} from '../types/rpg';
import { addDays, formatShortDate, getTodayKey, isHabitScheduledOnDate } from '../utils/date';
import { getCharacterById } from '../utils/characters';
import { WEEKLY_ADVERSARY_ENABLED } from '../utils/boss';
import {
  ACHIEVEMENTS,
  ATTRIBUTE_META,
  calculateLevelState,
  calculateStreaks,
  DIFFICULTY_META,
} from '../utils/progression';
import {
  getCreatureById,
  pickDeterministicCreatureForXp,
} from '../utils/bestiaryData';
import { CreatureSprite } from '../components/CreatureSprite';
import { PixelAvatar, PixelIcon } from '../components/PixelSprites';
import { ComicArrow, ComicStar } from '../components/ComicAccents';
import { WeeklyAdversaryWidget } from '../components/WeeklyAdversaryWidget';

interface HomeViewProps {
  profile: CharacterProfile;
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  activityLogs: ActivityLog[];
  recentlyDefeatedIds?: Record<string, boolean>;
  weeklyBoss: WeeklyBoss;
  weeklyBossState: WeeklyBossState;
  weeklyCompletionsCount: number;
  onClaimWeeklyBossReward: () => void;
  onOpenVictoryCard: () => void;
  onOpenNewMission: () => void;
  onOpenNewHabit: () => void;
  onToggleMission: (missionId: string) => void;
  onUndoMission: (missionId: string) => void;
  onToggleHabitToday: (habitId: string) => void;
  onNavigate: (tab: AppSection) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  missions,
  habits,
  habitLogs,
  goals,
  activityLogs,
  recentlyDefeatedIds,
  weeklyBoss,
  weeklyBossState,
  weeklyCompletionsCount,
  onClaimWeeklyBossReward,
  onOpenVictoryCard,
  onOpenNewMission,
  onOpenNewHabit,
  onToggleMission,
  onUndoMission,
  onToggleHabitToday,
  onNavigate,
}) => {
  const [showProgressDetails, setShowProgressDetails] = useState(false);

  const today = getTodayKey();
  const yesterday = addDays(today, -1);

  const levelState = calculateLevelState(profile.totalXp);
  const { currentStreak } = calculateStreaks(activityLogs, today);
  const character = getCharacterById(profile.archetype, profile.gender);
  const characterAttr = ATTRIBUTE_META[character.attribute];

  const todayActivity = activityLogs.find((a) => a.date === today);
  const yesterdayActivity = activityLogs.find((a) => a.date === yesterday);

  const xpToday = todayActivity?.xpEarned || 0;
  const xpYesterday = yesterdayActivity?.xpEarned || 0;
  const xpDelta = xpToday - xpYesterday;

  // Today's Daily Quests (active today OR completed today)
  const dailyQuestsToday = useMemo(
    () =>
      missions.filter(
        (m) =>
          m.category === 'daily' &&
          ((m.status === 'active' && m.createdDate === today) ||
            (m.status === 'completed' && m.closedDate === today))
      ),
    [missions, today]
  );

  // Today's scheduled Habits
  const todaysHabits = useMemo(
    () => habits.filter((h) => isHabitScheduledOnDate(h, today)),
    [habits, today]
  );

  const todayHabitLogSet = useMemo(
    () => new Set(habitLogs.filter((l) => l.date === today).map((l) => l.habitId)),
    [habitLogs, today]
  );

  const dailyQuestsDone = dailyQuestsToday.filter((m) => m.status === 'completed').length;
  const todaysHabitsDone = todaysHabits.filter((h) => todayHabitLogSet.has(h.id)).length;

  const totalTodayItems = dailyQuestsToday.length + todaysHabits.length;
  const completedTodayItems = dailyQuestsDone + todaysHabitsDone;
  const dailyCompletionPct =
    totalTodayItems > 0 ? Math.round((completedTodayItems / totalTodayItems) * 100) : 0;

  // Rule of Three: Top 3 priority active missions (user-pinned first, then approaching deadlines, then main quests)
  const priorityQuests = useMemo(
    () =>
      missions
        .filter(
          (m) =>
            m.status === 'active' &&
            (Boolean(m.isPriority) || m.category === 'main' || Boolean(m.deadline))
        )
        .sort((a, b) => {
          if (Boolean(a.isPriority) !== Boolean(b.isPriority)) {
            return a.isPriority ? -1 : 1;
          }
          if (Boolean(a.deadline) !== Boolean(b.deadline)) {
            return a.deadline ? -1 : 1;
          }
          if (a.deadline && b.deadline && a.deadline !== b.deadline) {
            return a.deadline.localeCompare(b.deadline);
          }
          if (a.category === 'main' && b.category !== 'main') return -1;
          if (b.category === 'main' && a.category !== 'main') return 1;
          return b.createdAt.localeCompare(a.createdAt);
        })
        .slice(0, 3),
    [missions]
  );

  const priorityIdSet = useMemo(
    () => new Set(priorityQuests.map((m) => m.id)),
    [priorityQuests]
  );

  // Unified Today's Activities (excluding any daily quest already spotlighted in Priority Top 3 to avoid duplication)
  const unifiedTodayDailyQuests = useMemo(
    () => dailyQuestsToday.filter((m) => !priorityIdSet.has(m.id)),
    [dailyQuestsToday, priorityIdSet]
  );

  // Most recent unlocked achievement for compact subordinate highlight
  const latestAchievement = useMemo(() => {
    const entries = Object.entries(profile.unlockedAchievements);
    if (entries.length === 0) return null;
    entries.sort((a, b) => b[1].localeCompare(a[1]));
    const [latestId] = entries[0];
    return ACHIEVEMENTS.find((a) => a.id === latestId) || null;
  }, [profile.unlockedAchievements]);

  const activeGoalsCount = goals.filter((g) => g.status === 'active').length;
  const activeMissionsCount = missions.filter((m) => m.status === 'active').length;
  const isBrandNewUser = missions.length === 0 && habits.length === 0;

  return (
    <div className="space-y-4">
      {/* A. Compact Character Overview */}
      <section className="notebook-entry p-4 sm:p-5">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigate('character')}
            className="border-2 border-[var(--rpg-ink)] shadow-[3px_3px_0_var(--rpg-ink)] shrink-0 hover:border-[var(--rpg-accent)] transition-transform active:translate-y-0.5 cursor-pointer"
            aria-label="Open character profile"
          >
            <PixelAvatar
              archetype={profile.archetype}
              gender={profile.gender}
              size={64}
            />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-extrabold text-[var(--rpg-text)] truncate">
                  {profile.name}
                </h1>
                <p className="text-xs text-[var(--rpg-muted)] truncate">
                  <span className="font-bold" style={{ color: character.color }}>
                    {character.name}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span style={{ color: characterAttr.color }}>{characterAttr.label}</span>
                  <span aria-hidden="true"> · </span>
                  <span style={{ color: levelState.rank.color }}>{levelState.rank.name}</span>
                </p>
              </div>

              <div className="rpg-panel-inner px-2.5 py-1 border-[var(--rpg-gold)] shrink-0">
                <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num">
                  LV.{levelState.level}
                </span>
              </div>
            </div>

            {/* Single EXP Progress Bar */}
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--rpg-muted)] mb-1">
                <span>
                  {levelState.isMaxLevel
                    ? 'Max Level'
                    : `${levelState.currentLevelXp} / ${levelState.nextLevelRequiredXp} XP to Lv.${levelState.level + 1}`}
                </span>
                <span className="font-semibold text-[var(--rpg-accent-hi)]">
                  {levelState.progressPercent}%
                </span>
              </div>
              <div
                className="rpg-bar-track h-3.5 w-full"
                role="progressbar"
                aria-valuenow={levelState.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-[var(--rpg-accent)] rpg-bar-segments transition-[width] duration-300"
                  style={{ width: `${levelState.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* First-Time Starter Hint (shown only until first quest or habit exists) */}
      {isBrandNewUser && (
        <section className="rpg-panel p-4 space-y-2.5 border-[var(--rpg-accent)]">
          <p className="font-display text-sm font-bold text-[var(--rpg-text)]">
            Welcome to your journal
          </p>
          <p className="text-xs text-[var(--rpg-muted)] leading-relaxed">
            Start small: add one quest for today or one daily habit. Check it off to earn XP and build your streak.
          </p>
          <div className="flex flex-wrap gap-2 pt-0.5">
            <button
              type="button"
              onClick={onOpenNewMission}
              className="rpg-btn rpg-btn-primary text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Quest</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewHabit}
              className="rpg-btn text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Habit</span>
            </button>
          </div>
        </section>
      )}

      {/* B. Today's Progress */}
      <section className="rpg-panel p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-sm font-bold text-[var(--rpg-text)]">
              Today&apos;s Progress
            </span>
            <span className="text-xs text-[var(--rpg-muted)] truncate">
              · {formatShortDate(today)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowProgressDetails((s) => !s)}
            className="min-h-[34px] px-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] cursor-pointer shrink-0"
          >
            <span>{showProgressDetails ? 'Less' : 'Details'}</span>
            {showProgressDetails ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Progress Bar */}
        <div
          className="rpg-bar-track h-3 w-full"
          role="progressbar"
          aria-valuenow={dailyCompletionPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[var(--rpg-gold)] rpg-bar-segments transition-[width] duration-300"
            style={{ width: `${dailyCompletionPct}%` }}
          />
        </div>

        {/* Clean Unboxed Key Metrics Row */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs font-mono-num">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <strong className="text-[var(--rpg-gold-hi)]">+{xpToday} XP</strong>{' '}
              <span className="text-[var(--rpg-muted)]">today</span>
            </span>
            <span className="text-[var(--rpg-border-hi)]" aria-hidden="true">·</span>
            <span>
              <strong className="text-[var(--rpg-text)]">{todayActivity?.missionsCompleted || 0}</strong>{' '}
              <span className="text-[var(--rpg-muted)]">quests</span>
            </span>
            <span className="text-[var(--rpg-border-hi)]" aria-hidden="true">·</span>
            <span>
              <strong className="text-[var(--rpg-accent-hi)]">
                {todaysHabitsDone}/{todaysHabits.length}
              </strong>{' '}
              <span className="text-[var(--rpg-muted)]">habits</span>
            </span>
          </div>

          <div className="inline-flex items-center gap-1 font-semibold text-[var(--rpg-danger)]">
            <Flame className="w-3.5 h-3.5" />
            <span>{currentStreak}d streak</span>
          </div>
        </div>

        {showProgressDetails && (
          <div className="pt-2 border-t border-[var(--rpg-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--rpg-muted)]">
            <span>
              Daily Completion: <strong className="text-[var(--rpg-text)]">{dailyCompletionPct}%</strong>{' '}
              ({completedTodayItems}/{totalTodayItems})
            </span>
            <span>
              Goal: <strong className="font-mono-num text-[var(--rpg-text)]">{xpToday}/{profile.settings.dailyXpTarget} XP</strong>
              {' · '}
              {xpDelta > 0
                ? `+${xpDelta} vs yesterday`
                : xpDelta < 0
                ? `${Math.abs(xpDelta)} behind yesterday`
                : 'Even with yesterday'}
            </span>
          </div>
        )}
      </section>

      {/* C. Rule of Three — Priority Quests */}
      {(priorityQuests.length > 0 || activeMissionsCount > 0) && (
        <section className="notebook-entry p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-[var(--rpg-gold)] fill-[var(--rpg-gold)] shrink-0" />
              <h2 className="font-display text-base font-bold text-[var(--rpg-text)]">
                Priority Quests
              </h2>
              <span className="text-xs text-[var(--rpg-muted)] font-mono-num">
                ({priorityQuests.length}/3)
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('quests')}
              className="min-h-[36px] px-2 -mr-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] shrink-0 cursor-pointer"
            >
              <span>View all ({activeMissionsCount})</span>
              <ComicArrow size={13} color="var(--rpg-gold)" />
            </button>
          </div>

          {priorityQuests.length === 0 ? (
            <p className="text-xs text-[var(--rpg-muted)] py-1">
              Pin up to 3 important quests from{' '}
              <button
                type="button"
                onClick={() => onNavigate('quests')}
                className="underline text-[var(--rpg-gold-hi)] cursor-pointer"
              >
                Quests
              </button>{' '}
              or add a deadline to spotlight them here.
            </p>
          ) : (
            <ul className="space-y-2">
              {priorityQuests.map((mission) => {
                const diff = DIFFICULTY_META[mission.difficulty];
                const creature =
                  getCreatureById(mission.creatureId) ||
                  pickDeterministicCreatureForXp(mission.xpReward, mission.id);
                return (
                  <li key={mission.id}>
                    <button
                      type="button"
                      onClick={() => onToggleMission(mission.id)}
                      className="rpg-interactive w-full min-h-[54px] px-3 py-2 flex items-center justify-between gap-2.5 text-left bg-[var(--rpg-panel-inner)] border-2 border-[var(--rpg-border-hi)] shadow-[2px_2px_0_var(--rpg-ink)] hover:border-[var(--rpg-gold)] cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 shrink-0 border-2 border-[var(--rpg-border-hi)] bg-[var(--rpg-bg)]" />
                        <CreatureSprite creature={creature} size={36} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--rpg-text)] truncate">
                            {mission.title}
                          </p>
                          <p className="text-[11px] text-[var(--rpg-muted)] truncate">
                            <span>{creature.name}</span>
                            {' · '}
                            <span style={{ color: diff.color }}>{diff.label}</span>
                            {' · '}
                            <span>{ATTRIBUTE_META[mission.attribute].label}</span>
                            {mission.deadline ? ` · Due ${formatShortDate(mission.deadline)}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="font-pixel text-[11px] text-[var(--rpg-gold-hi)] font-mono-num shrink-0">
                        +{mission.xpReward}XP
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* D. Unified Today's Activities (Daily Quests + Scheduled Habits) */}
      <section className="notebook-entry p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--rpg-text)]">
              Today&apos;s Activities
            </h2>
            <p className="text-[11px] text-[var(--rpg-muted)]">
              One tap to complete · Tap again to undo
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenNewMission}
              className="rpg-btn rpg-btn-primary text-xs min-h-[38px] px-2.5 py-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Quest</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewHabit}
              className="rpg-btn text-xs min-h-[38px] px-2.5 py-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Habit</span>
            </button>
          </div>
        </div>

        {unifiedTodayDailyQuests.length === 0 && todaysHabits.length === 0 ? (
          <div className="py-4 text-center space-y-2 border-t border-[var(--rpg-border)]">
            <p className="text-xs text-[var(--rpg-muted)]">
              Nothing scheduled for today yet.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {/* Today's Daily Quests */}
            {unifiedTodayDailyQuests.map((mission) => {
              const done = mission.status === 'completed';
              const creature =
                getCreatureById(mission.creatureId) ||
                pickDeterministicCreatureForXp(mission.xpReward, mission.id);
              return (
                <li key={mission.id}>
                  <button
                    type="button"
                    onClick={() =>
                      done ? onUndoMission(mission.id) : onToggleMission(mission.id)
                    }
                    className={`rpg-interactive w-full min-h-[54px] px-3 py-2 flex items-center justify-between gap-2.5 text-left border-2 shadow-[2px_2px_0_var(--rpg-ink)] cursor-pointer ${
                      done
                        ? 'bg-[var(--rpg-surface)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                        : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border-hi)] hover:border-[var(--rpg-accent)] text-[var(--rpg-text)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 shrink-0 border-2 flex items-center justify-center ${
                          done
                            ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                            : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)]'
                        }`}
                      >
                        {done && <Check className="w-4 h-4 stroke-[3]" />}
                      </span>
                      <CreatureSprite
                        creature={creature}
                        size={36}
                        defeated={done}
                        justDefeated={Boolean(recentlyDefeatedIds?.[mission.id])}
                      />
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold truncate ${done ? 'line-through' : ''}`}>
                          {mission.title}
                        </p>
                        <p className="text-[11px] text-[var(--rpg-muted)] truncate">
                          {creature.name} · {ATTRIBUTE_META[mission.attribute].label}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`font-pixel text-[11px] font-mono-num shrink-0 inline-flex items-center gap-1 ${
                        done ? 'text-[var(--rpg-accent-hi)]' : 'text-[var(--rpg-gold-hi)]'
                      }`}
                    >
                      {done ? (
                        <>
                          <RotateCcw className="w-3 h-3" />
                          <span>UNDO</span>
                        </>
                      ) : (
                        `+${mission.xpReward}XP`
                      )}
                    </span>
                  </button>
                </li>
              );
            })}

            {/* Today's Scheduled Habits */}
            {todaysHabits.map((habit) => {
              const done = todayHabitLogSet.has(habit.id);
              const creature =
                getCreatureById(habit.creatureId) ||
                pickDeterministicCreatureForXp(habit.xpReward, habit.id);
              return (
                <li key={habit.id}>
                  <button
                    type="button"
                    onClick={() => onToggleHabitToday(habit.id)}
                    className={`rpg-interactive w-full min-h-[54px] px-3 py-2 flex items-center justify-between gap-2.5 text-left border-2 shadow-[2px_2px_0_var(--rpg-ink)] cursor-pointer ${
                      done
                        ? 'bg-[var(--rpg-surface)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                        : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border-hi)] hover:border-[var(--rpg-accent)] text-[var(--rpg-text)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 shrink-0 border-2 flex items-center justify-center ${
                          done
                            ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                            : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)]'
                        }`}
                      >
                        {done && <Check className="w-4 h-4 stroke-[3]" />}
                      </span>
                      <CreatureSprite
                        creature={creature}
                        size={36}
                        defeated={done}
                        justDefeated={Boolean(recentlyDefeatedIds?.[habit.id])}
                      />
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold truncate ${done ? 'line-through' : ''}`}>
                          {habit.title}
                        </p>
                        <p className="text-[11px] text-[var(--rpg-muted)] truncate">
                          {creature.name} · {ATTRIBUTE_META[habit.attribute].label}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`font-pixel text-[11px] font-mono-num shrink-0 ${
                        done ? 'text-[var(--rpg-accent-hi)]' : 'text-[var(--rpg-gold-hi)]'
                      }`}
                    >
                      {done ? 'DONE' : `+${habit.xpReward}XP`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="pt-1 flex items-center justify-between text-xs text-[var(--rpg-muted)]">
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="inline-flex items-center gap-1.5 hover:text-[var(--rpg-text)] cursor-pointer py-1"
          >
            <Target className="w-3.5 h-3.5 text-[var(--rpg-gold)]" />
            <span>Goals ({activeGoalsCount})</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('habits')}
            className="inline-flex items-center gap-1 hover:text-[var(--rpg-text)] cursor-pointer py-1"
          >
            <span>All Habits</span>
            <ComicArrow size={12} color="var(--rpg-accent)" />
          </button>
        </div>
      </section>

      {/* E. Secondary / Subordinate: Weekly Adversary (feature-flagged) & Recent Milestone */}
      {WEEKLY_ADVERSARY_ENABLED && (
        <WeeklyAdversaryWidget
          boss={weeklyBoss}
          state={weeklyBossState}
          weeklyCompletionsCount={weeklyCompletionsCount}
          onClaimReward={onClaimWeeklyBossReward}
          onOpenCard={onOpenVictoryCard}
        />
      )}

      {latestAchievement && (
        <button
          type="button"
          onClick={() => onNavigate('stats')}
          className="w-full rpg-panel px-4 py-3 flex items-center justify-between gap-3 text-left hover:border-[var(--rpg-gold)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <PixelIcon name={latestAchievement.icon} size={18} color={latestAchievement.accent} />
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--rpg-muted)]">Latest Achievement</p>
              <p className="text-xs font-bold text-[var(--rpg-text)] truncate">
                {latestAchievement.title} — {latestAchievement.description}
              </p>
            </div>
          </div>
          <ComicStar size={13} color="var(--rpg-gold)" className="shrink-0" />
        </button>
      )}
    </div>
  );
};
