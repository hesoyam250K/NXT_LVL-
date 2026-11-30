import {
  AchievementDef,
  ActivityDifficulty,
  ActivityLog,
  AttributeKey,
  CharacterProfile,
  Goal,
  Habit,
  Mission,
  MissionDifficulty,
  RankTier,
  ThemeId,
} from '../types/rpg';
import { addDays, getTodayKey } from './date';

export const CURRENT_XP_MIGRATION_VERSION = 1;

export const DIFFICULTY_ORDER: ActivityDifficulty[] = ['easy', 'normal', 'hard', 'epic'];

export const DIFFICULTY_XP: Record<MissionDifficulty, number> = {
  easy: 10,
  normal: 25,
  hard: 50,
  epic: 100,
};

export const GOAL_DIFFICULTY_XP: Record<ActivityDifficulty, number> = {
  easy: 50,
  normal: 100,
  hard: 250,
  epic: 500,
};

export const HABIT_DIFFICULTY_XP: Record<ActivityDifficulty, number> = {
  easy: 10,
  normal: 15,
  hard: 25,
  epic: 40,
};

export const DIFFICULTY_ATTR_POINTS: Record<MissionDifficulty, number> = {
  easy: 1,
  normal: 2,
  hard: 4,
  epic: 8,
};

export const MAIN_QUEST_BONUS_XP = 25;
export const MAIN_QUEST_BONUS_ATTR = 2;

export const DIFFICULTY_META: Record<
  MissionDifficulty,
  { label: string; xp: number; attrPts: number; color: string }
> = {
  easy: { label: 'Easy', xp: 10, attrPts: 1, color: '#34d399' },
  normal: { label: 'Normal', xp: 25, attrPts: 2, color: '#60a5fa' },
  hard: { label: 'Hard', xp: 50, attrPts: 4, color: '#d4a64a' },
  epic: { label: 'Epic', xp: 100, attrPts: 8, color: '#a78bfa' },
};

export const GOAL_DIFFICULTY_META: Record<
  ActivityDifficulty,
  { label: string; xp: number; color: string }
> = {
  easy: { label: 'Easy', xp: 50, color: '#34d399' },
  normal: { label: 'Normal', xp: 100, color: '#60a5fa' },
  hard: { label: 'Hard', xp: 250, color: '#d4a64a' },
  epic: { label: 'Epic', xp: 500, color: '#a78bfa' },
};

export const HABIT_DIFFICULTY_META: Record<
  ActivityDifficulty,
  { label: string; xp: number; color: string }
> = {
  easy: { label: 'Easy', xp: 10, color: '#34d399' },
  normal: { label: 'Normal', xp: 15, color: '#60a5fa' },
  hard: { label: 'Hard', xp: 25, color: '#d4a64a' },
  epic: { label: 'Epic', xp: 40, color: '#a78bfa' },
};

/**
 * Maps any historical/custom XP value to the nearest permitted fixed difficulty & XP.
 * On ties, strict `<` comparison preserves the lower reward first (easy -> normal -> hard -> epic).
 */
export function resolveNearestFixedReward(
  xpValue: number | undefined,
  xpTable: Record<ActivityDifficulty, number>,
  existingDifficulty?: ActivityDifficulty
): { difficulty: ActivityDifficulty; xpReward: number } {
  if (typeof xpValue === 'number' && Number.isFinite(xpValue)) {
    let bestDiff: ActivityDifficulty = 'easy';
    let bestDist = Infinity;

    for (const diff of DIFFICULTY_ORDER) {
      const targetXp = xpTable[diff];
      const dist = Math.abs(xpValue - targetXp);
      if (dist < bestDist) {
        bestDist = dist;
        bestDiff = diff;
      }
    }

    return {
      difficulty: bestDiff,
      xpReward: xpTable[bestDiff],
    };
  }

  const fallbackDiff: ActivityDifficulty =
    existingDifficulty && existingDifficulty in xpTable ? existingDifficulty : 'normal';
  return {
    difficulty: fallbackDiff,
    xpReward: xpTable[fallbackDiff],
  };
}

/**
 * One-time safe migration converting legacy custom XP values on missions, goals, and habits
 * to their nearest fixed difficulty rewards without altering earned character XP, levels, or logs.
 */
