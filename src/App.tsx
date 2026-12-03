import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Home,
  ScrollText,
  Settings,
  Target,
  User,
} from 'lucide-react';
import {
  ActivityDifficulty,
  ActivityLog,
  AppBackupPayload,
  AppSection,
  AppSettings,
  ArchetypeId,
  AttributeKey,
  CharacterProfile,
  CodexEntry,
  Gender,
  Goal,
  GoalStatus,
  GoalTerm,
  Habit,
  HabitLog,
  HabitScheduleType,
  Mission,
  MissionCategory,
  MissionDifficulty,
  NavTab,
  SubMission,
  WeeklyBossState,
} from './types/rpg';
import {
  BOSS_DAMAGE_PER_COMPLETION,
  getCurrentWeeklyBoss,
  getWeekCycleBounds,
  getWeekKey,
  WEEKLY_ADVERSARY_ENABLED,
} from './utils/boss';
import { CardGeneratorModal } from './components/CardGeneratorModal';
import {
  createDefaultProfile,
  deleteCodexEntryRecord,
  deleteGoalRecord,
  deleteHabitAndLogs,
  deleteHabitLogRecord,
  deleteMissionRecord,
  exportBackupPayload,
  importBackupPayload,
  loadAllData,
  putHabitLog,
  resetAllDatabaseData,
  resetSectionStore,
  saveProfile,
  upsertActivityLog,
  upsertCodexEntry,
  upsertGoal,
  upsertHabit,
  upsertMission,
  upsertMissionsBatch,
} from './db/indexedDb';
import { getTodayKey, isHabitScheduledOnDate } from './utils/date';
import {
  ACHIEVEMENTS,
  ATTRIBUTE_META,
  calculateLevelState,
  calculateStreaks,
  DIFFICULTY_ATTR_POINTS,
  DIFFICULTY_XP,
  evaluateProgressionMilestones,
  GOAL_DIFFICULTY_XP,
  HABIT_DIFFICULTY_XP,
  MAIN_QUEST_BONUS_ATTR,
  MAIN_QUEST_BONUS_XP,
  processMidnightTransitions,
} from './utils/progression';
import {
  BestiaryCreature,
  computeBestiaryStats,
  getCreatureById,
  hasAnyLiveDefeat,
  pickDeterministicCreatureForXp,
  pickRandomCreatureForXp,
  resolveCreatureForEdit,
} from './utils/bestiaryData';
import { playSound } from './utils/sound';
import { APP_BUILD_ID } from './utils/appVersion';
import { consumeJustUpdatedFlag } from './utils/pwaUpdate';
import { BrandLogo } from './components/BrandLogo';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { NotificationOverlay, ToastItem } from './components/NotificationOverlay';
import { LevelUpModal } from './components/LevelUpModal';
import { MissionModal } from './components/MissionModal';
import { HabitModal } from './components/HabitModal';
import { GoalModal } from './components/GoalModal';
import { CharacterMigrationModal } from './components/CharacterMigrationModal';
import { OnboardingView } from './views/OnboardingView';
import { HomeView } from './views/HomeView';
import { MissionsView } from './views/MissionsView';
import { HabitsView } from './views/HabitsView';
import { GoalsView } from './views/GoalsView';
import { CalendarView } from './views/CalendarView';
import { CharacterView } from './views/CharacterView';
import { BestiaryView } from './views/BestiaryView';
import { CodexView } from './views/CodexView';
import { StatsView } from './views/StatsView';
import { SettingsView } from './views/SettingsView';

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'quests', label: 'Quests', Icon: ScrollText },
  { id: 'habits', label: 'Habits', Icon: CheckSquare },
  { id: 'goals', label: 'Goals', Icon: Target },
  { id: 'character', label: 'You', Icon: User },
];

const NAV_ORDER: NavTab[] = NAV_ITEMS.map((item) => item.id);

