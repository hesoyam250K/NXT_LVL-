export type NavTab = 'home' | 'quests' | 'habits' | 'goals' | 'character';
export type AppSection = NavTab | 'stats' | 'calendar' | 'bestiary' | 'codex';

export type Gender = 'male' | 'female';
export type FemaleArchetypeId =
  | 'huntress'
  | 'sorceress'
  | 'assassin'
  | 'oracle'
  | 'valkyrie'
  | 'enchantress';

export type MaleArchetypeId =
  | 'warrior'
  | 'rogue'
  | 'scholar'
  | 'knight'
  | 'wanderer'
  | 'alchemist';

export type ArchetypeId = FemaleArchetypeId | MaleArchetypeId;

export type ThemeId =
  | 'charcoal-emerald'
  | 'obsidian-violet'
  | 'slate-gold'
  | 'stone-light'
  | 'ancient-scroll';

export interface WeeklyBoss {
  id: string;
  name: string;
  title: string;
  description: string;
  maxHealth: number;
  rewardXp: number;
  rewardTitle: string;
}

export interface WeeklyBossState {
  weekKey: string;
  bossId: string;
  currentHealth: number;
  maxHealth: number;
  defeated: boolean;
  rewardClaimed: boolean;
}

export type AttributeKey = 'mind' | 'body' | 'soul' | 'heart' | 'character' | 'social';

export type ActivityDifficulty = 'easy' | 'normal' | 'hard' | 'epic';
export type MissionCategory = 'main' | 'side' | 'daily';
export type MissionDifficulty = ActivityDifficulty;
export type MissionStatus = 'active' | 'completed' | 'missed' | 'expired' | 'abandoned';

export interface SubMission {
  id: string;
  title: string;
  completed: boolean;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  category: MissionCategory;
  difficulty: MissionDifficulty;
  xpReward: number;
  attribute: AttributeKey;
  deadline?: string; // YYYY-MM-DD
  goalId?: string;
  isPriority?: boolean;
  status: MissionStatus;
  completedAt?: string;
  closedDate?: string; // YYYY-MM-DD when completed/missed/expired/abandoned
  xpAwarded: boolean;
  subMissions: SubMission[];
  bonusAwarded?: boolean;
  creatureId?: string;
  createdDate: string; // YYYY-MM-DD local date
  createdAt: string;
}

export type HabitScheduleType = 'daily' | 'weekdays' | 'weekly_target' | 'interval';

export interface Habit {
  id: string;
  title: string;
  description: string;
  difficulty?: ActivityDifficulty;
  xpReward: number;
  attribute: AttributeKey;
  scheduleType: HabitScheduleType;
  weekdays: number[]; // 0=Sun..6=Sat (for weekdays)
  weeklyTarget: number; // e.g. 3 times per week (for weekly_target)
  intervalDays: number; // e.g. every 2 days (for interval)
  creatureId?: string;
  createdDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface HabitLog {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string; // YYYY-MM-DD
  completedAt: string;
  xpAwarded: number;
  creatureId?: string;
}

export type GoalTerm = 'short' | 'medium' | 'long';
export type GoalStatus = 'active' | 'completed' | 'paused';

export interface Goal {
  id: string;
  title: string;
  description: string;
  term: GoalTerm;
  category: string;
  difficulty?: ActivityDifficulty;
  targetDate?: string; // YYYY-MM-DD
  progress: number; // 0-100
  useAutoProgress: boolean;
  status: GoalStatus;
  xpReward: number;
  xpAwarded: boolean;
  creatureId?: string;
  completedAt?: string;
  createdAt: string;
}

export interface ActivityLog {
  date: string; // YYYY-MM-DD
  xpEarned: number;
  missionsCompleted: number;
  habitsCompleted: number;
  goalsCompleted?: number;
}

export interface CharacterAttributes {
  mind: number;
  body: number;
  soul: number;
  heart: number;
  character: number;
  social: number;
}

export interface AppSettings {
  theme: ThemeId;
  soundEnabled: boolean;
  soundVolume: number; // 0 to 100
  dailyXpTarget: number;
  suggestAttributes: boolean;
  confirmDestructive: boolean;
}

export interface CharacterProfile {
  id: 'hero';
  onboarded: boolean;
  name: string;
  gender: Gender;
  archetype: ArchetypeId;
  needsCharacterSelection?: boolean;
  activeTitle: string;
  unlockedTitles: string[];
  totalXp: number;
  attributes: CharacterAttributes;
  unlockedMilestones: number[];
  unlockedAchievements: Record<string, string>; // id -> ISO timestamp
  totalMissionsCompleted: number;
  totalHabitsCompleted: number;
  totalGoalsCompleted: number;
  mainQuestsWithSubsCompleted: number;
  lastProcessedDate: string; // YYYY-MM-DD for local midnight checks
  xpMigrationVersion?: number;
  bestiaryDiscovered?: Record<string, string>; // creatureId -> ISO timestamp
  bestiaryMigrationVersion?: number;
  archivedCreatureDefeats?: Record<string, number>; // defeats preserved if completed records are deleted
  settings: AppSettings;
  createdAt: string;
}

export type CodexEntryType = 'note' | 'list';

export interface CodexListItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface CodexNote {
  id: string;
  type: 'note';
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CodexList {
  id: string;
  type: 'list';
  title: string;
  items: CodexListItem[];
  createdAt: string;
  updatedAt: string;
}

export type CodexEntry = CodexNote | CodexList;

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  profile: CharacterProfile;
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  activityLogs: ActivityLog[];
  codexEntries?: CodexEntry[];
}

export interface RankTier {
  name: string;
  minLevel: number;
  maxLevel: number;
  color: string;
  badgeText: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  rewardTitle?: string;
  description: string;
  icon: 'sword' | 'star' | 'flame' | 'trophy' | 'crown' | 'shield' | 'scroll' | 'gem';
  accent: string;
  check: (ctx: {
    profile: CharacterProfile;
    level: number;
    longestStreak: number;
    currentStreak: number;
  }) => boolean;
}