export function migrateCustomXpRecords(data: {
  profile: CharacterProfile;
  missions: Mission[];
  habits: Habit[];
  goals: Goal[];
}): {
  migrated: boolean;
  profile: CharacterProfile;
  changedMissions: Mission[];
  changedHabits: Habit[];
  changedGoals: Goal[];
  missions: Mission[];
  habits: Habit[];
  goals: Goal[];
} {
  if ((data.profile.xpMigrationVersion ?? 0) >= CURRENT_XP_MIGRATION_VERSION) {
    return {
      migrated: false,
      profile: data.profile,
      changedMissions: [],
      changedHabits: [],
      changedGoals: [],
      missions: data.missions,
      habits: data.habits,
      goals: data.goals,
    };
  }

  const changedMissions: Mission[] = [];
  const missions = data.missions.map((m) => {
    const resolved = resolveNearestFixedReward(m.xpReward, DIFFICULTY_XP, m.difficulty);
    if (m.difficulty !== resolved.difficulty || m.xpReward !== resolved.xpReward) {
      const next: Mission = {
        ...m,
        difficulty: resolved.difficulty,
        xpReward: resolved.xpReward,
      };
      changedMissions.push(next);
      return next;
    }
    return m;
  });

  const changedHabits: Habit[] = [];
  const habits = data.habits.map((h) => {
    const resolved = resolveNearestFixedReward(h.xpReward, HABIT_DIFFICULTY_XP, h.difficulty);
    if (h.difficulty !== resolved.difficulty || h.xpReward !== resolved.xpReward) {
      const next: Habit = {
        ...h,
        difficulty: resolved.difficulty,
        xpReward: resolved.xpReward,
      };
      changedHabits.push(next);
      return next;
    }
    return h;
  });

  const changedGoals: Goal[] = [];
  const goals = data.goals.map((g) => {
    const resolved = resolveNearestFixedReward(g.xpReward, GOAL_DIFFICULTY_XP, g.difficulty);
    if (g.difficulty !== resolved.difficulty || g.xpReward !== resolved.xpReward) {
      const next: Goal = {
        ...g,
        difficulty: resolved.difficulty,
        xpReward: resolved.xpReward,
      };
      changedGoals.push(next);
      return next;
    }
    return g;
  });

  const profile: CharacterProfile = {
    ...data.profile,
    xpMigrationVersion: CURRENT_XP_MIGRATION_VERSION,
  };

  return {
    migrated: true,
    profile,
    changedMissions,
    changedHabits,
    changedGoals,
    missions,
    habits,
    goals,
  };
}

export const CATEGORY_META = {
  main: { label: 'Main Quest', shortLabel: 'Main' },
  side: { label: 'Side Quest', shortLabel: 'Side' },
  daily: { label: 'Daily Quest', shortLabel: 'Daily' },
} as const;

export const ATTRIBUTE_KEYS: AttributeKey[] = [
  'mind',
  'body',
  'soul',
  'heart',
  'character',
  'social',
];

export const ATTRIBUTE_META: Record<
  AttributeKey,
  {
    key: AttributeKey;
    label: string;
    short: string;
    description: string;
    color: string;
  }
> = {
  mind: {
    key: 'mind',
    label: 'Mind',
    short: 'MIND',
    description: 'Learning, intelligence, reasoning and knowledge.',
    color: '#60a5fa',
  },
  body: {
    key: 'body',
    label: 'Body',
    short: 'BODY',
    description: 'Fitness, physical development, health and physical discipline.',
    color: '#e05252',
  },
  soul: {
    key: 'soul',
    label: 'Soul',
    short: 'SOUL',
    description: 'Purpose, values, reflection and inner development.',
    color: '#a78bfa',
  },
  heart: {
    key: 'heart',
    label: 'Heart',
    short: 'HART',
    description: 'Emotional intelligence, empathy and resilience.',
    color: '#f472b6',
  },
  character: {
    key: 'character',
    label: 'Character',
    short: 'CHAR',
    description: 'Integrity, discipline, responsibility and consistency.',
    color: '#d4a64a',
  },
  social: {
    key: 'social',
    label: 'Social',
    short: 'SOCL',
    description: 'Communication, relationships and social development.',
    color: '#34d399',
  },
};