export default function App() {
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [lastNavTab, setLastNavTab] = useState<NavTab>('home');
  const [slideDir, setSlideDir] = useState<'left' | 'right' | null>(null);

  const swipeContainerRef = useRef<HTMLDivElement | null>(null);
  const suppressClickRef = useRef(false);
  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    lock: 'none' | 'horizontal' | 'vertical';
    lastDx: number;
  } | null>(null);

  const [profile, setProfile] = useState<CharacterProfile>(() => createDefaultProfile());
  const [missions, setMissions] = useState<Mission[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [codexEntries, setCodexEntries] = useState<CodexEntry[]>([]);

  // Modals & Notifications
  const [missionModalOpen, setMissionModalOpen] = useState(false);
  const [editingMission, setEditingMission] = useState<Mission | null>(null);
  const [defaultMissionCategory, setDefaultMissionCategory] = useState<MissionCategory>('daily');

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [levelUpTarget, setLevelUpTarget] = useState<number | null>(null);
  const [xpToast, setXpToast] = useState<ToastItem | null>(null);
  const [achievementBanner, setAchievementBanner] = useState<{
    id: string;
    title: string;
    description: string;
  } | null>(null);
  const [creatureDiscoveryBanner, setCreatureDiscoveryBanner] = useState<{
    creature: BestiaryCreature;
  } | null>(null);
  const [recentlyDefeatedIds, setRecentlyDefeatedIds] = useState<Record<string, boolean>>({});

  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const undoMissionRef = useRef<(missionId: string) => Promise<void>>(async () => {});
  const toggleHabitRef = useRef<(habitId: string) => Promise<void>>(async () => {});

  const currentBoss = getCurrentWeeklyBoss();
  const weekKey = getWeekKey();
  const { weekStart, weekEnd } = getWeekCycleBounds();

  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [cardModalType, setCardModalType] = useState<'character' | 'victory'>('character');

  const [weeklyBossState, setWeeklyBossState] = useState<WeeklyBossState>(() => {
    try {
      const saved = localStorage.getItem('nxt_lvl_weekly_boss');
      if (saved) {
        const parsed: WeeklyBossState = JSON.parse(saved);
        if (parsed.weekKey === weekKey && parsed.bossId === currentBoss.id) {
          return parsed;
        }
      }
    } catch {}
    return {
      weekKey,
      bossId: currentBoss.id,
      currentHealth: currentBoss.maxHealth,
      maxHealth: currentBoss.maxHealth,
      defeated: false,
      rewardClaimed: false,
    };
  });

  // Only count completions inside the current local Monday–Sunday week (used when Weekly Adversary is active)
  const weeklyCompletionsCount = WEEKLY_ADVERSARY_ENABLED
    ? activityLogs
        .filter((a) => a.date >= weekStart && a.date <= weekEnd)
        .reduce((acc, a) => acc + (a.missionsCompleted || 0) + (a.habitsCompleted || 0), 0)
    : 0;

  useEffect(() => {
    if (!WEEKLY_ADVERSARY_ENABLED) return;
    const damage = weeklyCompletionsCount * BOSS_DAMAGE_PER_COMPLETION;
    const nextHp = Math.max(0, currentBoss.maxHealth - damage);
    const isDefeated = nextHp <= 0;

    setWeeklyBossState((prev) => {
      if (prev.weekKey !== weekKey || prev.bossId !== currentBoss.id) {
        const nextState = {
          weekKey,
          bossId: currentBoss.id,
          currentHealth: nextHp,
          maxHealth: currentBoss.maxHealth,
          defeated: isDefeated,
          rewardClaimed: false,
        };
        try {
          localStorage.setItem('nxt_lvl_weekly_boss', JSON.stringify(nextState));
        } catch {}
        return nextState;
      }
      if (prev.currentHealth !== nextHp || prev.defeated !== isDefeated) {
        const updated = {
          ...prev,
          currentHealth: nextHp,
          defeated: isDefeated,
        };
        try {
          localStorage.setItem('nxt_lvl_weekly_boss', JSON.stringify(updated));
        } catch {}
        return updated;
      }
      return prev;
    });
  }, [weeklyCompletionsCount, currentBoss, weekKey]);

  // Apply selected theme to root element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', profile.settings.theme);
  }, [profile.settings.theme]);

  const runMidnightCheck = useCallback(
    async (currentMissions: Mission[], currentProfile: CharacterProfile) => {
      const today = getTodayKey();
      const { updatedMissions, changed } = processMidnightTransitions(currentMissions, today);
      if (changed.length > 0) {
        setMissions(updatedMissions);
        await upsertMissionsBatch(changed);
      }
      if (currentProfile.lastProcessedDate !== today) {
        const nextProf = { ...currentProfile, lastProcessedDate: today };
        setProfile(nextProf);
        await saveProfile(nextProf);
      }
    },
    []
  );

  // Initial IndexedDB load + midnight check
  useEffect(() => {
    let mounted = true;
    loadAllData()
      .then(async (data) => {
        if (!mounted) return;
        const today = getTodayKey();
        const { updatedMissions, changed } = processMidnightTransitions(data.missions, today);
        if (changed.length > 0) {
          await upsertMissionsBatch(changed);
        }
        let prof = data.profile;
        if (prof.lastProcessedDate !== today) {
          prof = { ...prof, lastProcessedDate: today };
          await saveProfile(prof);
        }
        if (!mounted) return;
        setProfile(prof);
        setMissions(updatedMissions);
        setHabits(data.habits);
        setHabitLogs(data.habitLogs);
        setGoals(data.goals);
        setActivityLogs(data.activityLogs);
        setCodexEntries(data.codexEntries);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Re-check local midnight boundary on focus or every 60s
  useEffect(() => {
    const check = () => {
      if (loading) return;
      if (profile.lastProcessedDate !== getTodayKey()) {
        void runMidnightCheck(missions, profile);
      }
    };
    const interval = setInterval(check, 60000);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', check);
    };
  }, [loading, missions, profile, runMidnightCheck]);

  // Auto-dismiss toasts
  useEffect(() => {
    if (!xpToast) return;
    const delay = xpToast.onUndo ? 3800 : 2600;
    const t = setTimeout(() => setXpToast(null), delay);
    return () => clearTimeout(t);
  }, [xpToast]);

  useEffect(() => {
    if (!achievementBanner) return;
    const t = setTimeout(() => setAchievementBanner(null), 4000);
    return () => clearTimeout(t);
  }, [achievementBanner]);

  useEffect(() => {
    if (!creatureDiscoveryBanner) return;
    const t = setTimeout(() => setCreatureDiscoveryBanner(null), 3800);
    return () => clearTimeout(t);
  }, [creatureDiscoveryBanner]);

  const checkedJustUpdatedRef = useRef(false);
  useEffect(() => {
    if (loading || !profile.onboarded || checkedJustUpdatedRef.current) return;
    checkedJustUpdatedRef.current = true;
    if (consumeJustUpdatedFlag()) {
      setXpToast({
        id: `pwa_updated_${Date.now()}`,
        type: 'success',
        message: `Updated to latest version (${APP_BUILD_ID})`,
      });
    }
  }, [loading, profile.onboarded]);

  const sound = useCallback(
    (fx: Parameters<typeof playSound>[0]) => {
      playSound(fx, profile.settings.soundEnabled, profile.settings.soundVolume);
    },
    [profile.settings.soundEnabled, profile.settings.soundVolume]
  );

  const triggerDefeatAnim = useCallback((entityId: string) => {
    setRecentlyDefeatedIds((prev) => ({ ...prev, [entityId]: true }));
    window.setTimeout(() => {
      setRecentlyDefeatedIds((prev) => {
        if (!prev[entityId]) return prev;
        const next = { ...prev };
        delete next[entityId];
        return next;
      });
    }, 650);
  }, []);

  const bestiaryStats = useMemo(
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

  const getSmartCreatureCtx = useCallback(
    (excludeActivityId?: string) => ({
      profile,
      missions,
      habits,
      habitLogs,
      goals,
      defeatsByCreature: bestiaryStats.defeatsByCreature,
      excludeActivityId,
    }),
    [profile, missions, habits, habitLogs, goals, bestiaryStats.defeatsByCreature]
  );

  const navigateToSection = useCallback(
    (nextSection: AppSection) => {
      if (nextSection === activeSection) return;
      const prevIdx = NAV_ORDER.indexOf(activeSection as NavTab);
      const nextIdx = NAV_ORDER.indexOf(nextSection as NavTab);
      if (prevIdx !== -1 && nextIdx !== -1) {
        setSlideDir(nextIdx > prevIdx ? 'right' : 'left');
      } else {
        setSlideDir(null);
      }
      if (NAV_ORDER.includes(nextSection as NavTab)) {
        setLastNavTab(nextSection as NavTab);
      }
      setActiveSection(nextSection);
      window.scrollTo({ top: 0, behavior: 'auto' });
      // Clear slideDir after animation completes so no permanent transform locks scrolling!
      window.setTimeout(() => {
        setSlideDir(null);
      }, 220);
    },
    [activeSection]
  );

  const anyModalOpen =
    missionModalOpen ||
    habitModalOpen ||
    goalModalOpen ||
    settingsOpen ||
    cardModalOpen ||
    levelUpTarget !== null ||
    Boolean(profile.onboarded && profile.needsCharacterSelection);

  const isPrimarySwipeable = NAV_ORDER.includes(activeSection as NavTab);

  const resetSwipeTransform = useCallback((animate = true) => {
    const el = swipeContainerRef.current;
    if (!el) return;
    el.style.transition = animate ? 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none';
    el.style.transform = 'translate3d(0, 0, 0)';
  }, []);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (anyModalOpen || !isPrimarySwipeable || e.touches.length !== 1) {
        touchStateRef.current = null;
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target) {
        if (
          target.closest(
            'input, textarea, select, option, [role="slider"], [data-no-swipe="true"], .recharts-wrapper'
          )
        ) {
          touchStateRef.current = null;
          return;
        }
        let cursor: HTMLElement | null = target;
        while (cursor && cursor !== swipeContainerRef.current) {
          if (cursor.scrollWidth > cursor.clientWidth + 2) {
            const overflowX = window.getComputedStyle(cursor).overflowX;
            if (overflowX === 'auto' || overflowX === 'scroll') {
              touchStateRef.current = null;
              return;
            }
          }
          cursor = cursor.parentElement;
        }
      }

      const touch = e.touches[0];
      touchStateRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: performance.now(),
        lock: 'none',
        lastDx: 0,
      };
    },
    [anyModalOpen, isPrimarySwipeable]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      const state = touchStateRef.current;
      if (!state || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const dx = touch.clientX - state.startX;
      const dy = touch.clientY - state.startY;

      if (state.lock === 'none') {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) >= Math.abs(dx) * 0.7) {
          state.lock = 'vertical';
          return;
        }
        if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          state.lock = 'horizontal';
          if (swipeContainerRef.current) {
            swipeContainerRef.current.style.transition = 'none';
          }
        } else {
          return;
        }
      }

      if (state.lock === 'horizontal') {
        state.lastDx = dx;
        const idx = NAV_ORDER.indexOf(activeSection as NavTab);
        const atBoundary =
          (idx === 0 && dx > 0) || (idx === NAV_ORDER.length - 1 && dx < 0);
        const offset = atBoundary
          ? Math.sign(dx) * Math.min(26, Math.abs(dx) * 0.2)
          : Math.sign(dx) * Math.min(92, Math.abs(dx) * 0.42);

        if (swipeContainerRef.current) {
          swipeContainerRef.current.style.transform = `translate3d(${offset}px, 0, 0)`;
        }
      }
    },
    [activeSection]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      const state = touchStateRef.current;
      touchStateRef.current = null;
      if (!state) return;

      if (state.lock !== 'horizontal') {
        resetSwipeTransform(false);
        return;
      }

      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);

      const dx = state.lastDx;
      const elapsed = Math.max(1, performance.now() - state.startTime);
      const velocity = Math.abs(dx) / elapsed;
      const idx = NAV_ORDER.indexOf(activeSection as NavTab);
      const shouldSwitch =
        idx !== -1 &&
        e.type === 'touchend' &&
        (Math.abs(dx) >= 54 || (Math.abs(dx) >= 28 && velocity >= 0.3));

      resetSwipeTransform(true);

      if (shouldSwitch) {
        if (dx < 0 && idx < NAV_ORDER.length - 1) {
          sound('click');
          navigateToSection(NAV_ORDER[idx + 1]);
        } else if (dx > 0 && idx > 0) {
          sound('click');
          navigateToSection(NAV_ORDER[idx - 1]);
        }
      }
    },
    [activeSection, navigateToSection, resetSwipeTransform, sound]
  );

  const handleMainClickCapture = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const applyProgressionUpdates = useCallback(
    async (
      prevProfile: CharacterProfile,
      nextProfile: CharacterProfile,
      nextActivityLogs: ActivityLog[]
    ) => {
      const prevLevel = calculateLevelState(prevProfile.totalXp).level;
      const nextLevel = calculateLevelState(nextProfile.totalXp).level;

      const { currentStreak, longestStreak } = calculateStreaks(nextActivityLogs, getTodayKey());
      const { newlyUnlockedAchievements, newlyUnlockedTitles } = evaluateProgressionMilestones(
        nextProfile,
        longestStreak,
        currentStreak
      );

      let finalProfile = nextProfile;
      if (newlyUnlockedAchievements.length > 0 || newlyUnlockedTitles.length > 0) {
        const now = new Date().toISOString();
        const updatedMap = { ...nextProfile.unlockedAchievements };
        for (const id of newlyUnlockedAchievements) {
          updatedMap[id] = now;
        }
        finalProfile = {
          ...nextProfile,
          unlockedAchievements: updatedMap,
          unlockedTitles: Array.from(
            new Set([...nextProfile.unlockedTitles, ...newlyUnlockedTitles])
          ),
        };
      }

      if (nextLevel > prevLevel) {
        const updatedMilestones = Array.from(
          new Set([...finalProfile.unlockedMilestones, nextLevel])
        );
        finalProfile = { ...finalProfile, unlockedMilestones: updatedMilestones };
        setLevelUpTarget(nextLevel);
        playSound('levelUp', finalProfile.settings.soundEnabled, finalProfile.settings.soundVolume);
      } else if (newlyUnlockedAchievements.length > 0) {
        playSound('achievement', finalProfile.settings.soundEnabled, finalProfile.settings.soundVolume);
      }

      if (newlyUnlockedAchievements.length > 0) {
        const def = ACHIEVEMENTS.find((a) => a.id === newlyUnlockedAchievements[0]);
        if (def) {
          setAchievementBanner({ id: def.id, title: def.title, description: def.description });
        }
      }

      setProfile(finalProfile);
      await saveProfile(finalProfile);
      return finalProfile;
    },
    []
  );

  // Sync linked Goal progress when missions change
  const syncGoalFromMissions = useCallback(
    async (
      goalId: string,
      updatedMissions: Mission[],
      currentProfile: CharacterProfile,
      currentActivityLogs: ActivityLog[]
    ) => {
      const targetGoal = goals.find((g) => g.id === goalId);
      if (!targetGoal || !targetGoal.useAutoProgress) return;
      const linked = updatedMissions.filter((m) => m.goalId === goalId);
      if (linked.length === 0) return;
      const done = linked.filter((m) => m.status === 'completed').length;
      const pct = Math.round((done / linked.length) * 100);
      const reached100 = pct >= 100;
      const newlyCompletedGoal = reached100 && targetGoal.status !== 'completed';
      const goalCreature =
        getCreatureById(targetGoal.creatureId) ||
        pickDeterministicCreatureForXp(targetGoal.xpReward, targetGoal.id);

      const updatedGoal: Goal = {
        ...targetGoal,
        creatureId: targetGoal.creatureId || goalCreature.id,
        progress: pct,
        status: reached100 ? 'completed' : 'active',
        completedAt: reached100 ? targetGoal.completedAt || new Date().toISOString() : undefined,
        xpAwarded: targetGoal.xpAwarded || (reached100 && targetGoal.xpReward > 0),
      };

      setGoals((prev) => prev.map((g) => (g.id === goalId ? updatedGoal : g)));
      await upsertGoal(updatedGoal);

      if (newlyCompletedGoal) {
        triggerDefeatAnim(goalId);
      }

      const isNewGoalCreature =
        newlyCompletedGoal && !currentProfile.bestiaryDiscovered?.[goalCreature.id];

      if (reached100 && !targetGoal.xpAwarded && targetGoal.xpReward > 0) {
        const today = getTodayKey();
        const existingDay = currentActivityLogs.find((a) => a.date === today) || {
          date: today,
          xpEarned: 0,
          missionsCompleted: 0,
          habitsCompleted: 0,
          goalsCompleted: 0,
        };
        const nextDay: ActivityLog = {
          ...existingDay,
          xpEarned: existingDay.xpEarned + targetGoal.xpReward,
          goalsCompleted: (existingDay.goalsCompleted || 0) + 1,
        };
        const nextLogs = currentActivityLogs.some((a) => a.date === today)
          ? currentActivityLogs.map((a) => (a.date === today ? nextDay : a))
          : [...currentActivityLogs, nextDay];
        setActivityLogs(nextLogs);
        await upsertActivityLog(nextDay);

        const nextDiscovered = isNewGoalCreature
          ? {
              ...(currentProfile.bestiaryDiscovered || {}),
              [goalCreature.id]: new Date().toISOString(),
            }
          : currentProfile.bestiaryDiscovered;

        const nextProf: CharacterProfile = {
          ...currentProfile,
          totalXp: currentProfile.totalXp + targetGoal.xpReward,
          totalGoalsCompleted: currentProfile.totalGoalsCompleted + 1,
          bestiaryDiscovered: nextDiscovered,
        };
        await applyProgressionUpdates(currentProfile, nextProf, nextLogs);
        if (isNewGoalCreature) {
          setCreatureDiscoveryBanner({ creature: goalCreature });
          sound('discovery');
        } else if (newlyCompletedGoal) {
          sound('defeat');
        }
        setXpToast({ id: `goal_${goalId}_${Date.now()}`, message: `Goal Completed! +${targetGoal.xpReward} XP` });
      } else if (isNewGoalCreature) {
        const nextProf: CharacterProfile = {
          ...currentProfile,
          bestiaryDiscovered: {
            ...(currentProfile.bestiaryDiscovered || {}),
            [goalCreature.id]: new Date().toISOString(),
          },
        };
        setProfile(nextProf);
        await saveProfile(nextProf);
        setCreatureDiscoveryBanner({ creature: goalCreature });
        sound('discovery');
      }
    },
    [goals, applyProgressionUpdates, triggerDefeatAnim, sound]
  );

  const handleClaimWeeklyBossReward = async () => {
    if (!WEEKLY_ADVERSARY_ENABLED || weeklyBossState.rewardClaimed || !weeklyBossState.defeated) {
      return;
    }
    sound('levelUp');
    const gainedXp = currentBoss.rewardXp;
    const nextProf: CharacterProfile = {
      ...profile,
      totalXp: profile.totalXp + gainedXp,
      unlockedTitles: profile.unlockedTitles.includes(currentBoss.rewardTitle)
        ? profile.unlockedTitles
        : [...profile.unlockedTitles, currentBoss.rewardTitle],
    };
    await applyProgressionUpdates(profile, nextProf, activityLogs);

    const updatedState = { ...weeklyBossState, rewardClaimed: true };
    setWeeklyBossState(updatedState);
    try {
      localStorage.setItem('nxt_lvl_weekly_boss', JSON.stringify(updatedState));
    } catch {}

    setXpToast({
      id: `boss_${Date.now()}`,
      message: `Victory! +${gainedXp} XP · Title "${currentBoss.rewardTitle}"`,
    });
    setCardModalType('victory');
    setCardModalOpen(true);
  };

  // Onboarding
  const handleCompleteOnboarding = async (data: {
    name: string;
    gender: Gender;
    archetype: ArchetypeId;
  }) => {
    sound('complete');
    const next: CharacterProfile = {
      ...profile,
      onboarded: true,
      name: data.name,
      gender: data.gender,
      archetype: data.archetype,
      needsCharacterSelection: false,
      lastProcessedDate: getTodayKey(),
    };
    setProfile(next);
    await saveProfile(next);
  };

  // Mission CRUD
  const handleSaveMission = async (data: {
    id?: string;
    title: string;
    description: string;
    category: MissionCategory;
    difficulty: MissionDifficulty;
    xpReward: number;
    attribute: AttributeKey;
    deadline?: string;
    goalId?: string;
    isPriority?: boolean;
    subMissions: SubMission[];
  }) => {
    sound('click');
    const today = getTodayKey();
    const fixedXp = DIFFICULTY_XP[data.difficulty];

    if (data.id) {
      const existing = missions.find((m) => m.id === data.id);
      if (!existing) return;
      const targetXp = existing.xpAwarded ? existing.xpReward : fixedXp;
      const updated: Mission = {
        ...existing,
        title: data.title,
        description: data.description,
        category: data.category,
        difficulty: data.difficulty,
        xpReward: targetXp,
        attribute: data.attribute,
        deadline: data.deadline,
        goalId: data.goalId,
        isPriority: Boolean(data.isPriority),
        subMissions: data.subMissions,
        creatureId: resolveCreatureForEdit(
          existing.creatureId,
          targetXp,
          existing.xpAwarded,
          getSmartCreatureCtx(existing.id)
        ),
      };
      const nextList = missions.map((m) => (m.id === updated.id ? updated : m));
      setMissions(nextList);
      await upsertMission(updated);
      if (updated.goalId) {
        await syncGoalFromMissions(updated.goalId, nextList, profile, activityLogs);
      }
    } else {
      const created: Mission = {
        id: `mis_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: data.title,
        description: data.description,
        category: data.category,
        difficulty: data.difficulty,
        xpReward: fixedXp,
        attribute: data.attribute,
        deadline: data.deadline,
        goalId: data.goalId,
        isPriority: Boolean(data.isPriority),
        status: 'active',
        xpAwarded: false,
        subMissions: data.subMissions,
        creatureId: pickRandomCreatureForXp(fixedXp, getSmartCreatureCtx()).id,
        createdDate: today,
        createdAt: new Date().toISOString(),
      };
      const nextList = [created, ...missions];
      setMissions(nextList);
      await upsertMission(created);
      if (created.goalId) {
        await syncGoalFromMissions(created.goalId, nextList, profile, activityLogs);
      }
    }
  };

  const handleTogglePriority = async (missionId: string) => {
    const target = missions.find((m) => m.id === missionId);
    if (!target || target.status !== 'active') return;
    sound('click');
    const updated: Mission = { ...target, isPriority: !target.isPriority };
    setMissions((prev) => prev.map((m) => (m.id === missionId ? updated : m)));
    await upsertMission(updated);
  };

  const handleDeleteMission = async (missionId: string) => {
    sound('delete');
    const target = missions.find((m) => m.id === missionId);
    let nextProf = profile;
    if (target?.status === 'completed') {
      const cid =
        getCreatureById(target.creatureId)?.id ||
        pickDeterministicCreatureForXp(target.xpReward, target.id).id;
      const timestamp =
        target.completedAt || target.closedDate || target.createdAt || new Date().toISOString();
      nextProf = {
        ...profile,
        archivedCreatureDefeats: {
          ...(profile.archivedCreatureDefeats || {}),
          [cid]: (profile.archivedCreatureDefeats?.[cid] || 0) + 1,
        },
        bestiaryDiscovered: profile.bestiaryDiscovered?.[cid]
          ? profile.bestiaryDiscovered
          : { ...(profile.bestiaryDiscovered || {}), [cid]: timestamp },
      };
      setProfile(nextProf);
      await saveProfile(nextProf);
    }
    const nextList = missions.filter((m) => m.id !== missionId);
    setMissions(nextList);
    await deleteMissionRecord(missionId);
    if (target?.goalId) {
      await syncGoalFromMissions(target.goalId, nextList, nextProf, activityLogs);
    }
  };

  const handleAbandonMission = async (missionId: string) => {
    const mission = missions.find((m) => m.id === missionId);
    if (!mission || mission.status !== 'active') return;
    sound('click');
    const updated: Mission = {
      ...mission,
      status: 'abandoned',
      closedDate: getTodayKey(),
    };
    setMissions((prev) => prev.map((m) => (m.id === missionId ? updated : m)));
    await upsertMission(updated);
  };

  const handleRequeueDailyMission = async (mission: Mission) => {
    sound('click');
    const today = getTodayKey();
    const cloned: Mission = {
      ...mission,
      id: `mis_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      status: 'active',
      completedAt: undefined,
      closedDate: undefined,
      xpAwarded: false,
      bonusAwarded: false,
      creatureId: pickRandomCreatureForXp(mission.xpReward, getSmartCreatureCtx()).id,
      subMissions: mission.subMissions.map((s) => ({ ...s, completed: false })),
      createdDate: today,
      createdAt: new Date().toISOString(),
    };
    setMissions((prev) => [cloned, ...prev]);
    await upsertMission(cloned);
  };

  const handleToggleSubMission = async (missionId: string, subId: string) => {
    const target = missions.find((m) => m.id === missionId);
    if (!target || target.status !== 'active') return;
    sound('click');
    const updated: Mission = {
      ...target,
      subMissions: target.subMissions.map((s) =>
        s.id === subId ? { ...s, completed: !s.completed } : s
      ),
    };
    setMissions((prev) => prev.map((m) => (m.id === missionId ? updated : m)));
    await upsertMission(updated);
  };

  const handleUndoMission = async (missionId: string) => {
    const lockKey = `mission_${missionId}`;
    if (inFlightIdsRef.current.has(lockKey)) return;
    const mission = missions.find((m) => m.id === missionId);
    if (!mission || mission.status !== 'completed') return;

    inFlightIdsRef.current.add(lockKey);
    try {
      sound('click');
      const targetDay = mission.closedDate || getTodayKey();
      const wasXpAwarded = Boolean(mission.xpAwarded);
      const wasBonusAwarded = Boolean(mission.bonusAwarded);

      const revertedMission: Mission = {
        ...mission,
        status: 'active',
        completedAt: undefined,
        closedDate: undefined,
        xpAwarded: false,
        bonusAwarded: false,
      };

      const nextMissions = missions.map((m) => (m.id === missionId ? revertedMission : m));
      setMissions(nextMissions);
      await upsertMission(revertedMission);

      let activeProf = profile;
      let activeLogs = activityLogs;

      const updatedDiscovered = { ...(profile.bestiaryDiscovered || {}) };
      let discoveryCleaned = false;
      if (revertedMission.creatureId && updatedDiscovered[revertedMission.creatureId]) {
        const stillDefeated = hasAnyLiveDefeat({
          creatureId: revertedMission.creatureId,
          profile,
          missions: nextMissions,
          habits,
          habitLogs,
          goals,
        });
        if (!stillDefeated) {
          delete updatedDiscovered[revertedMission.creatureId];
          discoveryCleaned = true;
        }
      }

      if (wasXpAwarded) {
        const lostXp = mission.xpReward + (wasBonusAwarded ? MAIN_QUEST_BONUS_XP : 0);
        const lostAttr =
          DIFFICULTY_ATTR_POINTS[mission.difficulty] +
          (wasBonusAwarded ? MAIN_QUEST_BONUS_ATTR : 0);

        const existingDay = activityLogs.find((a) => a.date === targetDay);
        if (existingDay) {
          const revertedDay: ActivityLog = {
            ...existingDay,
            xpEarned: Math.max(0, existingDay.xpEarned - lostXp),
            missionsCompleted: Math.max(0, existingDay.missionsCompleted - 1),
          };
          activeLogs = activityLogs.map((a) => (a.date === targetDay ? revertedDay : a));
          setActivityLogs(activeLogs);
          await upsertActivityLog(revertedDay);
        }

        const revertedProfile: CharacterProfile = {
          ...profile,
          totalXp: Math.max(0, profile.totalXp - lostXp),
          totalMissionsCompleted: Math.max(0, profile.totalMissionsCompleted - 1),
          mainQuestsWithSubsCompleted: Math.max(
            0,
            profile.mainQuestsWithSubsCompleted - (wasBonusAwarded ? 1 : 0)
          ),
          bestiaryDiscovered: discoveryCleaned ? updatedDiscovered : profile.bestiaryDiscovered,
          attributes: {
            ...profile.attributes,
            [mission.attribute]: Math.max(
              0,
              (profile.attributes[mission.attribute] || 0) - lostAttr
            ),
          },
        };

        activeProf = revertedProfile;
        setProfile(revertedProfile);
        await saveProfile(revertedProfile);
      } else if (discoveryCleaned) {
        const revertedProfile: CharacterProfile = {
          ...profile,
          bestiaryDiscovered: updatedDiscovered,
        };
        activeProf = revertedProfile;
        setProfile(revertedProfile);
        await saveProfile(revertedProfile);
      }

      if (revertedMission.goalId) {
        await syncGoalFromMissions(revertedMission.goalId, nextMissions, activeProf, activeLogs);
      }

      setXpToast({ id: `undo_mis_${Date.now()}`, message: 'Quest completion undone' });
    } finally {
      inFlightIdsRef.current.delete(lockKey);
    }
  };
  undoMissionRef.current = handleUndoMission;

  const handleToggleMission = async (missionId: string) => {
    const lockKey = `mission_${missionId}`;
    if (inFlightIdsRef.current.has(lockKey)) return;
    const mission = missions.find((m) => m.id === missionId);
    if (!mission || mission.status !== 'active') return;

    inFlightIdsRef.current.add(lockKey);
    try {
      const nowIso = new Date().toISOString();
      const today = getTodayKey();

      const hasSubQuests = mission.category === 'main' && mission.subMissions.length > 0;
      const shouldAwardXp = !mission.xpAwarded;
      const shouldAwardMainBonus = hasSubQuests && !mission.bonusAwarded;

      const missionCreature =
        getCreatureById(mission.creatureId) ||
        pickDeterministicCreatureForXp(mission.xpReward, mission.id);

      const updatedMission: Mission = {
        ...mission,
        creatureId: mission.creatureId || missionCreature.id,
        status: 'completed',
        completedAt: nowIso,
        closedDate: today,
        xpAwarded: true,
        bonusAwarded: mission.bonusAwarded || shouldAwardMainBonus,
        subMissions: hasSubQuests
          ? mission.subMissions.map((s) => ({ ...s, completed: true }))
          : mission.subMissions,
      };

      const nextMissions = missions.map((m) => (m.id === missionId ? updatedMission : m));
      setMissions(nextMissions);
      await upsertMission(updatedMission);
      triggerDefeatAnim(missionId);

      const isNewDiscovery = !profile.bestiaryDiscovered?.[missionCreature.id];
      const nextDiscovered = isNewDiscovery
        ? { ...(profile.bestiaryDiscovered || {}), [missionCreature.id]: nowIso }
        : profile.bestiaryDiscovered;

      let activeProf = profile;
      let activeLogs = activityLogs;

      if (shouldAwardXp) {
        sound(isNewDiscovery ? 'discovery' : 'complete');
        const gainedXp = mission.xpReward + (shouldAwardMainBonus ? MAIN_QUEST_BONUS_XP : 0);
        const gainedAttr =
          DIFFICULTY_ATTR_POINTS[mission.difficulty] +
          (shouldAwardMainBonus ? MAIN_QUEST_BONUS_ATTR : 0);

        const existingDay = activityLogs.find((a) => a.date === today) || {
          date: today,
          xpEarned: 0,
          missionsCompleted: 0,
          habitsCompleted: 0,
        };
        const nextDay: ActivityLog = {
          ...existingDay,
          xpEarned: existingDay.xpEarned + gainedXp,
          missionsCompleted: existingDay.missionsCompleted + 1,
        };
        activeLogs = activityLogs.some((a) => a.date === today)
          ? activityLogs.map((a) => (a.date === today ? nextDay : a))
          : [...activityLogs, nextDay];

        setActivityLogs(activeLogs);
        await upsertActivityLog(nextDay);

        const nextProfile: CharacterProfile = {
          ...profile,
          totalXp: profile.totalXp + gainedXp,
          totalMissionsCompleted: profile.totalMissionsCompleted + 1,
          mainQuestsWithSubsCompleted:
            profile.mainQuestsWithSubsCompleted + (shouldAwardMainBonus ? 1 : 0),
          bestiaryDiscovered: nextDiscovered,
          attributes: {
            ...profile.attributes,
            [mission.attribute]: (profile.attributes[mission.attribute] || 0) + gainedAttr,
          },
        };

        activeProf = await applyProgressionUpdates(profile, nextProfile, activeLogs);
        if (isNewDiscovery) {
          setCreatureDiscoveryBanner({ creature: missionCreature });
        }
        setXpToast({
          id: `mis_${missionId}_${Date.now()}`,
          message: `+${gainedXp} XP · +${gainedAttr} ${ATTRIBUTE_META[mission.attribute].label}`,
          undoLabel: 'Undo',
          onUndo: () => {
            void undoMissionRef.current(missionId);
          },
        });
      } else if (isNewDiscovery) {
        sound('discovery');
        const nextProfile: CharacterProfile = {
          ...profile,
          bestiaryDiscovered: nextDiscovered,
        };
        activeProf = nextProfile;
        setProfile(nextProfile);
        await saveProfile(nextProfile);
        setCreatureDiscoveryBanner({ creature: missionCreature });
      }

      if (updatedMission.goalId) {
        await syncGoalFromMissions(updatedMission.goalId, nextMissions, activeProf, activeLogs);
      }
    } finally {
      inFlightIdsRef.current.delete(lockKey);
    }
  };

  // Habit CRUD & Today Completion
  const handleSaveHabit = async (data: {
    id?: string;
    title: string;
    description: string;
    difficulty: ActivityDifficulty;
    xpReward: number;
    attribute: AttributeKey;
    scheduleType: HabitScheduleType;
    weekdays: number[];
    weeklyTarget: number;
    intervalDays: number;
  }) => {
    sound('click');
    const today = getTodayKey();
    const fixedXp = HABIT_DIFFICULTY_XP[data.difficulty];
    if (data.id) {
      const existing = habits.find((h) => h.id === data.id);
      if (!existing) return;
      const updated: Habit = {
        ...existing,
        title: data.title,
        description: data.description,
        difficulty: data.difficulty,
        xpReward: fixedXp,
        attribute: data.attribute,
        scheduleType: data.scheduleType,
        weekdays: data.weekdays,
        weeklyTarget: data.weeklyTarget,
        intervalDays: data.intervalDays,
        creatureId: resolveCreatureForEdit(
          existing.creatureId,
          fixedXp,
          false,
          getSmartCreatureCtx(existing.id)
        ),
      };
      setHabits((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
      await upsertHabit(updated);
    } else {
      const created: Habit = {
        id: `hab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: data.title,
        description: data.description,
        difficulty: data.difficulty,
        xpReward: fixedXp,
        attribute: data.attribute,
        scheduleType: data.scheduleType,
        weekdays: data.weekdays,
        weeklyTarget: data.weeklyTarget,
        intervalDays: data.intervalDays,
        creatureId: pickRandomCreatureForXp(fixedXp, getSmartCreatureCtx()).id,
        createdDate: today,
        createdAt: new Date().toISOString(),
      };
      setHabits((prev) => [...prev, created]);
      await upsertHabit(created);
    }
  };

  const handleDeleteHabit = async (habitId: string) => {
    sound('delete');
    const targetHabit = habits.find((h) => h.id === habitId);
    const logsForHabit = habitLogs.filter((l) => l.habitId === habitId);
    if (logsForHabit.length > 0) {
      const nextArchived = { ...(profile.archivedCreatureDefeats || {}) };
      const nextDiscovered = { ...(profile.bestiaryDiscovered || {}) };
      const seenLogIds = new Set<string>();
      const fallbackCid = targetHabit
        ? getCreatureById(targetHabit.creatureId)?.id ||
          pickDeterministicCreatureForXp(targetHabit.xpReward, targetHabit.id).id
        : undefined;

      for (const log of logsForHabit) {
        if (seenLogIds.has(log.id)) continue;
        seenLogIds.add(log.id);
        const resolvedCid =
          (log.creatureId && getCreatureById(log.creatureId)?.id) || fallbackCid;
        if (!resolvedCid) continue;
        nextArchived[resolvedCid] = (nextArchived[resolvedCid] || 0) + 1;
        if (!nextDiscovered[resolvedCid]) {
          nextDiscovered[resolvedCid] = log.completedAt || log.date || new Date().toISOString();
        }
      }

      const nextProf: CharacterProfile = {
        ...profile,
        archivedCreatureDefeats: nextArchived,
        bestiaryDiscovered: nextDiscovered,
      };
      setProfile(nextProf);
      await saveProfile(nextProf);
    }
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    setHabitLogs((prev) => prev.filter((l) => l.habitId !== habitId));
    await deleteHabitAndLogs(habitId);
  };

  const handleToggleHabitToday = async (habitId: string) => {
    const lockKey = `habit_${habitId}`;
    if (inFlightIdsRef.current.has(lockKey)) return;

    const habit = habits.find((h) => h.id === habitId);
    if (!habit) return;
    const today = getTodayKey();
    if (!isHabitScheduledOnDate(habit, today)) return;

    inFlightIdsRef.current.add(lockKey);
    try {
      const logId = `${habitId}_${today}`;
      const existingLog = habitLogs.find((l) => l.id === logId);

      const habitCreature =
        getCreatureById(habit.creatureId) ||
        pickDeterministicCreatureForXp(habit.xpReward, habit.id);
      const ensuredHabitCreatureId = habit.creatureId || habitCreature.id;

      if (existingLog) {
        // Exact symmetric undo for same-day accidental tap
        sound('click');
        const nextHabitLogs = habitLogs.filter((l) => l.id !== logId);
        setHabitLogs(nextHabitLogs);
        await deleteHabitLogRecord(logId);

        const existingDay = activityLogs.find((a) => a.date === today);
        if (existingDay) {
          const revertedDay: ActivityLog = {
            ...existingDay,
            xpEarned: Math.max(0, existingDay.xpEarned - existingLog.xpAwarded),
            habitsCompleted: Math.max(0, existingDay.habitsCompleted - 1),
          };
          setActivityLogs((prev) => prev.map((a) => (a.date === today ? revertedDay : a)));
          await upsertActivityLog(revertedDay);
        }

        const nextAttrs = { ...profile.attributes };
        nextAttrs[habit.attribute] = Math.max(0, (nextAttrs[habit.attribute] || 0) - 1);
        if (habit.attribute !== 'character') {
          nextAttrs.character = Math.max(0, (nextAttrs.character || 0) - 1);
        }

        const logCreatureId =
          (existingLog.creatureId && getCreatureById(existingLog.creatureId)?.id) ||
          ensuredHabitCreatureId;
        const updatedDiscovered = { ...(profile.bestiaryDiscovered || {}) };
        let discoveryCleaned = false;
        if (updatedDiscovered[logCreatureId]) {
          const stillDefeated = hasAnyLiveDefeat({
            creatureId: logCreatureId,
            profile,
            missions,
            habits,
            habitLogs: nextHabitLogs,
            goals,
          });
          if (!stillDefeated) {
            delete updatedDiscovered[logCreatureId];
            discoveryCleaned = true;
          }
        }

        const revertedProfile: CharacterProfile = {
          ...profile,
          totalXp: Math.max(0, profile.totalXp - existingLog.xpAwarded),
          totalHabitsCompleted: Math.max(0, profile.totalHabitsCompleted - 1),
          bestiaryDiscovered: discoveryCleaned ? updatedDiscovered : profile.bestiaryDiscovered,
          attributes: nextAttrs,
        };
        setProfile(revertedProfile);
        await saveProfile(revertedProfile);
        setXpToast({ id: `hab_undo_${Date.now()}`, message: 'Habit check undone' });
        return;
      }

      if (!habit.creatureId) {
        const updatedHabit: Habit = { ...habit, creatureId: ensuredHabitCreatureId };
        setHabits((prev) => prev.map((h) => (h.id === habitId ? updatedHabit : h)));
        await upsertHabit(updatedHabit);
      }

      const nowIso = new Date().toISOString();
      const isNewDiscovery = !profile.bestiaryDiscovered?.[habitCreature.id];
      sound(isNewDiscovery ? 'discovery' : 'habit');

      const newLog: HabitLog = {
        id: logId,
        habitId,
        date: today,
        completedAt: nowIso,
        xpAwarded: habit.xpReward,
        creatureId: ensuredHabitCreatureId,
      };
      setHabitLogs((prev) => [...prev, newLog]);
      await putHabitLog(newLog);
      triggerDefeatAnim(habitId);

      const existingDay = activityLogs.find((a) => a.date === today) || {
        date: today,
        xpEarned: 0,
        missionsCompleted: 0,
        habitsCompleted: 0,
      };
      const nextDay: ActivityLog = {
        ...existingDay,
        xpEarned: existingDay.xpEarned + habit.xpReward,
        habitsCompleted: existingDay.habitsCompleted + 1,
      };
      const nextActivityLogs = activityLogs.some((a) => a.date === today)
        ? activityLogs.map((a) => (a.date === today ? nextDay : a))
        : [...activityLogs, nextDay];

      setActivityLogs(nextActivityLogs);
      await upsertActivityLog(nextDay);

      const nextAttrs = { ...profile.attributes };
      nextAttrs[habit.attribute] = (nextAttrs[habit.attribute] || 0) + 1;
      if (habit.attribute !== 'character') {
        nextAttrs.character = (nextAttrs.character || 0) + 1;
      }

      const nextProfile: CharacterProfile = {
        ...profile,
        totalXp: profile.totalXp + habit.xpReward,
        totalHabitsCompleted: profile.totalHabitsCompleted + 1,
        bestiaryDiscovered: isNewDiscovery
          ? { ...(profile.bestiaryDiscovered || {}), [habitCreature.id]: nowIso }
          : profile.bestiaryDiscovered,
        attributes: nextAttrs,
      };

      await applyProgressionUpdates(profile, nextProfile, nextActivityLogs);
      if (isNewDiscovery) {
        setCreatureDiscoveryBanner({ creature: habitCreature });
      }
      setXpToast({
        id: `hab_${habitId}_${Date.now()}`,
        message: `+${habit.xpReward} XP · +1 ${ATTRIBUTE_META[habit.attribute].label}`,
        undoLabel: 'Undo',
        onUndo: () => {
          void toggleHabitRef.current(habitId);
        },
      });
    } finally {
      inFlightIdsRef.current.delete(lockKey);
    }
  };
  toggleHabitRef.current = handleToggleHabitToday;

  // Goals CRUD
  const handleSaveGoal = async (data: {
    id?: string;
    title: string;
    description: string;
    term: GoalTerm;
    category: string;
    difficulty: ActivityDifficulty;
    targetDate?: string;
    progress: number;
    useAutoProgress: boolean;
    status: GoalStatus;
    xpReward: number;
  }) => {
    sound('click');
    const fixedXp = GOAL_DIFFICULTY_XP[data.difficulty];
    if (data.id) {
      const existing = goals.find((g) => g.id === data.id);
      if (!existing) return;
      const targetXp = existing.xpAwarded ? existing.xpReward : fixedXp;
      const updated: Goal = {
        ...existing,
        title: data.title,
        description: data.description,
        term: data.term,
        category: data.category,
        difficulty: existing.xpAwarded ? existing.difficulty || data.difficulty : data.difficulty,
        targetDate: data.targetDate,
        progress: existing.xpAwarded ? 100 : data.progress,
        useAutoProgress: data.useAutoProgress,
        status: existing.status === 'completed' ? 'completed' : data.status,
        xpReward: targetXp,
        creatureId: resolveCreatureForEdit(
          existing.creatureId,
          targetXp,
          existing.xpAwarded || existing.status === 'completed',
          getSmartCreatureCtx(existing.id)
        ),
      };
      setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      await upsertGoal(updated);
    } else {
      const created: Goal = {
        id: `gol_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: data.title,
        description: data.description,
        term: data.term,
        category: data.category,
        difficulty: data.difficulty,
        targetDate: data.targetDate,
        progress: Math.min(95, data.progress),
        useAutoProgress: data.useAutoProgress,
        status: 'active',
        xpReward: fixedXp,
        xpAwarded: false,
        creatureId: pickRandomCreatureForXp(fixedXp, getSmartCreatureCtx()).id,
        createdAt: new Date().toISOString(),
      };
      setGoals((prev) => [created, ...prev]);
      await upsertGoal(created);
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    sound('delete');
    const target = goals.find((g) => g.id === goalId);
    if (target?.status === 'completed') {
      const cid =
        getCreatureById(target.creatureId)?.id ||
        pickDeterministicCreatureForXp(target.xpReward, target.id).id;
      const timestamp = target.completedAt || target.createdAt || new Date().toISOString();
      const nextProf: CharacterProfile = {
        ...profile,
        archivedCreatureDefeats: {
          ...(profile.archivedCreatureDefeats || {}),
          [cid]: (profile.archivedCreatureDefeats?.[cid] || 0) + 1,
        },
        bestiaryDiscovered: profile.bestiaryDiscovered?.[cid]
          ? profile.bestiaryDiscovered
          : { ...(profile.bestiaryDiscovered || {}), [cid]: timestamp },
      };
      setProfile(nextProf);
      await saveProfile(nextProf);
    }
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
    await deleteGoalRecord(goalId);
    // Unlink any missions referencing this goal
    const affected = missions.filter((m) => m.goalId === goalId);
    if (affected.length > 0) {
      const cleaned = affected.map((m) => ({ ...m, goalId: undefined }));
      setMissions((prev) => prev.map((m) => (m.goalId === goalId ? { ...m, goalId: undefined } : m)));
      await upsertMissionsBatch(cleaned);
    }
  };

  const handleUpdateGoalProgress = async (goalId: string, progress: number) => {
    const goal = goals.find((g) => g.id === goalId);
    if (!goal || goal.status === 'completed') return;
    sound('click');
    const updated: Goal = { ...goal, progress: Math.max(0, Math.min(99, progress)) };
    setGoals((prev) => prev.map((g) => (g.id === goalId ? updated : g)));
    await upsertGoal(updated);
  };

  const handleCompleteGoal = async (goalId: string) => {
    const lockKey = `goal_${goalId}`;
    if (inFlightIdsRef.current.has(lockKey)) return;
    const goal = goals.find((g) => g.id === goalId);
    if (!goal || goal.status === 'completed') return;

    inFlightIdsRef.current.add(lockKey);
    try {
      const nowIso = new Date().toISOString();
      const goalCreature =
        getCreatureById(goal.creatureId) ||
        pickDeterministicCreatureForXp(goal.xpReward, goal.id);
      const shouldAward = !goal.xpAwarded && goal.xpReward > 0;
      const updated: Goal = {
        ...goal,
        creatureId: goal.creatureId || goalCreature.id,
        progress: 100,
        status: 'completed',
        xpAwarded: true,
        completedAt: nowIso,
      };
      setGoals((prev) => prev.map((g) => (g.id === goalId ? updated : g)));
      await upsertGoal(updated);
      triggerDefeatAnim(goalId);

      const isNewDiscovery = !profile.bestiaryDiscovered?.[goalCreature.id];
      const nextDiscovered = isNewDiscovery
        ? { ...(profile.bestiaryDiscovered || {}), [goalCreature.id]: nowIso }
        : profile.bestiaryDiscovered;

      if (shouldAward) {
        sound(isNewDiscovery ? 'discovery' : 'defeat');
        const today = getTodayKey();
        const existingDay = activityLogs.find((a) => a.date === today) || {
          date: today,
          xpEarned: 0,
          missionsCompleted: 0,
          habitsCompleted: 0,
          goalsCompleted: 0,
        };
        const nextDay: ActivityLog = {
          ...existingDay,
          xpEarned: existingDay.xpEarned + goal.xpReward,
          goalsCompleted: (existingDay.goalsCompleted || 0) + 1,
        };
        const nextLogs = activityLogs.some((a) => a.date === today)
          ? activityLogs.map((a) => (a.date === today ? nextDay : a))
          : [...activityLogs, nextDay];
        setActivityLogs(nextLogs);
        await upsertActivityLog(nextDay);

        const nextProf: CharacterProfile = {
          ...profile,
          totalXp: profile.totalXp + goal.xpReward,
          totalGoalsCompleted: profile.totalGoalsCompleted + 1,
          bestiaryDiscovered: nextDiscovered,
        };
        await applyProgressionUpdates(profile, nextProf, nextLogs);
        if (isNewDiscovery) {
          setCreatureDiscoveryBanner({ creature: goalCreature });
        }
        setXpToast({ id: `goal_${goalId}_${Date.now()}`, message: `Goal Completed! +${goal.xpReward} XP` });
      } else if (isNewDiscovery) {
        sound('discovery');
        const nextProf: CharacterProfile = {
          ...profile,
          bestiaryDiscovered: nextDiscovered,
        };
        setProfile(nextProf);
        await saveProfile(nextProf);
        setCreatureDiscoveryBanner({ creature: goalCreature });
      } else {
        sound('complete');
      }
    } finally {
      inFlightIdsRef.current.delete(lockKey);
    }
  };

  // Profile & Settings Updates
  const handleUpdateSettings = async (patch: Partial<AppSettings>) => {
    const next: CharacterProfile = {
      ...profile,
      settings: { ...profile.settings, ...patch },
    };
    setProfile(next);
    await saveProfile(next);
  };

  const handleUpdateName = async (name: string) => {
    sound('click');
    const next = { ...profile, name };
    setProfile(next);
    await saveProfile(next);
  };

  const handleUpdateCharacter = async (gender: Gender, archetype: ArchetypeId) => {
    sound('complete');
    const next: CharacterProfile = {
      ...profile,
      gender,
      archetype,
      needsCharacterSelection: false,
    };
    setProfile(next);
    await saveProfile(next);
    setXpToast({ id: `char_${Date.now()}`, message: 'Character updated' });
  };

  const handleSelectTitle = async (activeTitle: string) => {
    sound('click');
    const next = { ...profile, activeTitle };
    setProfile(next);
    await saveProfile(next);
  };

  // Data Management
  const handleExportJson = async () => {
    const payload = await exportBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nxtlvl-backup-${getTodayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveCodexEntry = useCallback(async (entry: CodexEntry) => {
    setCodexEntries((prev) => {
      const exists = prev.some((e) => e.id === entry.id);
      const next = exists
        ? prev.map((e) => (e.id === entry.id ? entry : e))
        : [entry, ...prev];
      return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
    await upsertCodexEntry(entry);
  }, []);

  const handleDeleteCodexEntry = useCallback(
    async (entryId: string, options?: { silent?: boolean }) => {
      const deleted = codexEntries.find((e) => e.id === entryId);
      if (!options?.silent) {
        sound('delete');
      }
      setCodexEntries((prev) => prev.filter((e) => e.id !== entryId));
      await deleteCodexEntryRecord(entryId);

      if (deleted && !options?.silent) {
        setXpToast({
          id: `codex_del_${entryId}_${Date.now()}`,
          type: 'info',
          message: deleted.type === 'note' ? 'Note deleted' : 'List deleted',
          undoLabel: 'Undo',
          onUndo: () => {
            sound('click');
            setCodexEntries((prev) =>
              [deleted, ...prev.filter((e) => e.id !== deleted.id)].sort((a, b) =>
                b.updatedAt.localeCompare(a.updatedAt)
              )
            );
            void upsertCodexEntry(deleted);
          },
        });
      }
    },
    [codexEntries, sound]
  );

  const handleConfirmImportPayload = async (payload: AppBackupPayload) => {
    const loaded = await importBackupPayload(payload);
    setProfile(loaded.profile);
    setMissions(loaded.missions);
    setHabits(loaded.habits);
    setHabitLogs(loaded.habitLogs);
    setGoals(loaded.goals);
    setActivityLogs(loaded.activityLogs);
    setCodexEntries(loaded.codexEntries);
    playSound('complete', loaded.profile.settings.soundEnabled, loaded.profile.settings.soundVolume);
  };

  const handleResetSection = async (
    section: 'missions' | 'habits' | 'goals' | 'stats' | 'codex'
  ) => {
    const loaded = await resetSectionStore(section);
    setMissions(loaded.missions);
    setHabits(loaded.habits);
    setHabitLogs(loaded.habitLogs);
    setGoals(loaded.goals);
    setActivityLogs(loaded.activityLogs);
    setCodexEntries(loaded.codexEntries);
  };

  const handleResetAll = async () => {
    const fresh = await resetAllDatabaseData();
    setProfile(fresh.profile);
    setMissions(fresh.missions);
    setHabits(fresh.habits);
    setHabitLogs(fresh.habitLogs);
    setGoals(fresh.goals);
    setActivityLogs(fresh.activityLogs);
    setCodexEntries(fresh.codexEntries);
    setActiveSection('home');
    setLastNavTab('home');
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-[var(--rpg-bg)] flex items-center justify-center p-4">
        <div className="rpg-panel px-6 py-5 text-center space-y-2.5">
          <BrandLogo size={48} className="mx-auto" />
          <p className="font-pixel text-sm text-[var(--rpg-accent-hi)]">NXT LVL</p>
          <p className="text-xs text-[var(--rpg-muted)]">Loading save file...</p>
        </div>
      </div>
    );
  }

  if (!profile.onboarded) {
    return <OnboardingView onComplete={(d) => void handleCompleteOnboarding(d)} />;
  }

  return (
    <div className="min-h-dvh bg-[var(--rpg-bg)] text-[var(--rpg-text)] flex flex-col">
      {/* Compact Top App Bar (48px + top safe area, solid flat surface) */}
      <header className="sticky top-0 z-30 pt-safe bg-[var(--rpg-surface)] border-b-2 border-[var(--rpg-ink)]">
        <div className="max-w-5xl mx-auto h-12 px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => {
              sound('click');
              navigateToSection('home');
            }}
            className="font-display font-extrabold text-base sm:text-lg tracking-tight text-[var(--rpg-accent-hi)] whitespace-nowrap shrink-0 flex items-center gap-2 min-h-[44px]"
          >
            <BrandLogo size={26} />
            <span>NXT LVL</span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
            {NAV_ITEMS.map(({ id, label }) => {
              const active =
                activeSection === id ||
                (activeSection === 'codex' && id === 'quests') ||
                ((activeSection === 'stats' || activeSection === 'bestiary') &&
                  id === 'character');
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    sound('click');
                    navigateToSection(id);
                  }}
                  className={`min-h-[38px] px-3 text-sm font-display font-bold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)]'
                      : 'border-transparent text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities: Calendar Quick Access + Install + Settings */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <PWAInstallButton compact />

            <button
              type="button"
              onClick={() => {
                sound('click');
                navigateToSection(activeSection === 'calendar' ? lastNavTab : 'calendar');
              }}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors ${
                activeSection === 'calendar'
                  ? 'text-[var(--rpg-accent-hi)]'
                  : 'text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
              }`}
              aria-label="Open calendar"
              title="Calendar"
            >
              <Calendar className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                sound('click');
                setSettingsOpen(true);
              }}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-gold)]"
              aria-label="Open settings"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Floating Notification & Toast Layer (Portaled to document.body, zero layout reflow) */}
      <NotificationOverlay
        toasts={xpToast ? [xpToast] : []}
        achievement={achievementBanner}
        creatureDiscovery={creatureDiscoveryBanner}
        onDismissToast={() => setXpToast(null)}
        onDismissAchievement={() => setAchievementBanner(null)}
        onDismissCreatureDiscovery={() => setCreatureDiscoveryBanner(null)}
      />

      {/* Main Content with Horizontal Swipe Navigation */}
      <main
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onClickCapture={handleMainClickCapture}
        className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] md:pb-10"
      >
        <div
          ref={swipeContainerRef}
          key={activeSection}
          className={
            slideDir === 'right'
              ? 'animate-slide-right'
              : slideDir === 'left'
              ? 'animate-slide-left'
              : undefined
          }
        >
        {activeSection === 'home' && (
          <HomeView
            profile={profile}
            missions={missions}
            habits={habits}
            habitLogs={habitLogs}
            goals={goals}
            activityLogs={activityLogs}
            recentlyDefeatedIds={recentlyDefeatedIds}
            weeklyBoss={currentBoss}
            weeklyBossState={weeklyBossState}
            weeklyCompletionsCount={weeklyCompletionsCount}
            onClaimWeeklyBossReward={() => void handleClaimWeeklyBossReward()}
            onOpenVictoryCard={() => {
              setCardModalType('victory');
              setCardModalOpen(true);
            }}
            onOpenNewMission={() => {
              setEditingMission(null);
              setDefaultMissionCategory('daily');
              setMissionModalOpen(true);
            }}
            onOpenNewHabit={() => {
              setEditingHabit(null);
              setHabitModalOpen(true);
            }}
            onToggleMission={(id) => void handleToggleMission(id)}
            onUndoMission={(id) => void handleUndoMission(id)}
            onToggleHabitToday={(id) => void handleToggleHabitToday(id)}
            onNavigate={(sec) => {
              sound('click');
              navigateToSection(sec);
            }}
          />
        )}

        {activeSection === 'quests' && (
          <MissionsView
            missions={missions}
            goals={goals}
            recentlyDefeatedIds={recentlyDefeatedIds}
            codexCount={codexEntries.length}
            onOpenCodex={() => {
              sound('click');
              navigateToSection('codex');
            }}
            onNewMission={(cat) => {
              setEditingMission(null);
              setDefaultMissionCategory(cat || 'daily');
              setMissionModalOpen(true);
            }}
            onEditMission={(m) => {
              setEditingMission(m);
              setMissionModalOpen(true);
            }}
            onDeleteMission={(id) => void handleDeleteMission(id)}
            onAbandonMission={(id) => void handleAbandonMission(id)}
            onRequeueDailyMission={(m) => void handleRequeueDailyMission(m)}
            onToggleMission={(id) => void handleToggleMission(id)}
            onUndoMission={(id) => void handleUndoMission(id)}
            onTogglePriority={(id) => void handleTogglePriority(id)}
            onToggleSubMission={(mid, sid) => void handleToggleSubMission(mid, sid)}
          />
        )}

        {activeSection === 'codex' && (
          <CodexView
            entries={codexEntries}
            activeQuestsCount={missions.filter((m) => m.status === 'active').length}
            onSelectQuests={() => {
              sound('click');
              navigateToSection('quests');
            }}
            onSaveEntry={handleSaveCodexEntry}
            onDeleteEntry={handleDeleteCodexEntry}
            onNotify={(message) =>
              setXpToast({ id: `codex_info_${Date.now()}`, type: 'info', message })
            }
          />
        )}

        {activeSection === 'habits' && (
          <HabitsView
            habits={habits}
            habitLogs={habitLogs}
            recentlyDefeatedIds={recentlyDefeatedIds}
            onNewHabit={() => {
              setEditingHabit(null);
              setHabitModalOpen(true);
            }}
            onEditHabit={(h) => {
              setEditingHabit(h);
              setHabitModalOpen(true);
            }}
            onDeleteHabit={(id) => void handleDeleteHabit(id)}
            onToggleHabitToday={(id) => void handleToggleHabitToday(id)}
          />
        )}

        {activeSection === 'goals' && (
          <GoalsView
            goals={goals}
            missions={missions}
            recentlyDefeatedIds={recentlyDefeatedIds}
            onNewGoal={() => {
              setEditingGoal(null);
              setGoalModalOpen(true);
            }}
            onEditGoal={(g) => {
              setEditingGoal(g);
              setGoalModalOpen(true);
            }}
            onDeleteGoal={(id) => void handleDeleteGoal(id)}
            onUpdateGoalProgress={(id, pct) => void handleUpdateGoalProgress(id, pct)}
            onCompleteGoal={(id) => void handleCompleteGoal(id)}
          />
        )}

        {activeSection === 'character' && (
          <CharacterView
            profile={profile}
            activityLogs={activityLogs}
            bestiaryDiscoveredCount={bestiaryStats.discoveredCount}
            bestiaryTotalDefeats={bestiaryStats.totalDefeats}
            onUpdateName={(name) => void handleUpdateName(name)}
            onUpdateCharacter={(g, a) => void handleUpdateCharacter(g, a)}
            onSelectTitle={(t) => void handleSelectTitle(t)}
            onOpenStats={() => {
              sound('click');
              navigateToSection('stats');
            }}
            onOpenBestiary={() => {
              sound('click');
              navigateToSection('bestiary');
            }}
            onOpenCard={() => {
              setCardModalType('character');
              setCardModalOpen(true);
            }}
          />
        )}

        {activeSection === 'bestiary' && (
          <BestiaryView
            profile={profile}
            missions={missions}
            habits={habits}
            habitLogs={habitLogs}
            goals={goals}
            activityLogs={activityLogs}
            onBack={() => {
              sound('click');
              navigateToSection('character');
            }}
          />
        )}

        {activeSection === 'stats' && (
          <StatsView
            profile={profile}
            habits={habits}
            habitLogs={habitLogs}
            goals={goals}
            activityLogs={activityLogs}
            onBack={() => {
              sound('click');
              navigateToSection('character');
            }}
          />
        )}

        {activeSection === 'calendar' && (
          <CalendarView
            missions={missions}
            habits={habits}
            habitLogs={habitLogs}
            goals={goals}
            activityLogs={activityLogs}
            onBack={() => {
              sound('click');
              navigateToSection(lastNavTab);
            }}
          />
        )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (56px + bottom safe area, solid flat surface) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--rpg-surface)] border-t-2 border-[var(--rpg-ink)] pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active =
              activeSection === id ||
              (activeSection === 'codex' && id === 'quests') ||
              ((activeSection === 'stats' || activeSection === 'bestiary') &&
                id === 'character');
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  sound('click');
                  navigateToSection(id);
                }}
                className={`relative min-h-[48px] px-1 flex flex-col items-center justify-center gap-1 transition-colors border-t-2 ${
                  active
                    ? 'text-[var(--rpg-accent-hi)] bg-[var(--rpg-panel)] border-[var(--rpg-accent)]'
                    : 'text-[var(--rpg-muted)] border-transparent active:bg-[var(--rpg-panel-inner)]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="font-pixel text-[9.5px] leading-none tracking-tight">
                  {label}
                </span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-2 w-1.5 h-1.5 bg-[var(--rpg-accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineBanner />

      {/* Modals */}
      <MissionModal
        isOpen={missionModalOpen}
        editingMission={editingMission}
        defaultCategory={defaultMissionCategory}
        goals={goals}
        suggestEnabled={profile.settings.suggestAttributes}
        onClose={() => {
          setMissionModalOpen(false);
          setEditingMission(null);
        }}
        onSave={(data) => void handleSaveMission(data)}
      />

      <HabitModal
        isOpen={habitModalOpen}
        editingHabit={editingHabit}
        suggestEnabled={profile.settings.suggestAttributes}
        onClose={() => {
          setHabitModalOpen(false);
          setEditingHabit(null);
        }}
        onSave={(data) => void handleSaveHabit(data)}
      />

      <GoalModal
        isOpen={goalModalOpen}
        editingGoal={editingGoal}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSave={(data) => void handleSaveGoal(data)}
      />

      <SettingsView
        isOpen={settingsOpen}
        settings={profile.settings}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={(patch) => void handleUpdateSettings(patch)}
        onExportJson={handleExportJson}
        onConfirmImportPayload={handleConfirmImportPayload}
        onResetSection={handleResetSection}
        onResetAll={handleResetAll}
      />

      <LevelUpModal
        newLevel={levelUpTarget}
        archetype={profile.archetype}
        gender={profile.gender}
        onClose={() => setLevelUpTarget(null)}
      />

      <CardGeneratorModal
        isOpen={cardModalOpen}
        onClose={() => setCardModalOpen(false)}
        profile={profile}
        cardType={cardModalType}
        victoryData={{
          bossName: currentBoss.name,
          challengeTitle: currentBoss.title,
          xpReward: currentBoss.rewardXp,
        }}
      />

      <CharacterMigrationModal
        isOpen={profile.onboarded && Boolean(profile.needsCharacterSelection)}
        profile={profile}
        onConfirm={(g, a) => void handleUpdateCharacter(g, a)}
      />
    </div>
  );
}
