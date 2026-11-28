import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActivityLog, CharacterProfile, Goal, Habit, HabitLog } from '../types/rpg';
import {
  formatShortDate,
  getLastNDays,
  getTodayKey,
  isHabitScheduledOnDate,
  WEEKDAY_SHORT,
} from '../utils/date';
import {
  ACHIEVEMENTS,
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  calculateLevelState,
  calculateStreaks,
} from '../utils/progression';
import { PixelIcon } from '../components/PixelSprites';
import { ComicStar, HandUnderline, InkDivider } from '../components/ComicAccents';

interface StatsViewProps {
  profile: CharacterProfile;
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  activityLogs: ActivityLog[];
}

export const StatsView: React.FC<StatsViewProps> = ({
  profile,
  habits,
  habitLogs,
  goals,
  activityLogs,
}) => {
  const today = getTodayKey();
  const levelState = calculateLevelState(profile.totalXp);
  const { currentStreak, longestStreak } = calculateStreaks(activityLogs, today);

  const activityMap = new Map<string, ActivityLog>();
  for (const log of activityLogs) {
    activityMap.set(log.date, log);
  }

  // Weekly XP (last 7 days)
  const last7Days = getLastNDays(7, today);
  const weeklyData = last7Days.map((dateKey) => {
    const log = activityMap.get(dateKey);
    const dayIdx = new Date(dateKey + 'T12:00:00').getDay();
    return {
      date: dateKey,
      day: WEEKDAY_SHORT[dayIdx],
      xp: log?.xpEarned || 0,
    };
  });
  const weeklyXpTotal = weeklyData.reduce((acc, d) => acc + d.xp, 0);

  // Habit completion rate (last 30 days)
  const last30Days = getLastNDays(30, today);
  const habitLogSet = new Set(habitLogs.map((l) => l.id));
  let totalScheduled = 0;
  let totalCompleted = 0;
  for (const d of last30Days) {
    for (const h of habits) {
      if (h.scheduleType === 'weekly_target') continue;
      const createdDay = h.createdDate || h.createdAt.slice(0, 10);
      if (d >= createdDay && isHabitScheduledOnDate(h, d)) {
        totalScheduled += 1;
        if (habitLogSet.has(`${h.id}_${d}`)) {
          totalCompleted += 1;
        }
      }
    }
  }
  const habitCompletionRate =
    totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0;

  // Monthly Activity Heatmap (last 35 days)
  const last35Days = getLastNDays(35, today);
  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const selectedTileLog = selectedTile ? activityMap.get(selectedTile) : null;

  // Attribute Radar Data
  const radarData = ATTRIBUTE_KEYS.map((k) => ({
    attr: ATTRIBUTE_META[k].label,
    value: profile.attributes[k] || 0,
  }));

  // Personal Records
  const bestDayLog = activityLogs.reduce<ActivityLog | null>(
    (best, cur) => (!best || cur.xpEarned > best.xpEarned ? cur : best),
    null
  );
  const mostMissionsDay = activityLogs.reduce(
    (max, cur) => Math.max(max, cur.missionsCompleted),
    0
  );
  const highestAttr = ATTRIBUTE_KEYS.reduce((best, k) =>
    (profile.attributes[k] || 0) > (profile.attributes[best] || 0) ? k : best
  );

  const unlockedCount = Object.keys(profile.unlockedAchievements).length;
  const completedGoalsCount = goals.filter((g) => g.status === 'completed').length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
          Statistics &amp; Records
        </h1>
        <HandUnderline color="var(--rpg-accent)" className="w-32" />
        <p className="text-xs text-[var(--rpg-muted)] mt-0.5">
          Personal progress, activity charts, and arcade badges
        </p>
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rpg-panel p-3.5">
          <p className="text-[11px] font-medium text-[var(--rpg-muted)]">Total XP</p>
          <p className="mt-1 font-mono-num text-xl font-bold text-[var(--rpg-gold-hi)]">
            {profile.totalXp.toLocaleString()}
          </p>
          <p className="text-[11px] text-[var(--rpg-muted)]">
            Level {levelState.level} · {levelState.rank.name}
          </p>
        </div>

        <div className="rpg-panel p-3.5">
          <p className="text-[11px] font-medium text-[var(--rpg-muted)]">Weekly XP</p>
          <p className="mt-1 font-mono-num text-xl font-bold text-[var(--rpg-accent-hi)]">
            +{weeklyXpTotal.toLocaleString()}
          </p>
          <p className="text-[11px] text-[var(--rpg-muted)]">Last 7 days</p>
        </div>

        <div className="rpg-panel p-3.5">
          <p className="text-[11px] font-medium text-[var(--rpg-muted)]">Completed</p>
          <p className="mt-1 font-mono-num text-xl font-bold text-[var(--rpg-text)]">
            {profile.totalMissionsCompleted}
          </p>
          <p className="text-[11px] text-[var(--rpg-muted)]">
            {profile.totalHabitsCompleted} habits · {completedGoalsCount} goals
          </p>
        </div>

        <div className="rpg-panel p-3.5">
          <p className="text-[11px] font-medium text-[var(--rpg-muted)]">Habit Rate</p>
          <p className="mt-1 font-mono-num text-xl font-bold text-[var(--rpg-secondary-hi)]">
            {habitCompletionRate}%
          </p>
          <p className="text-[11px] text-[var(--rpg-muted)]">
            Streak: {currentStreak}d (best {longestStreak}d)
          </p>
        </div>
      </section>

      {/* Personal Records */}
      <section className="notebook-entry p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ComicStar size={14} color="var(--rpg-gold)" />
          <h2 className="font-display text-base font-extrabold text-[var(--rpg-gold-hi)]">
            Personal Records
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rpg-panel-inner p-3">
            <p className="text-[var(--rpg-muted)]">Best Day XP</p>
            <p className="mt-1 font-mono-num text-base font-bold text-[var(--rpg-gold-hi)]">
              +{bestDayLog?.xpEarned || 0} XP
            </p>
            <p className="text-[10px] text-[var(--rpg-muted)]">
              {bestDayLog ? formatShortDate(bestDayLog.date) : 'No record yet'}
            </p>
          </div>
          <div className="rpg-panel-inner p-3">
            <p className="text-[var(--rpg-muted)]">Longest Streak</p>
            <p className="mt-1 font-mono-num text-base font-bold text-[var(--rpg-danger)]">
              {longestStreak} days
            </p>
            <p className="text-[10px] text-[var(--rpg-muted)]">Current: {currentStreak}d</p>
          </div>
          <div className="rpg-panel-inner p-3">
            <p className="text-[var(--rpg-muted)]">Most Missions / Day</p>
            <p className="mt-1 font-mono-num text-base font-bold text-[var(--rpg-accent-hi)]">
              {mostMissionsDay}
            </p>
            <p className="text-[10px] text-[var(--rpg-muted)]">Single-day peak</p>
          </div>
          <div className="rpg-panel-inner p-3">
            <p className="text-[var(--rpg-muted)]">Top Attribute</p>
            <p
              className="mt-1 font-display font-bold text-base"
              style={{ color: ATTRIBUTE_META[highestAttr].color }}
            >
              {ATTRIBUTE_META[highestAttr].label}
            </p>
            <p className="text-[10px] font-mono-num text-[var(--rpg-muted)]">
              {profile.attributes[highestAttr] || 0} pts
            </p>
          </div>
        </div>
      </section>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rpg-panel p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--rpg-accent-hi)]">
              Weekly XP
            </h2>
            <span className="font-pixel text-xs text-[var(--rpg-muted)] font-mono-num">
              {weeklyXpTotal} XP
            </span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="var(--rpg-border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: 'var(--rpg-muted)', fontSize: 11, fontFamily: 'Silkscreen' }}
                  axisLine={{ stroke: 'var(--rpg-border-hi)' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--rpg-muted)', fontSize: 11, fontFamily: 'Plus Jakarta Sans' }}
                  axisLine={{ stroke: 'var(--rpg-border-hi)' }}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(16, 185, 129, 0.12)' }}
                  contentStyle={{
                    backgroundColor: 'var(--rpg-panel-inner)',
                    border: '2px solid var(--rpg-ink)',
                    boxShadow: '3px 3px 0px var(--rpg-ink)',
                    borderRadius: '2px',
                    color: 'var(--rpg-text)',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [`${value} XP`, 'Earned']}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { date?: string } | undefined;
                    return row?.date ? formatShortDate(row.date) : '';
                  }}
                />
                <Bar dataKey="xp" fill="var(--rpg-accent)" maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rpg-panel p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--rpg-secondary-hi)]">
              Attribute Progression
            </h2>
            <span className="font-pixel text-[11px] text-[var(--rpg-muted)]">6 CORE</span>
          </div>

          <div className="h-52 sm:h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                cx="50%"
                cy="50%"
                outerRadius="62%"
                margin={{ top: 8, right: 20, bottom: 8, left: 20 }}
                data={radarData}
              >
                <PolarGrid stroke="var(--rpg-border)" />
                <PolarAngleAxis
                  dataKey="attr"
                  tick={{ fill: 'var(--rpg-muted)', fontSize: 10, fontFamily: 'Silkscreen' }}
                />
                <Radar
                  name="Points"
                  dataKey="value"
                  stroke="var(--rpg-secondary)"
                  strokeWidth={2}
                  fill="var(--rpg-secondary)"
                  fillOpacity={0.32}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--rpg-panel-inner)',
                    border: '2px solid var(--rpg-ink)',
                    boxShadow: '3px 3px 0px var(--rpg-ink)',
                    borderRadius: '2px',
                    color: 'var(--rpg-text)',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <InkDivider accent="var(--rpg-accent)" />

      {/* 35-Day Activity Heatmap */}
      <section className="notebook-entry p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--rpg-accent-hi)]">
              35-Day Activity Journal
            </h2>
            <p className="text-[11px] text-[var(--rpg-muted)]">
              Tap a day tile to inspect logged XP
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] text-[var(--rpg-muted)]">
            <span>Less</span>
            <span className="w-3 h-3 bg-[var(--rpg-panel-inner)] border border-[var(--rpg-border)]" />
            <span className="w-3 h-3 bg-[var(--rpg-accent-dark)] border border-[var(--rpg-ink)]" />
            <span className="w-3 h-3 bg-[var(--rpg-accent)] border border-[var(--rpg-ink)]" />
            <span className="w-3 h-3 bg-[var(--rpg-gold)] border border-[var(--rpg-ink)]" />
            <span>More</span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {last35Days.map((dateKey) => {
            const log = activityMap.get(dateKey);
            const xp = log?.xpEarned || 0;
            const isSelected = selectedTile === dateKey;

            let tileStyle =
              'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]';
            if (xp >= 100) {
              tileStyle =
                'bg-[var(--rpg-gold)] border-[var(--rpg-ink)] text-[#141008] font-bold';
            } else if (xp >= 40) {
              tileStyle =
                'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e] font-bold';
            } else if (xp > 0) {
              tileStyle =
                'bg-[var(--rpg-accent-dark)] border-[var(--rpg-ink)] text-white';
            }

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedTile(isSelected ? null : dateKey)}
                className={`h-9 border-2 font-mono-num text-[11px] flex items-center justify-center transition-transform ${tileStyle} ${
                  isSelected
                    ? 'shadow-[2px_2px_0_var(--rpg-ink)] -translate-y-0.5 ring-2 ring-[var(--rpg-text)]'
                    : ''
                }`}
              >
                {Number(dateKey.split('-')[2])}
              </button>
            );
          })}
        </div>

        {selectedTile && (
          <div className="rpg-panel-inner px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--rpg-text)]">
              {formatShortDate(selectedTile)}
            </span>
            <span className="font-mono-num text-[var(--rpg-muted)]">
              +{selectedTileLog?.xpEarned || 0} XP · {selectedTileLog?.missionsCompleted || 0} missions ·{' '}
              {selectedTileLog?.habitsCompleted || 0} habits
            </span>
          </div>
        )}
      </section>

      {/* Collectible Arcade Achievements */}
      <section className="notebook-entry p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[var(--rpg-text)]">
              Arcade Badges &amp; Achievements
            </h2>
            <HandUnderline color="var(--rpg-gold)" className="w-28" />
          </div>
          <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num">
            {unlockedCount}/{ACHIEVEMENTS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlockedAt = profile.unlockedAchievements[ach.id];
            const isUnlocked = Boolean(unlockedAt);

            return (
              <div
                key={ach.id}
                className={`p-3 border-2 flex items-start gap-3 ${
                  isUnlocked
                    ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] shadow-[3px_3px_0_var(--rpg-ink)]'
                    : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] opacity-60'
                }`}
              >
                <div
                  className={`p-2 border-2 shrink-0 ${
                    isUnlocked
                      ? 'bg-[var(--rpg-panel)] border-[var(--rpg-ink)] shadow-[2px_2px_0_var(--rpg-ink)]'
                      : 'bg-[var(--rpg-bg)] border-[var(--rpg-border)]'
                  }`}
                >
                  <PixelIcon
                    name={isUnlocked ? ach.icon : 'lock'}
                    size={22}
                    color={isUnlocked ? ach.accent : undefined}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[var(--rpg-text)] truncate">
                      {ach.title}
                    </h3>
                    {isUnlocked && (
                      <span className="inline-flex items-center gap-1 font-pixel text-[9px] text-[var(--rpg-accent-hi)] shrink-0">
                        <ComicStar size={10} color="var(--rpg-gold)" />
                        EARNED
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--rpg-muted)]">{ach.description}</p>
                  {ach.rewardTitle && (
                    <p className="mt-1 text-[11px] font-semibold text-[var(--rpg-gold)]">
                      Title: {ach.rewardTitle}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