export {
  CHARACTERS,
  FEMALE_CHARACTERS,
  MALE_CHARACTERS,
  getCharacterById,
  getCharactersByGender,
  getCounterpartForGender,
} from './characters';

export const THEME_OPTIONS: {
  id: ThemeId;
  name: string;
  description: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'charcoal-emerald',
    name: 'Midnight Dungeon',
    description: 'Default dark charcoal with emerald green and antique gold.',
    swatches: ['#0e0f14', '#10b981', '#d4a64a'],
  },
  {
    id: 'obsidian-violet',
    name: 'Obsidian & Violet',
    description: 'Deep shadow indigo with violet and emerald cues.',
    swatches: ['#0c0b12', '#8b5cf6', '#10b981'],
  },
  {
    id: 'slate-gold',
    name: 'Forge & Gold',
    description: 'Muted iron grey with antique gold highlights.',
    swatches: ['#101216', '#d4a64a', '#10b981'],
  },
  {
    id: 'stone-light',
    name: 'Parchment Stone',
    description: 'High-contrast light stone surface for daylight reading.',
    swatches: ['#e7e4dc', '#059669', '#7c3aed'],
  },
  {
    id: 'ancient-scroll',
    name: 'Ancient Scroll',
    description: 'Warm illustrated parchment notebook style.',
    swatches: ['#f3eee3', '#059669', '#b48222'],
  },
];

export const GOAL_CATEGORIES = [
  'Personal',
  'Education',
  'Fitness',
  'Career',
  'Finance',
] as const;

export const RANK_TIERS: RankTier[] = [
  { name: 'Novice', minLevel: 1, maxLevel: 5, color: '#989eb0', badgeText: 'I' },
  { name: 'Apprentice', minLevel: 6, maxLevel: 10, color: '#34d399', badgeText: 'II' },
  { name: 'Adept', minLevel: 11, maxLevel: 20, color: '#60a5fa', badgeText: 'III' },
  { name: 'Veteran', minLevel: 21, maxLevel: 35, color: '#a78bfa', badgeText: 'IV' },
  { name: 'Elite', minLevel: 36, maxLevel: 50, color: '#d4a64a', badgeText: 'V' },
  { name: 'Master', minLevel: 51, maxLevel: 75, color: '#f472b6', badgeText: 'VI' },
  { name: 'Legendary', minLevel: 76, maxLevel: 100, color: '#f3c969', badgeText: 'VII' },
];

export interface MilestoneReward {
  level: number;
  title: string;
  rewardTitle: string;
  description: string;
}

export const MILESTONE_REWARDS: MilestoneReward[] = [
  { level: 5, title: 'Apprentice Threshold', rewardTitle: 'The Initiated', description: 'Reached Level 5.' },
  { level: 10, title: 'Adept Ascension', rewardTitle: 'The Dedicated', description: 'Reached Level 10.' },
  { level: 21, title: 'Veteran Rank', rewardTitle: 'The Veteran', description: 'Reached Level 21.' },
  { level: 36, title: 'Elite Standing', rewardTitle: 'The Relentless', description: 'Reached Level 36.' },
  { level: 51, title: 'Mastery', rewardTitle: 'The Master', description: 'Reached Level 51.' },
  { level: 76, title: 'Legend', rewardTitle: 'The Legendary', description: 'Reached Level 76.' },
];

export function getXpForNextLevel(level: number): number {
  return 100 + level * 25;
}

export function getRankForLevel(level: number): RankTier {
  const clamped = Math.max(1, Math.min(100, level));
  return (
    RANK_TIERS.find((tier) => clamped >= tier.minLevel && clamped <= tier.maxLevel) ||
    RANK_TIERS[RANK_TIERS.length - 1]
  );
}

export interface LevelProgress {
  level: number;
  currentLevelXp: number;
  nextLevelRequiredXp: number;
  progressPercent: number;
  rank: RankTier;
  nextRank: RankTier | null;
  isMaxLevel: boolean;
}

