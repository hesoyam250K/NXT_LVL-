import React, { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { ActivityLog, Goal, Habit, HabitLog, Mission } from '../types/rpg';
import {
  formatShortDate,
  getMonthGridDates,
  getTodayKey,
  MONTH_NAMES,
  WEEKDAY_SINGLE,
} from '../utils/date';
import { CATEGORY_META } from '../utils/progression';
import { ComicStar, HandUnderline } from '../components/ComicAccents';

interface CalendarViewProps {
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  activityLogs: ActivityLog[];
  onBack?: () => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  missions,
  habits,
  habitLogs,
  goals,
  activityLogs,
  onBack,
}) => {
  const today = getTodayKey();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(today);

  const cells = getMonthGridDates(viewYear, viewMonth);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const habitMap = new Map(habits.map((h) => [h.id, h]));

  // Day breakdown for selectedDate
  const dayActivity = activityLogs.find((a) => a.date === selectedDate);
  const dueMissions = missions.filter(
    (m) => m.status === 'active' && m.deadline === selectedDate
  );
  const closedMissions = missions.filter((m) => {
    const d = m.completedAt?.slice(0, 10) || m.closedDate;
    return m.status !== 'active' && d === selectedDate;
  });
  const dayHabitLogs = habitLogs.filter((l) => l.date === selectedDate);
  const dayGoals = goals.filter((g) => g.targetDate === selectedDate);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
            Calendar Planner
          </h2>
          <HandUnderline color="var(--rpg-accent)" className="w-28" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5">
            Deadlines, goal dates, and completed history
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rpg-btn text-xs min-h-[38px] px-2.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setViewYear(now.getFullYear());
              setViewMonth(now.getMonth());
              setSelectedDate(today);
            }}
            className="rpg-btn text-xs min-h-[38px] px-3"
          >
            Today
          </button>
        </div>
      </div>

      {/* Month Grid */}
      <section className="notebook-entry p-4 space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center border-2 border-[var(--rpg-border-hi)] bg-[var(--rpg-panel-inner)] shadow-[2px_2px_0_var(--rpg-ink)] hover:border-[var(--rpg-accent)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <h3 className="font-display text-base font-extrabold text-[var(--rpg-text)]">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h3>

          <button
            type="button"
            onClick={nextMonth}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center border-2 border-[var(--rpg-border-hi)] bg-[var(--rpg-panel-inner)] shadow-[2px_2px_0_var(--rpg-ink)] hover:border-[var(--rpg-accent)]"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-pixel text-[var(--rpg-muted)]">
          {WEEKDAY_SINGLE.map((w, i) => (
            <div key={i} className="py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {cells.map((dateKey, idx) => {
            if (!dateKey) {
              return <div key={`empty_${idx}`} className="h-11" />;
            }

            const isToday = dateKey === today;
            const isSelected = dateKey === selectedDate;
            const hasDue = missions.some(
              (m) => m.status === 'active' && m.deadline === dateKey
            );
            const hasGoal = goals.some((g) => g.targetDate === dateKey);
            const hasDone =
              habitLogs.some((l) => l.date === dateKey) ||
              missions.some(
                (m) =>
                  m.status === 'completed' &&
                  (m.completedAt?.slice(0, 10) === dateKey || m.closedDate === dateKey)
              );

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedDate(dateKey)}
                className={`h-11 border-2 flex flex-col items-center justify-center gap-0.5 font-mono-num text-xs transition-colors ${
                  isSelected
                    ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-text)] font-bold shadow-[2px_2px_0_var(--rpg-ink)]'
                    : isToday
                    ? 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] font-bold'
                    : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
                }`}
              >
                <span>{Number(dateKey.split('-')[2])}</span>
                <div className="flex items-center gap-1 h-2">
                  {hasDone && (
                    <span className="w-1.5 h-1.5 bg-[var(--rpg-accent)] border border-[var(--rpg-ink)]" />
                  )}
                  {hasDue && (
                    <span className="w-1.5 h-1.5 bg-[var(--rpg-secondary)] border border-[var(--rpg-ink)]" />
                  )}
                  {hasGoal && (
                    <span className="w-1.5 h-1.5 bg-[var(--rpg-gold)] border border-[var(--rpg-ink)]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-[var(--rpg-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[var(--rpg-accent)] border border-[var(--rpg-ink)]" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[var(--rpg-secondary)] border border-[var(--rpg-ink)]" />
            Mission Deadline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[var(--rpg-gold)] border border-[var(--rpg-ink)]" />
            Goal Target
          </span>
        </div>
      </section>

      {/* Selected Date Details */}
      <section className="notebook-entry p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ComicStar size={14} color="var(--rpg-gold)" />
            <h3 className="font-display text-base font-bold text-[var(--rpg-text)]">
              {formatShortDate(selectedDate)} {selectedDate === today ? '· Today' : ''}
            </h3>
          </div>
          <span className="font-pixel text-xs font-bold text-[var(--rpg-gold-hi)] font-mono-num">
            +{dayActivity?.xpEarned || 0}XP
          </span>
        </div>

        {dueMissions.length === 0 &&
        closedMissions.length === 0 &&
        dayHabitLogs.length === 0 &&
        dayGoals.length === 0 ? (
          <p className="text-xs text-[var(--rpg-muted)] py-2">
            No scheduled deadlines or logged activity on this date.
          </p>
        ) : (
          <div className="space-y-3 text-xs">
            {dayGoals.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-display font-bold text-xs text-[var(--rpg-gold-hi)]">
                  Goal Target Dates
                </p>
                {dayGoals.map((g) => (
                  <div
                    key={g.id}
                    className="rpg-panel-inner border-2 border-[var(--rpg-border)] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-medium min-w-0 truncate">{g.title}</span>
                    <span className="font-mono-num text-[var(--rpg-muted)] capitalize shrink-0">
                      {g.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {dueMissions.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-display font-bold text-xs text-[var(--rpg-secondary-hi)]">
                  Mission Deadlines
                </p>
                {dueMissions.map((m) => (
                  <div
                    key={m.id}
                    className="rpg-panel-inner border-2 border-[var(--rpg-border)] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-medium min-w-0 truncate">{m.title}</span>
                    <span className="font-pixel text-[11px] font-mono-num text-[var(--rpg-gold-hi)] shrink-0">
                      +{m.xpReward}XP
                    </span>
                  </div>
                ))}
              </div>
            )}

            {closedMissions.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-display font-bold text-xs text-[var(--rpg-accent-hi)]">
                  Mission Activity
                </p>
                {closedMissions.map((m) => (
                  <div
                    key={m.id}
                    className="rpg-panel-inner border-2 border-[var(--rpg-border)] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-medium min-w-0 truncate">
                      {m.title} ({CATEGORY_META[m.category].shortLabel})
                    </span>
                    <span className="capitalize font-mono-num text-[var(--rpg-muted)] shrink-0">
                      {m.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {dayHabitLogs.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-display font-bold text-xs text-[var(--rpg-accent-hi)]">
                  Completed Habits
                </p>
                {dayHabitLogs.map((l) => (
                  <div
                    key={l.id}
                    className="rpg-panel-inner border-2 border-[var(--rpg-border)] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-medium min-w-0 truncate">
                      {habitMap.get(l.habitId)?.title || 'Habit'}
                    </span>
                    <span className="font-pixel text-[11px] font-mono-num text-[var(--rpg-accent-hi)] shrink-0">
                      +{l.xpAwarded}XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
