import { WeeklyBoss } from '../types/rpg';
import { addDays, diffDays, getStartOfWeekKey, getTodayKey, parseDateKey } from './date';

export const WEEKLY_ADVERSARY_ENABLED = false;

export const WEEKLY_BOSS_CATALOG: WeeklyBoss[] = [
  {
    id: 'chronos',
    name: 'The Chronic Procrastinator',
    title: 'Lord of Tomorrow',
    description: 'Whispers "do it later" to drain your daily momentum.',
    maxHealth: 150,
    rewardXp: 150,
    rewardTitle: 'The Prompt',
  },
  {
    id: 'inertia',
    name: 'The Iron Titan of Inertia',
    title: 'The Unmoving Mountain',
    description: 'A stone golem guarding comfort zones and stalled routines.',
    maxHealth: 200,
    rewardXp: 200,
    rewardTitle: 'The Relentless',
  },
  {
    id: 'siren',
    name: 'The Siren of Distraction',
    title: 'Master of Endless Feeds',
    description: 'Lures focus away into lost hours and unfinished quests.',
    maxHealth: 175,
    rewardXp: 175,
    rewardTitle: 'The Focused',
  },
  {
    id: 'burnout',
    name: 'The Fog of Burnout',
    title: 'Vapour of Exhaustion',
    description: 'A heavy mist clouding clarity — defeated through steady, balanced progress.',
    maxHealth: 160,
    rewardXp: 160,
    rewardTitle: 'The Resilient',
  },
];

export const BOSS_DAMAGE_PER_COMPLETION = 15;

/**
 * Returns local calendar week key (based on Monday start of week, YYYY-MM-DD).
 * Using local dates prevents UTC midnight boundary shifts.
 */
export function getWeekKey(dateStr: string = getTodayKey()): string {
  const weekStart = getStartOfWeekKey(dateStr);
  const d = parseDateKey(weekStart);
  const year = d.getFullYear();
  const startOfYear = new Date(year, 0, 1);
  const days = Math.floor((d.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
  const weekNumber = Math.max(1, Math.floor(days / 7) + 1);
  return `${year}-W${String(weekNumber).padStart(2, '0')}`;
}

export function getWeekCycleBounds(dateStr: string = getTodayKey()): {
  weekStart: string;
  weekEnd: string;
  daysRemaining: number;
} {
  const weekStart = getStartOfWeekKey(dateStr);
  const weekEnd = addDays(weekStart, 6);
  const daysRemaining = Math.max(0, diffDays(dateStr, weekEnd));
  return { weekStart, weekEnd, daysRemaining };
}

export function getCurrentWeeklyBoss(dateStr: string = getTodayKey()): WeeklyBoss {
  const weekKey = getWeekKey(dateStr);
  let hash = 0;
  for (let i = 0; i < weekKey.length; i++) {
    hash = (hash * 31 + weekKey.charCodeAt(i)) % WEEKLY_BOSS_CATALOG.length;
  }
  return WEEKLY_BOSS_CATALOG[hash];
}