export function calculateLevelState(totalXp: number): LevelProgress {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;

  while (level < 100) {
    const req = getXpForNextLevel(level);
    if (remaining >= req) {
      remaining -= req;
      level += 1;
    } else {
      break;
    }
  }

  const isMaxLevel = level >= 100;
  const nextLevelRequiredXp = getXpForNextLevel(level);
  const currentLevelXp = isMaxLevel ? nextLevelRequiredXp : remaining;
  const progressPercent = isMaxLevel
    ? 100
    : Math.min(100, Math.round((currentLevelXp / nextLevelRequiredXp) * 100));

  const rank = getRankForLevel(level);
  const rankIdx = RANK_TIERS.findIndex((r) => r.name === rank.name);
  const nextRank = rankIdx >= 0 && rankIdx < RANK_TIERS.length - 1 ? RANK_TIERS[rankIdx + 1] : null;

  return {
    level,
    currentLevelXp,
    nextLevelRequiredXp,
    progressPercent,
    rank,
    nextRank,
    isMaxLevel,
  };
}

/**
 * Attribute progression is separate from overall character level:
 * 10 attribute points per Attribute Level.
 */
export function getAttributeLevelState(points: number): {
  attrLevel: number;
  inLevelPoints: number;
  nextLevelPoints: number;
  percent: number;
} {
  const safe = Math.max(0, Math.floor(points));
  const attrLevel = Math.floor(safe / 10) + 1;
  const inLevelPoints = safe % 10;
  return {
    attrLevel,
    inLevelPoints,
    nextLevelPoints: 10,
    percent: Math.round((inLevelPoints / 10) * 100),
  };
}

export function suggestAttributeForTitle(text: string): AttributeKey | null {
  const lower = text.toLowerCase();
  if (!lower.trim()) return null;

  if (/(study|read|book|learn|course|code|math|exam|research|write|language)/.test(lower)) {
    return 'mind';
  }
  if (/(run|gym|workout|lift|walk|stretch|yoga|sleep|water|exercise|swim|bike|health)/.test(lower)) {
    return 'body';
  }
  if (/(meditate|journal|pray|reflect|gratitude|purpose|mindful|breathe|nature)/.test(lower)) {
    return 'soul';
  }
  if (/(therapy|rest|calm|kind|empathy|recover|feel|patience|stress)/.test(lower)) {
    return 'heart';
  }
  if (/(call|friend|family|meet|team|network|help|talk|date|present|share)/.test(lower)) {
    return 'social';
  }
  if (/(clean|budget|pay|plan|schedule|focus|habit|organize|task|work|chore)/.test(lower)) {
    return 'character';
  }
  return null;
}

