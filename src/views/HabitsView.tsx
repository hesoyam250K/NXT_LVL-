import React, { useState } from 'react';
import { Calendar, Check, Edit2, Plus, Trash2 } from 'lucide-react';
import { Habit, HabitLog } from '../types/rpg';
import {
  addDays,
  formatShortDate,
  getLastNDays,
  getStartOfWeekKey,
  getTodayKey,
  isHabitScheduledOnDate,
  WEEKDAY_SHORT,
  WEEKDAY_SINGLE,
} from '../utils/date';
import { ATTRIBUTE_META } from '../utils/progression';
import { PixelIcon } from '../components/PixelSprites';
import { HandUnderline, InkDivider } from '../components/ComicAccents';

interface HabitsViewProps {
  habits: Habit[];
  habitLogs: HabitLog[];
  onNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onDeleteHabit: (habitId: string) => void;
  onToggleHabitToday: (habitId: string) => void;
}

function getHabitStats(habit: Habit, logsForHabit: Set<string>, today: string) {
  const weekStart = getStartOfWeekKey(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  let doneThisWeek = 0;
  for (const d of weekDays) {
    if (logsForHabit.has(d)) doneThisWeek += 1;
  }

  let weeklyRate = 0;
  if (habit.scheduleType === 'weekly_target') {
    weeklyRate = Math.min(100, Math.round((doneThisWeek / Math.max(1, habit.weeklyTarget)) * 100));
  } else {
    const last7 = getLastNDays(7, today);
    let scheduled7 = 0;
    let completed7 = 0;
    for (const d of last7) {
      if (isHabitScheduledOnDate(habit, d)) {
        scheduled7 += 1;
        if (logsForHabit.has(d)) completed7 += 1;
      }
    }
    weeklyRate = scheduled7 > 0 ? Math.round((completed7 / scheduled7) * 100) : 0;
  }

  let streak = 0;
  if (habit.scheduleType === 'weekly_target') {
    let cursorWeek = weekStart;
    for (let w = 0; w < 52; w++) {
      let count = 0;
      for (let i = 0; i < 7; i++) {
        if (logsForHabit.has(addDays(cursorWeek, i))) count += 1;
      }
      if (count >= habit.weeklyTarget) {
        streak += 1;
      } else if (w === 0) {
        cursorWeek = addDays(cursorWeek, -7);
        continue;
      } else {
        break;
      }
      cursorWeek = addDays(cursorWeek, -7);
    }
  } else {
    let cursor = today;
    if (isHabitScheduledOnDate(habit, today) && !logsForHabit.has(today)) {
      cursor = addDays(today, -1);
    }
    const origin = habit.createdDate || habit.createdAt.slice(0, 10);
    for (let i = 0; i < 365; i++) {
      if (cursor < origin) break;
      if (isHabitScheduledOnDate(habit, cursor)) {
        if (logsForHabit.has(cursor)) {
          streak += 1;
        } else {
          break;
        }
      }
      cursor = addDays(cursor, -1);
    }
  }

  return {
    weeklyRate,
    doneThisWeek,
    streak,
    streakUnit: habit.scheduleType === 'weekly_target' ? 'wk' : 'd',
    totalCount: logsForHabit.size,
  };
}

function getScheduleLabel(habit: Habit): string {
  switch (habit.scheduleType) {
    case 'daily':
      return 'Daily';
    case 'weekdays':
      return habit.weekdays.map((d) => WEEKDAY_SHORT[d]).join(', ');
    case 'weekly_target':
      return `${habit.weeklyTarget}x / week`;
    case 'interval':
      return `Every ${habit.intervalDays} days`;
  }
}

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  habitLogs,
  onNewHabit,
  onEditHabit,
  onDeleteHabit,
  onToggleHabitToday,
}) => {
  const [filterMode, setFilterMode] = useState<'today' | 'all'>('today');
  const [selectedHabitCalendar, setSelectedHabitCalendar] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const today = getTodayKey();
  const last28Days = getLastNDays(28, today);
  const last7Days = getLastNDays(7, today);

  const logsByHabit = new Map<string, Set<string>>();
  for (const log of habitLogs) {
    if (!logsByHabit.has(log.habitId)) logsByHabit.set(log.habitId, new Set());
    logsByHabit.get(log.habitId)!.add(log.date);
  }

  const visibleHabits =
    filterMode === 'today'
      ? habits.filter((h) => isHabitScheduledOnDate(h, today))
      : habits;

  const calendarHabit = habits.find((h) => h.id === selectedHabitCalendar) || null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rpg-text)]">
            Daily Habits
          </h1>
          <HandUnderline color="var(--rpg-accent)" className="w-28" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5">
            Track daily, weekly, and custom routines
          </p>
        </div>

        <button type="button" onClick={onNewHabit} className="rpg-btn rpg-btn-primary shrink-0">
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Habit</span>
        </button>
      </div>

      <div className="rpg-panel p-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setFilterMode('today')}
          className={`min-h-[42px] text-xs font-display font-bold border-2 ${
            filterMode === 'today'
              ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
              : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
          }`}
        >
          Today ({habits.filter((h) => isHabitScheduledOnDate(h, today)).length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`min-h-[42px] text-xs font-display font-bold border-2 ${
            filterMode === 'all'
              ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
              : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
          }`}
        >
          All Habits ({habits.length})
        </button>
      </div>

      {visibleHabits.length === 0 ? (
        <div className="notebook-entry p-6 text-center space-y-3">
          <div className="flex justify-center">
            <PixelIcon name="flame" size={32} />
          </div>
          <p className="text-sm text-[var(--rpg-muted)]">
            {filterMode === 'today' && habits.length > 0
              ? 'No habits scheduled for today.'
              : 'No habits created yet. Add one to build daily consistency.'}
          </p>
          <button type="button" onClick={onNewHabit} className="rpg-btn rpg-btn-primary">
            <Plus className="w-4 h-4" />
            <span>Create Habit</span>
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleHabits.map((habit) => {
            const logSet = logsByHabit.get(habit.id) || new Set<string>();
            const scheduledToday = isHabitScheduledOnDate(habit, today);
            const completedToday = logSet.has(today);
            const { weeklyRate, doneThisWeek, streak, streakUnit, totalCount } =
              getHabitStats(habit, logSet, today);
            const attr = ATTRIBUTE_META[habit.attribute];

            return (
              <li key={habit.id} className="notebook-entry p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={!scheduledToday}
                    onClick={() => onToggleHabitToday(habit.id)}
                    aria-label={
                      completedToday ? 'Habit completed today' : 'Complete habit today'
                    }
                    className="min-h-[44px] min-w-[44px] -ml-1 -mt-1 flex items-center justify-center shrink-0 disabled:opacity-40"
                  >
                    <span
                      className={`w-7 h-7 border-2 shadow-[2px_2px_0_var(--rpg-ink)] flex items-center justify-center transition-colors ${
                        completedToday
                          ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                          : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)] hover:border-[var(--rpg-accent)]'
                      }`}
                    >
                      {completedToday && <Check className="w-4 h-4 stroke-[3]" />}
                    </span>
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3
                        className={`font-display text-base font-bold ${
                          completedToday
                            ? 'text-[var(--rpg-accent-hi)]'
                            : 'text-[var(--rpg-text)]'
                        }`}
                      >
                        {habit.title}
                      </h3>
                      <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num shrink-0">
                        +{habit.xpReward}XP
                      </span>
                    </div>

                    {habit.description && (
                      <p className="mt-0.5 text-xs text-[var(--rpg-muted)]">
                        {habit.description}
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--rpg-muted)]">
                      <span>{getScheduleLabel(habit)}</span>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: attr.color }}>{attr.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num font-semibold text-[var(--rpg-danger)]">
                        {streak}
                        {streakUnit} streak
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-[var(--rpg-accent-hi)]">
                        {habit.scheduleType === 'weekly_target'
                          ? `${doneThisWeek}/${habit.weeklyTarget} this wk`
                          : `${weeklyRate}% week`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{totalCount} total</span>
                    </div>
                  </div>
                </div>

                {/* 7-Day Arcade Strip */}
                <div className="rpg-panel-inner p-2.5">
                  <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                    {last7Days.map((dayKey) => {
                      const isSched = isHabitScheduledOnDate(habit, dayKey);
                      const isDone = logSet.has(dayKey);
                      const dayLetter = WEEKDAY_SINGLE[new Date(dayKey + 'T12:00:00').getDay()];
                      return (
                        <div
                          key={dayKey}
                          title={`${formatShortDate(dayKey)}: ${
                            isDone ? 'Done' : isSched ? 'Scheduled' : 'Off'
                          }`}
                          className="flex flex-col items-center gap-1"
                        >
                          <span className="text-[10px] font-pixel text-[var(--rpg-muted)]">
                            {dayLetter}
                          </span>
                          <span
                            className={`w-full max-w-[30px] aspect-square border-2 flex items-center justify-center text-[11px] font-mono-num ${
                              isDone
                                ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e] font-bold'
                                : isSched
                                ? 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)] text-[var(--rpg-muted)]'
                                : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)]/40 text-[var(--rpg-muted)]/40'
                            }`}
                          >
                            {isDone ? '✓' : isSched ? '·' : '–'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedHabitCalendar(
                        selectedHabitCalendar === habit.id ? null : habit.id
                      )
                    }
                    className={`min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium border-2 ${
                      selectedHabitCalendar === habit.id
                        ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)]'
                        : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>History</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === habit.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteHabit(habit.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3 text-xs bg-[var(--rpg-danger)] text-white font-bold border-2 border-[var(--rpg-ink)]"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-3 text-xs bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] border-2 border-[var(--rpg-border)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(habit.id)}
                        className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                        aria-label="Delete habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {habits.length > 0 && (
        <>
          <InkDivider accent="var(--rpg-accent)" />
          <section className="rpg-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[var(--rpg-text)]">
                {calendarHabit
                  ? `${calendarHabit.title} · 28 Days`
                  : 'Habit Journal (Last 28 Days)'}
              </h2>
              {calendarHabit && (
                <button
                  type="button"
                  onClick={() => setSelectedHabitCalendar(null)}
                  className="min-h-[40px] px-3 text-xs text-[var(--rpg-muted)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                >
                  Show All
                </button>
              )}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {last28Days.map((dateKey) => {
                const dayNum = Number(dateKey.split('-')[2]);
                if (calendarHabit) {
                  const logSet = logsByHabit.get(calendarHabit.id) || new Set<string>();
                  const done = logSet.has(dateKey);
                  const sched = isHabitScheduledOnDate(calendarHabit, dateKey);
                  return (
                    <div
                      key={dateKey}
                      title={formatShortDate(dateKey)}
                      className={`h-9 border-2 flex items-center justify-center font-mono-num text-xs ${
                        done
                          ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e] font-bold'
                          : sched
                          ? 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                          : 'bg-[var(--rpg-bg)] border-[var(--rpg-border)]/40 text-[var(--rpg-muted)]/40'
                      }`}
                    >
                      {dayNum}
                    </div>
                  );
                }

                const schedCount = habits.filter((h) => isHabitScheduledOnDate(h, dateKey)).length;
                const doneCount = habits.filter(
                  (h) =>
                    isHabitScheduledOnDate(h, dateKey) &&
                    (logsByHabit.get(h.id)?.has(dateKey) ?? false)
                ).length;

                const ratio = schedCount > 0 ? doneCount / schedCount : 0;
                const cls =
                  doneCount === 0
                    ? 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                    : ratio >= 1
                    ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e] font-bold'
                    : 'bg-[var(--rpg-accent-dark)] border-[var(--rpg-ink)] text-white';

                return (
                  <div
                    key={dateKey}
                    title={`${formatShortDate(dateKey)}: ${doneCount}/${schedCount} habits`}
                    className={`h-9 border-2 flex items-center justify-center font-mono-num text-[11px] ${cls}`}
                  >
                    {dayNum}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
