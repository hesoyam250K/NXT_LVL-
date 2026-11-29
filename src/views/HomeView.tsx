import React, { useState } from 'react';
import { Calendar, Check, ChevronDown, ChevronUp, Plus, Target } from 'lucide-react';
import {
  ActivityLog,
  CharacterProfile,
  Goal,
  Habit,
  HabitLog,
  Mission,
  NavTab,
  QuestsSubTab,
  WeeklyBoss,
  WeeklyBossState,
} from '../types/rpg';
import { addDays, getTodayKey, isHabitScheduledOnDate } from '../utils/date';
import {
  ARCHETYPES,
  ATTRIBUTE_META,
  calculateLevelState,
  calculateStreaks,
  DIFFICULTY_META,
} from '../utils/progression';
import { PixelAvatar, PixelIcon } from '../components/PixelSprites';
import { ComicArrow, ComicStar, InkDivider } from '../components/ComicAccents';
import { WeeklyAdversaryWidget } from '../components/WeeklyAdversaryWidget';

interface HomeViewProps {
  profile: CharacterProfile;
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  activityLogs: ActivityLog[];
  weeklyBoss: WeeklyBoss;
  weeklyBossState: WeeklyBossState;
  onClaimWeeklyBossReward: () => void;
  onOpenVictoryCard: () => void;
  onOpenNewMission: () => void;
  onOpenNewHabit: () => void;
  onToggleMission: (missionId: string) => void;
  onToggleHabitToday: (habitId: string) => void;
  onNavigate: (tab: NavTab, questsSub?: QuestsSubTab) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  missions,
  habits,
  habitLogs,
  goals,
  activityLogs,
  weeklyBoss,
  weeklyBossState,
  onClaimWeeklyBossReward,
  onOpenVictoryCard,
  onOpenNewMission,
  onOpenNewHabit,
  onToggleMission,
  onToggleHabitToday,
  onNavigate,
}) => {
  const [showSummaryDetails, setShowSummaryDetails] = useState(false);

  const today = getTodayKey();
  const yesterday = addDays(today, -1);

  const levelState = calculateLevelState(profile.totalXp);
  const { currentStreak } = calculateStreaks(activityLogs, today);
  const archetype = ARCHETYPES.find((a) => a.id === profile.archetype) || ARCHETYPES[0];

  const todayActivity = activityLogs.find((a) => a.date === today);
  const yesterdayActivity = activityLogs.find((a) => a.date === yesterday);

  const xpToday = todayActivity?.xpEarned || 0;
  const xpYesterday = yesterdayActivity?.xpEarned || 0;
  const xpDelta = xpToday - xpYesterday;

  const dailyQuestsToday = missions.filter(
    (m) => m.category === 'daily' && (m.createdDate === today || m.closedDate === today)
  );
  const dailyQuestsDone = dailyQuestsToday.filter((m) => m.status === 'completed').length;

  const todaysHabits = habits.filter((h) => isHabitScheduledOnDate(h, today));
  const todayHabitLogSet = new Set(
    habitLogs.filter((l) => l.date === today).map((l) => l.habitId)
  );
  const todaysHabitsDone = todaysHabits.filter((h) => todayHabitLogSet.has(h.id)).length;

  const totalTodayItems = dailyQuestsToday.length + todaysHabits.length;
  const completedTodayItems = dailyQuestsDone + todaysHabitsDone;
  const dailyCompletionPct =
    totalTodayItems > 0 ? Math.round((completedTodayItems / totalTodayItems) * 100) : 0;

  const priorityQuests = missions
    .filter((m) => m.status === 'active' && (m.category === 'main' || Boolean(m.deadline)))
    .sort((a, b) => {
      if (a.category === 'main' && b.category !== 'main') return -1;
      if (b.category === 'main' && a.category !== 'main') return 1;
      return (a.deadline || '9999').localeCompare(b.deadline || '9999');
    })
    .slice(0, 3);

  const activeGoalsCount = goals.filter((g) => g.status === 'active').length;

  return (
    <div className="space-y-4">
      {/* Hero Journal Plate */}
      <section className="notebook-entry p-4 sm:p-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('character')}
            className="border-2 border-[var(--rpg-ink)] shadow-[3px_3px_0_var(--rpg-ink)] shrink-0 hover:border-[var(--rpg-accent)] transition-transform active:translate-y-0.5"
            aria-label="Open character profile"
          >
            <PixelAvatar
              archetype={profile.archetype}
              gender={profile.gender}
              size={72}
            />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rpg-text)] truncate">
                  {profile.name}
                </h1>
                <p className="text-xs text-[var(--rpg-muted)] truncate">
                  <span className="font-semibold" style={{ color: archetype.color }}>
                    {archetype.name}
                  </span>
                  {' · '}
                  <span>{profile.activeTitle}</span>
                </p>
              </div>
              <div className="rpg-panel-inner px-2.5 py-1 border-[var(--rpg-gold)] shrink-0">
                <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num">
                  LV.{levelState.level}
                </span>
              </div>
            </div>

            <div className="mt-2 flex items-center gap-2 text-xs text-[var(--rpg-muted)]">
              <span className="font-semibold" style={{ color: levelState.rank.color }}>
                {levelState.rank.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{profile.totalXp.toLocaleString()} XP</span>
            </div>

            {/* Arcade Segmented XP Bar */}
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--rpg-muted)] mb-1">
                <span className="font-pixel text-[10px] text-[var(--rpg-accent-hi)]">EXP</span>
                <span>
                  {levelState.isMaxLevel
                    ? 'MAX LEVEL'
                    : `${levelState.currentLevelXp} / ${levelState.nextLevelRequiredXp} XP`}
                </span>
              </div>
              <div
                className="rpg-bar-track h-4 w-full"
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

      {/* Today's Field Notes (Compact Daily Summary) */}
      <section className="rpg-panel p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ComicStar size={14} color="var(--rpg-accent)" />
            <h2 className="font-display text-sm sm:text-base font-bold text-[var(--rpg-text)]">
              Daily Summary
            </h2>
            <span className="font-mono-num text-xs text-[var(--rpg-accent-hi)] font-semibold">
              · {dailyCompletionPct}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowSummaryDetails((s) => !s)}
            className="min-h-[40px] px-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] shrink-0"
          >
            <span>{showSummaryDetails ? 'Less' : 'Details'}</span>
            {showSummaryDetails ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rpg-panel-inner p-3">
            <p className="text-[11px] font-medium text-[var(--rpg-muted)]">XP Today</p>
            <p className="mt-0.5 font-mono-num text-xl font-bold text-[var(--rpg-gold-hi)]">
              +{xpToday}
            </p>
          </div>

          <div className="rpg-panel-inner p-3">
            <p className="text-[11px] font-medium text-[var(--rpg-muted)]">Missions</p>
            <p className="mt-0.5 font-mono-num text-xl font-bold text-[var(--rpg-text)]">
              {todayActivity?.missionsCompleted || 0}
              <span className="text-xs font-normal text-[var(--rpg-muted)]">
                {' '}({dailyQuestsDone}/{dailyQuestsToday.length})
              </span>
            </p>
          </div>

          <div className="rpg-panel-inner p-3">
            <p className="text-[11px] font-medium text-[var(--rpg-muted)]">Habits</p>
            <p className="mt-0.5 font-mono-num text-xl font-bold text-[var(--rpg-accent-hi)]">
              {todaysHabitsDone}/{todaysHabits.length}
            </p>
          </div>

          <div className="rpg-panel-inner p-3">
            <p className="text-[11px] font-medium text-[var(--rpg-muted)]">Streak</p>
            <p className="mt-0.5 font-mono-num text-xl font-bold text-[var(--rpg-danger)]">
              {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>

        {showSummaryDetails && (
          <div className="rpg-panel-inner px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--rpg-muted)]">
              vs Yesterday ({xpYesterday} XP):{' '}
              <strong
                className={
                  xpDelta > 0
                    ? 'text-[var(--rpg-accent-hi)]'
                    : xpDelta < 0
                    ? 'text-[var(--rpg-gold)]'
                    : 'text-[var(--rpg-text)]'
                }
              >
                {xpDelta > 0
                  ? `+${xpDelta} XP ahead`
                  : xpDelta < 0
                  ? `${Math.abs(xpDelta)} XP behind`
                  : 'Even with yesterday'}
              </strong>
            </span>
            <span className="font-mono-num text-[var(--rpg-muted)]">
              Daily Goal: {xpToday}/{profile.settings.dailyXpTarget} XP
            </span>
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={onOpenNewMission}
          className="rpg-btn rpg-btn-primary w-full"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Add Mission</span>
        </button>

        <button
          type="button"
          onClick={onOpenNewHabit}
          className="rpg-btn rpg-btn-secondary w-full"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Add Habit</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('quests', 'goals')}
          className="rpg-btn w-full"
        >
          <Target className="w-4 h-4 text-[var(--rpg-gold)] shrink-0" />
          <span>Goals ({activeGoalsCount})</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('quests', 'calendar')}
          className="rpg-btn w-full"
        >
          <Calendar className="w-4 h-4 text-[var(--rpg-accent-hi)] shrink-0" />
          <span>Calendar</span>
        </button>
      </section>

      {/* Weekly Adversary Widget */}
      <WeeklyAdversaryWidget
        boss={weeklyBoss}
        state={weeklyBossState}
        onClaimReward={onClaimWeeklyBossReward}
        onOpenCard={onOpenVictoryCard}
      />

      <InkDivider accent="var(--rpg-accent)" />

      {/* Main Quest Priorities & Today's Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Priority Quests */}
        <section className="notebook-entry p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <PixelIcon name="scroll" size={18} />
              <h2 className="font-display text-base font-bold text-[var(--rpg-gold-hi)]">
                Main Quests &amp; Priorities
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('quests', 'missions')}
              className="min-h-[44px] px-2 -mr-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] shrink-0"
            >
              <span>All Quests</span>
              <ComicArrow size={14} color="var(--rpg-gold)" />
            </button>
          </div>

          {priorityQuests.length === 0 ? (
            <div className="rpg-panel-inner p-4 text-center space-y-2.5">
              <p className="text-xs text-[var(--rpg-muted)]">
                No Main Quests or deadlines active.
              </p>
              <button
                type="button"
                onClick={onOpenNewMission}
                className="rpg-btn text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Quest</span>
              </button>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {priorityQuests.map((mission) => {
                const diff = DIFFICULTY_META[mission.difficulty];
                return (
                  <li key={mission.id}>
                    <button
                      type="button"
                      onClick={() => onToggleMission(mission.id)}
                      className="rpg-interactive w-full min-h-[54px] px-3 py-2.5 flex items-center justify-between gap-3 text-left bg-[var(--rpg-panel-inner)] border-2 border-[var(--rpg-border-hi)] shadow-[2px_2px_0_var(--rpg-ink)] hover:border-[var(--rpg-gold)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 shrink-0 border-2 border-[var(--rpg-border-hi)] bg-[var(--rpg-bg)]" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--rpg-text)] truncate">
                            {mission.title}
                          </p>
                          <p className="text-[11px] text-[var(--rpg-muted)] truncate">
                            <span style={{ color: diff.color }}>{diff.label}</span>
                            {' · '}
                            <span>{ATTRIBUTE_META[mission.attribute].label}</span>
                            {mission.deadline ? ` · Due ${mission.deadline}` : ''}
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

        {/* Today's Habit Checklist */}
        <section className="notebook-entry p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <PixelIcon name="shield" size={18} />
              <h2 className="font-display text-base font-bold text-[var(--rpg-accent-hi)]">
                Today&apos;s Habits
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="min-h-[44px] px-2 -mr-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] shrink-0"
            >
              <span>All Habits</span>
              <ComicArrow size={14} color="var(--rpg-accent)" />
            </button>
          </div>

          {todaysHabits.length === 0 ? (
            <div className="rpg-panel-inner p-4 text-center space-y-2.5">
              <p className="text-xs text-[var(--rpg-muted)]">
                No habits scheduled for today.
              </p>
              <button
                type="button"
                onClick={onOpenNewHabit}
                className="rpg-btn text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Habit</span>
              </button>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {todaysHabits.map((habit) => {
                const done = todayHabitLogSet.has(habit.id);
                return (
                  <li key={habit.id}>
                    <button
                      type="button"
                      onClick={() => onToggleHabitToday(habit.id)}
                      className={`rpg-interactive w-full min-h-[54px] px-3 py-2.5 flex items-center justify-between gap-3 text-left border-2 shadow-[2px_2px_0_var(--rpg-ink)] ${
                        done
                          ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent-dark)] text-[var(--rpg-muted)]'
                          : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border-hi)] hover:border-[var(--rpg-accent)] text-[var(--rpg-text)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 h-6 shrink-0 border-2 flex items-center justify-center ${
                            done
                              ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                              : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)]'
                          }`}
                        >
                          {done && <Check className="w-4 h-4 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold truncate ${
                              done ? 'line-through' : ''
                            }`}
                          >
                            {habit.title}
                          </p>
                          <p className="text-[11px] text-[var(--rpg-muted)]">
                            {ATTRIBUTE_META[habit.attribute].label}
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
        </section>
      </div>
    </div>
  );
};