export function calculateStreaks(logs: ActivityLog[], todayKey: string = getTodayKey()): {
  currentStreak: number;
  longestStreak: number;
} {
  const activeDates = new Set(
    logs
      .filter(
        (l) =>
          l.xpEarned > 0 ||
          l.missionsCompleted > 0 ||
          l.habitsCompleted > 0 ||
          (l.goalsCompleted || 0) > 0
      )
      .map((l) => l.date)
  );

  if (activeDates.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let currentStreak = 0;
  let cursor = activeDates.has(todayKey) ? todayKey : addDays(todayKey, -1);

  if (activeDates.has(cursor)) {
    while (activeDates.has(cursor)) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  const sortedDates = Array.from(activeDates).sort();
  let longestStreak = 0;
  let running = 0;
  let prev: string | null = null;

  for (const d of sortedDates) {
    if (prev && addDays(prev, 1) === d) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prev = d;
  }

  return { currentStreak, longestStreak };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_step',
    title: 'First Step',
    rewardTitle: 'The Initiated',
    description: 'Complete your first mission.',
    icon: 'sword',
    accent: '#34d399',
    check: ({ profile }) => profile.totalMissionsCompleted >= 1,
  },
  {
    id: 'rising_novice',
    title: 'Getting Started',
    description: 'Reach Level 5.',
    icon: 'star',
    accent: '#34d399',
    check: ({ level }) => level >= 5,
  },
  {
    id: 'consistent_week',
    title: 'Seven Days Strong',
    rewardTitle: 'The Consistent',
    description: 'Maintain a 7-day activity streak.',
    icon: 'flame',
    accent: '#d4a64a',
    check: ({ longestStreak, currentStreak }) => Math.max(longestStreak, currentStreak) >= 7,
  },
  {
    id: 'iron_discipline',
    title: 'Daily Routine',
    rewardTitle: 'The Disciplined',
    description: 'Complete 15 habit check-ins.',
    icon: 'shield',
    accent: '#a78bfa',
    check: ({ profile }) => profile.totalHabitsCompleted >= 15,
  },
  {
    id: 'scholar_mind',
    title: 'Focused Mind',
    rewardTitle: 'The Scholar',
    description: 'Reach Mind Level 3 (20 Mind points).',
    icon: 'gem',
    accent: '#60a5fa',
    check: ({ profile }) => (profile.attributes.mind || 0) >= 20,
  },
  {
    id: 'thousand_xp',
    title: 'Milestone 1,000',
    rewardTitle: 'The Dedicated',
    description: 'Earn 1,000 total XP.',
    icon: 'trophy',
    accent: '#d4a64a',
    check: ({ profile }) => profile.totalXp >= 1000,
  },
  {
    id: 'goal_achiever',
    title: 'Goal Reached',
    rewardTitle: 'The Resilient',
    description: 'Complete your first personal goal.',
    icon: 'scroll',
    accent: '#34d399',
    check: ({ profile }) => profile.totalGoalsCompleted >= 1,
  },
  {
    id: 'unstoppable_100',
    title: 'Unstoppable',
    rewardTitle: 'The Veteran',
    description: 'Complete 100 missions.',
    icon: 'crown',
    accent: '#d4a64a',
    check: ({ profile }) => profile.totalMissionsCompleted >= 100,
  },
  {
    id: 'balanced_growth',
    title: 'Balanced Growth',
    description: 'Reach 10+ points in all six attributes.',
    icon: 'star',
    accent: '#a78bfa',
    check: ({ profile }) => ATTRIBUTE_KEYS.every((k) => (profile.attributes[k] || 0) >= 10),
  },
  {
    id: 'five_thousand_xp',
    title: 'Living Legend',
    rewardTitle: 'The Legend',
    description: 'Earn 5,000 total XP.',
    icon: 'crown',
    accent: '#f3c969',
    check: ({ profile }) => profile.totalXp >= 5000,
  },
];

export function evaluateProgressionMilestones(
  profile: CharacterProfile,
  longestStreak: number,
  currentStreak: number
): {
  newlyUnlockedAchievements: string[];
  newlyUnlockedTitles: string[];
} {
  const { level } = calculateLevelState(profile.totalXp);
  const newlyUnlockedAchievements: string[] = [];
  const newlyUnlockedTitles: string[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (!profile.unlockedAchievements[ach.id]) {
      if (ach.check({ profile, level, longestStreak, currentStreak })) {
        newlyUnlockedAchievements.push(ach.id);
        if (ach.rewardTitle && !profile.unlockedTitles.includes(ach.rewardTitle)) {
          newlyUnlockedTitles.push(ach.rewardTitle);
        }
      }
    }
  }

  for (const ms of MILESTONE_REWARDS) {
    if (level >= ms.level && !profile.unlockedTitles.includes(ms.rewardTitle)) {
      if (!newlyUnlockedTitles.includes(ms.rewardTitle)) {
        newlyUnlockedTitles.push(ms.rewardTitle);
      }
    }
  }

  return { newlyUnlockedAchievements, newlyUnlockedTitles };
}

/**
 * Local midnight reset & deadline expiration without XP penalties.
 * - Active Daily Quests created before `today` are recorded as 'missed'.
 * - Active Main/Side Quests with `deadline < today` are recorded as 'expired'.
 */
export function processMidnightTransitions(
  missions: Mission[],
  today: string = getTodayKey()
): { updatedMissions: Mission[]; changed: Mission[] } {
  const changed: Mission[] = [];
  const updatedMissions = missions.map((m) => {
    if (m.status !== 'active') return m;

    if (m.category === 'daily' && m.createdDate < today) {
      const updated: Mission = {
        ...m,
        status: 'missed',
        closedDate: m.createdDate,
      };
      changed.push(updated);
      return updated;
    }

    if (m.deadline && m.deadline < today) {
      const updated: Mission = {
        ...m,
        status: 'expired',
        closedDate: m.deadline,
      };
      changed.push(updated);
      return updated;
    }

    return m;
  });

  return { updatedMissions, changed };
}
