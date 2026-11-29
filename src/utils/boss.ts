import { WeeklyBoss } from '../types/rpg';

export const WEEKLY_BOSS_CATALOG: WeeklyBoss[] = [
  {
    id: 'chronos',
    name: 'The Chronic Procrastinator',
    title: 'Lord of Tomorrow',
    description: 'A shadowy spectre that whispers "do it later" and drains your daily momentum.',
    maxHealth: 150,
    rewardXp: 150,
    rewardTitle: 'The Prompt',
  },
  {
    id: 'inertia',
    name: 'The Iron Titan of Inertia',
    title: 'The Unmoving Mountain',
    description: 'A massive golem made of inertia and comfort zones guarding your true potential.',
    maxHealth: 200,
    rewardXp: 200,
    rewardTitle: 'The Relentless',
  },
  {
    id: 'siren',
    name: 'The Siren of Distraction',
    title: 'Master of Endless Feeds',
    description: 'A hypnotic entity luring adventurers into infinite scrolls and lost hours.',
    maxHealth: 175,
    rewardXp: 175,
    rewardTitle: 'The Focused',
  },
  {
    id: 'burnout',
    name: 'The Fog of Burnout',
    title: 'Vapour of Exhaustion',
    description: 'A heavy mist clouding clarity and sapping the fire of ambition.',
    maxHealth: 160,
    rewardXp: 160,
    rewardTitle: 'The Resilient',
  },
];

export function getWeekKey(dateStr: string = new Date().toISOString().slice(0, 10)): string {
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const startOfYear = new Date(year, 0, 1);
  const days = Math.floor((d.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
  const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
  return `${year}-W${String(weekNumber).padStart(2, '0')}`;
}

export function getCurrentWeeklyBoss(dateStr: string = new Date().toISOString().slice(0, 10)): WeeklyBoss {
  const weekKey = getWeekKey(dateStr);
  let hash = 0;
  for (let i = 0; i < weekKey.length; i++) {
    hash = (hash * 31 + weekKey.charCodeAt(i)) % WEEKLY_BOSS_CATALOG.length;
  }
  return WEEKLY_BOSS_CATALOG[hash];
}
