import {
  ActivityLog,
  CharacterProfile,
  Goal,
  Habit,
  HabitLog,
  Mission,
} from '../types/rpg';

export type BestiaryTier = 1 | 2 | 3 | 4 | 5;

export interface BestiaryTierMeta {
  tier: BestiaryTier;
  roman: string;
  name: string;
  xpLabel: string;
  color: string;
  description: string;
}

export interface BestiaryCreature {
  id: string;
  name: string;
  tier: BestiaryTier;
  tierName: string;
  xpLabel: string;
  image: string;
  lore: string;
}

export const BESTIARY_TIERS: BestiaryTierMeta[] = [
  {
    tier: 1,
    roman: 'I',
    name: 'Lesser Creatures',
    xpLabel: '10–15 XP',
    color: '#34d399',
    description: 'Restless scavengers and minor pests lurking at the edges of routine.',
  },
  {
    tier: 2,
    roman: 'II',
    name: 'Feral Creatures',
    xpLabel: '25–50 XP',
    color: '#60a5fa',
    description: 'Cunning predators and cursed husks that test daily resolve.',
  },
  {
    tier: 3,
    roman: 'III',
    name: 'Elite Enemies',
    xpLabel: '100 XP',
    color: '#a78bfa',
    description: 'Armoured champions and ancient guardians demanding real focus.',
  },
  {
    tier: 4,
    roman: 'IV',
    name: 'Greater Abominations',
    xpLabel: '250 XP',
    color: '#d4a64a',
    description: 'Monstrous warlords and dark sorcerers of formidable will.',
  },
  {
    tier: 5,
    roman: 'V',
    name: 'Legendary Horrors',
    xpLabel: '500 XP',
    color: '#e05252',
    description: 'Mythic cataclysms overcome only through sustained mastery.',
  },
];

export const BESTIARY_TIER_MAP: Record<BestiaryTier, BestiaryTierMeta> = {
  1: BESTIARY_TIERS[0],
  2: BESTIARY_TIERS[1],
  3: BESTIARY_TIERS[2],
  4: BESTIARY_TIERS[3],
  5: BESTIARY_TIERS[4],
};

/**
 * Official 30-creature Bestiary registry.
 * Strictly ordered by Tier (I–V) and 3x2 sheet reading order
 * (top-left, top-middle, top-right, bottom-left, bottom-middle, bottom-right).
 */
export const BESTIARY_CREATURES: BestiaryCreature[] = [
  // TIER I — LESSER CREATURES (10–15 XP)
  {
    id: 'goblin',
    name: 'Goblin',
    tier: 1,
    tierName: 'Lesser Creatures',
    xpLabel: '10–15 XP',
    image: '/creatures/tier-1/goblin.png',
    lore: 'A spiteful burrow-raider that thrives on small distractions and cluttered workbenches.',
  },
  {
    id: 'skeleton',
    name: 'Skeleton',
    tier: 1,
    tierName: 'Lesser Creatures',
    xpLabel: '10–15 XP',
    image: '/creatures/tier-1/skeleton.png',
    lore: 'Rattling bones bound by stubborn habit, guarding forgotten tasks from yesterday.',
  },
  {
    id: 'giant-spider',
    name: 'Giant Spider',
    tier: 1,
    tierName: 'Lesser Creatures',
    xpLabel: '10–15 XP',
    image: '/creatures/tier-1/giant-spider.png',
    lore: 'Spins tangled webs of delay across unstarted errands until swept clean.',
  },
  {
    id: 'imp',
    name: 'Imp',
    tier: 1,
    tierName: 'Lesser Creatures',
    xpLabel: '10–15 XP',
    image: '/creatures/tier-1/imp.png',
    lore: 'A cackling cinder-fiend that whispers excuses right before a routine begins.',
  },
  {
    id: 'zombie',
    name: 'Zombie',
    tier: 1,
    tierName: 'Lesser Creatures',
    xpLabel: '10–15 XP',
    image: '/creatures/tier-1/zombie.png',
    lore: 'A sluggish remnant of neglected chores, wandering mindlessly until laid to rest.',
  },
  {
    id: 'dire-bat',
    name: 'Dire Bat',
    tier: 1,
    tierName: 'Lesser Creatures',
    xpLabel: '10–15 XP',
    image: '/creatures/tier-1/dire-bat.png',
    lore: 'Swoops from shadowed rafters whenever evening focus begins to fray.',
  },

  // TIER II — FERAL CREATURES (25–50 XP)
  {
    id: 'werewolf',
    name: 'Werewolf',
    tier: 2,
    tierName: 'Feral Creatures',
    xpLabel: '25–50 XP',
    image: '/creatures/tier-2/werewolf.png',
    lore: 'A relentless night-stalker whose fury yields only to steady, disciplined effort.',
  },
  {
    id: 'vampire',
    name: 'Vampire',
    tier: 2,
    tierName: 'Feral Creatures',
    xpLabel: '25–50 XP',
    image: '/creatures/tier-2/vampire.png',
    lore: 'An aristocratic shadow-drinker that feeds on wasted hours and broken momentum.',
  },
  {
    id: 'troll',
    name: 'Troll',
    tier: 2,
    tierName: 'Feral Creatures',
    xpLabel: '25–50 XP',
    image: '/creatures/tier-2/troll.png',
    lore: 'Thick-hided and stubborn, mending its wounds whenever a task is left half-finished.',
  },
  {
    id: 'ghoul',
    name: 'Ghoul',
    tier: 2,
    tierName: 'Feral Creatures',
    xpLabel: '25–50 XP',
    image: '/creatures/tier-2/ghoul.png',
    lore: 'A gaunt scavenger drawn to abandoned plans and stalled streaks.',
  },
  {
    id: 'gargoyle',
    name: 'Gargoyle',
    tier: 2,
    tierName: 'Feral Creatures',
    xpLabel: '25–50 XP',
    image: '/creatures/tier-2/gargoyle.png',
    lore: 'Carved from weathered granite, guarding steep obstacles with unyielding stillness.',
  },
  {
    id: 'mummy',
    name: 'Mummy',
    tier: 2,
    tierName: 'Feral Creatures',
    xpLabel: '25–50 XP',
    image: '/creatures/tier-2/mummy.png',
    lore: 'Wrapped in dust and old oaths, rising from tombs of long-postponed work.',
  },

  // TIER III — ELITE ENEMIES (100 XP)
  {
    id: 'minotaur',
    name: 'Minotaur',
    tier: 3,
    tierName: 'Elite Enemies',
    xpLabel: '100 XP',
    image: '/creatures/tier-3/minotaur.png',
    lore: 'A towering labyrinth-warden whose iron axe cleaves through hesitant plans.',
  },
  {
    id: 'cyclops',
    name: 'Cyclops',
    tier: 3,
    tierName: 'Elite Enemies',
    xpLabel: '100 XP',
    image: '/creatures/tier-3/cyclops.png',
    lore: 'One-eyed giant of the forge-hills, wielding brute endurance against grand ambitions.',
  },
  {
    id: 'banshee',
    name: 'Banshee',
    tier: 3,
    tierName: 'Elite Enemies',
    xpLabel: '100 XP',
    image: '/creatures/tier-3/banshee.png',
    lore: 'A spectral wailer whose chorus of doubt tests even seasoned adventurers.',
  },
  {
    id: 'death-knight',
    name: 'Death Knight',
    tier: 3,
    tierName: 'Elite Enemies',
    xpLabel: '100 XP',
    image: '/creatures/tier-3/death-knight.png',
    lore: 'A fallen paladin clad in frost-forged plate, yielding only to true mastery.',
  },
  {
    id: 'golem',
    name: 'Golem',
    tier: 3,
    tierName: 'Elite Enemies',
    xpLabel: '100 XP',
    image: '/creatures/tier-3/golem.png',
    lore: 'An arcane colossus of living stone and rune-core, built to outlast impatience.',
  },
  {
    id: 'harpy',
    name: 'Harpy',
    tier: 3,
    tierName: 'Elite Enemies',
    xpLabel: '100 XP',
    image: '/creatures/tier-3/harpy.png',
    lore: 'Swift-winged storm-raider that strikes from high cliffs when focus wavers.',
  },

  // TIER IV — GREATER ABOMINATIONS (250 XP)
  {
    id: 'hydra',
    name: 'Hydra',
    tier: 4,
    tierName: 'Greater Abominations',
    xpLabel: '250 XP',
    image: '/creatures/tier-4/hydra.png',
    lore: 'A multi-headed swamp horror; every neglected branch grows two new complications.',
  },
  {
    id: 'ogre',
    name: 'Ogre',
    tier: 4,
    tierName: 'Greater Abominations',
    xpLabel: '250 XP',
    image: '/creatures/tier-4/ogre.png',
    lore: 'An armoured war-brute carrying trophies of long campaigns across brutal terrain.',
  },
  {
    id: 'lich',
    name: 'Lich',
    tier: 4,
    tierName: 'Greater Abominations',
    xpLabel: '250 XP',
    image: '/creatures/tier-4/lich.png',
    lore: 'An undying archmage who bends arcane discipline to safeguard ancient vaults.',
  },
  {
    id: 'demon',
    name: 'Demon',
    tier: 4,
    tierName: 'Greater Abominations',
    xpLabel: '250 XP',
    image: '/creatures/tier-4/demon.png',
    lore: 'A horned infernal sovereign forged in ember and wrath, broken only by grit.',
  },
  {
    id: 'scorpion-king',
    name: 'Scorpion King',
    tier: 4,
    tierName: 'Greater Abominations',
    xpLabel: '250 XP',
    image: '/creatures/tier-4/scorpion-king.png',
    lore: 'An obsidian-shelled desert monarch whose venomous sting punishes complacency.',
  },
  {
    id: 'headless-horseman',
    name: 'Headless Horseman',
    tier: 4,
    tierName: 'Greater Abominations',
    xpLabel: '250 XP',
    image: '/creatures/tier-4/headless-horseman.png',
    lore: 'A spectral rider in blue flame, hunting down unfinished vows at midnight.',
  },

  // TIER V — LEGENDARY HORRORS (500 XP)
  {
    id: 'ancient-dragon',
    name: 'Ancient Dragon',
    tier: 5,
    tierName: 'Legendary Horrors',
    xpLabel: '500 XP',
    image: '/creatures/tier-5/ancient-dragon.png',
    lore: 'Sovereign of cinders and iron scales, slumbering atop life-defining ambitions.',
  },
  {
    id: 'kraken',
    name: 'Kraken',
    tier: 5,
    tierName: 'Legendary Horrors',
    xpLabel: '500 XP',
    image: '/creatures/tier-5/kraken.png',
    lore: 'A fathomless leviathan whose crushing coils drag drifting vessels beneath the tide.',
  },
  {
    id: 'cerberus',
    name: 'Cerberus',
    tier: 5,
    tierName: 'Legendary Horrors',
    xpLabel: '500 XP',
    image: '/creatures/tier-5/cerberus.png',
    lore: 'Three-headed hound of the ember gates, yielding passage only to the relentless.',
  },
  {
    id: 'the-reaper',
    name: 'The Reaper',
    tier: 5,
    tierName: 'Legendary Horrors',
    xpLabel: '500 XP',
    image: '/creatures/tier-5/the-reaper.png',
    lore: 'Cloaked in violet flame and silent finality, marking the end of an era.',
  },
  {
    id: 'fallen-seraph',
    name: 'Fallen Seraph',
    tier: 5,
    tierName: 'Legendary Horrors',
    xpLabel: '500 XP',
    image: '/creatures/tier-5/fallen-seraph.png',
    lore: 'A shadowed celestial warrior bearing a blazing blade and shattered halo.',
  },
  {
    id: 'titan',
    name: 'Titan',
    tier: 5,
    tierName: 'Legendary Horrors',
    xpLabel: '500 XP',
    image: '/creatures/tier-5/titan.png',
    lore: 'A primordial colossus of rune-carved stone and storm, older than the mountains.',
  },
];

export const CREATURE_BY_ID: Record<string, BestiaryCreature> = Object.fromEntries(
  BESTIARY_CREATURES.map((c) => [c.id, c])
);

export const CREATURES_BY_TIER: Record<BestiaryTier, BestiaryCreature[]> = {
  1: BESTIARY_CREATURES.filter((c) => c.tier === 1),
  2: BESTIARY_CREATURES.filter((c) => c.tier === 2),
  3: BESTIARY_CREATURES.filter((c) => c.tier === 3),
  4: BESTIARY_CREATURES.filter((c) => c.tier === 4),
  5: BESTIARY_CREATURES.filter((c) => c.tier === 5),
};

export function getCreatureById(creatureId?: string): BestiaryCreature | undefined {
  if (!creatureId) return undefined;
  return CREATURE_BY_ID[creatureId];
}

/**
 * Exact XP-to-Tier mapping:
 *  10–15 XP  -> Tier I
 *  25–50 XP  -> Tier II
 *  100 XP    -> Tier III
 *  250 XP    -> Tier IV
 *  500 XP    -> Tier V
 */
export function getTierForXp(xpReward: number): BestiaryTier {
  if (xpReward >= 375) return 5;
  if (xpReward >= 175) return 4;
  if (xpReward >= 75) return 3;
  if (xpReward >= 20) return 2;
  return 1;
}

/**
 * Picks a random creature from the target tier (used when creating a new activity).
 */
export function pickRandomCreatureForXp(xpReward: number): BestiaryCreature {
  const tier = getTierForXp(xpReward);
  const pool = CREATURES_BY_TIER[tier];
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}

/**
 * Deterministic selection used for safe migration of existing records without creatureId.
 */
export function pickDeterministicCreatureForXp(xpReward: number, seed: string): BestiaryCreature {
  const tier = getTierForXp(xpReward);
  const pool = CREATURES_BY_TIER[tier];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = (hash >>> 0) % pool.length;
  return pool[idx];
}

/**
 * Resolves a creature assignment when editing an activity:
 * - Preserves existing creature if it still belongs to the target tier.
 * - Reassigns only when no valid creature is assigned or the XP tier changed.
 */
export function resolveCreatureForEdit(
  currentCreatureId: string | undefined,
  newXpReward: number,
  alreadyCompleted: boolean
): string {
  const existing = getCreatureById(currentCreatureId);
  if (alreadyCompleted && existing) {
    return existing.id;
  }
  const targetTier = getTierForXp(newXpReward);
  if (existing && existing.tier === targetTier) {
    return existing.id;
  }
  return pickRandomCreatureForXp(newXpReward).id;
}

export interface CreatureBestiaryStats {
  creatureId: string;
  discovered: boolean;
  defeats: number;
  firstDiscoveredAt?: string;
}

/**
 * Derives Bestiary discovery & defeat counts directly from existing activity records
 * and completion history, combined with persisted discovery timestamps on profile.
 */
export function computeBestiaryStats(params: {
  profile: CharacterProfile;
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  activityLogs?: ActivityLog[];
}): {
  byCreature: Record<string, CreatureBestiaryStats>;
  discoveredCount: number;
  totalDefeats: number;
} {
  const { profile, missions, habits, habitLogs, goals } = params;
  const persisted = profile.bestiaryDiscovered || {};

  const defeatsMap: Record<string, number> = {};
  const earliestDateMap: Record<string, string> = {};

  const recordHit = (creatureId: string | undefined, timestamp?: string) => {
    if (!creatureId || !CREATURE_BY_ID[creatureId]) return;
    defeatsMap[creatureId] = (defeatsMap[creatureId] || 0) + 1;
    if (timestamp) {
      const prev = earliestDateMap[creatureId];
      if (!prev || timestamp < prev) {
        earliestDateMap[creatureId] = timestamp;
      }
    }
  };

  for (const m of missions) {
    if (m.status === 'completed') {
      recordHit(m.creatureId, m.completedAt || m.closedDate || m.createdAt);
    }
  }

  const habitMap = new Map(habits.map((h) => [h.id, h]));
  for (const log of habitLogs) {
    const habit = habitMap.get(log.habitId);
    if (habit) {
      recordHit(habit.creatureId, log.completedAt || log.date);
    }
  }

  for (const g of goals) {
    if (g.status === 'completed') {
      recordHit(g.creatureId, g.completedAt || g.createdAt);
    }
  }

  const byCreature: Record<string, CreatureBestiaryStats> = {};
  let discoveredCount = 0;
  let totalDefeats = 0;

  for (const creature of BESTIARY_CREATURES) {
    const defeats = defeatsMap[creature.id] || 0;
    const firstDate = persisted[creature.id] || earliestDateMap[creature.id];
    const discovered = defeats > 0 || Boolean(persisted[creature.id]);
    if (discovered) discoveredCount += 1;
    totalDefeats += defeats;
    byCreature[creature.id] = {
      creatureId: creature.id,
      discovered,
      defeats,
      firstDiscoveredAt: discovered ? firstDate : undefined,
    };
  }

  return {
    byCreature,
    discoveredCount,
    totalDefeats,
  };
}

export const CURRENT_BESTIARY_MIGRATION_VERSION = 1;

/**
 * Checks whether a creature currently has at least one completed mission, habit log, or goal.
 * Used when undoing a same-day completion so accidental taps clean up cleanly.
 */
export function hasAnyLiveDefeat(params: {
  creatureId: string;
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
}): boolean {
  const { creatureId, missions, habits, habitLogs, goals } = params;
  if (missions.some((m) => m.status === 'completed' && m.creatureId === creatureId)) {
    return true;
  }
  const matchingHabitIds = new Set(
    habits.filter((h) => h.creatureId === creatureId).map((h) => h.id)
  );
  if (matchingHabitIds.size > 0 && habitLogs.some((l) => matchingHabitIds.has(l.habitId))) {
    return true;
  }
  if (goals.some((g) => g.status === 'completed' && g.creatureId === creatureId)) {
    return true;
  }
  return false;
}

/**
 * Safe, idempotent migration assigning deterministic creatureIds to any legacy
 * missions, habits, or goals missing a valid creatureId, and backfilling
 * bestiaryDiscovered from pre-existing completed activities.
 */
export function migrateBestiaryRecords(data: {
  profile: CharacterProfile;
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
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
  const changedMissions: Mission[] = [];
  const missions = data.missions.map((m) => {
    if (m.creatureId && CREATURE_BY_ID[m.creatureId]) return m;
    const assigned = pickDeterministicCreatureForXp(m.xpReward, m.id).id;
    const next: Mission = { ...m, creatureId: assigned };
    changedMissions.push(next);
    return next;
  });

  const changedHabits: Habit[] = [];
  const habits = data.habits.map((h) => {
    if (h.creatureId && CREATURE_BY_ID[h.creatureId]) return h;
    const assigned = pickDeterministicCreatureForXp(h.xpReward, h.id).id;
    const next: Habit = { ...h, creatureId: assigned };
    changedHabits.push(next);
    return next;
  });

  const changedGoals: Goal[] = [];
  const goals = data.goals.map((g) => {
    if (g.creatureId && CREATURE_BY_ID[g.creatureId]) return g;
    const assigned = pickDeterministicCreatureForXp(g.xpReward, g.id).id;
    const next: Goal = { ...g, creatureId: assigned };
    changedGoals.push(next);
    return next;
  });

  const nextDiscovered: Record<string, string> = { ...(data.profile.bestiaryDiscovered || {}) };
  let discoveredChanged = false;

  const ensureDiscovered = (creatureId: string | undefined, timestamp: string) => {
    if (!creatureId || !CREATURE_BY_ID[creatureId]) return;
    if (!nextDiscovered[creatureId]) {
      nextDiscovered[creatureId] = timestamp;
      discoveredChanged = true;
    }
  };

  for (const m of missions) {
    if (m.status === 'completed') {
      ensureDiscovered(m.creatureId, m.completedAt || m.closedDate || m.createdAt);
    }
  }

  const habitMap = new Map(habits.map((h) => [h.id, h]));
  for (const log of data.habitLogs) {
    const habit = habitMap.get(log.habitId);
    if (habit) {
      ensureDiscovered(habit.creatureId, log.completedAt || log.date);
    }
  }

  for (const g of goals) {
    if (g.status === 'completed') {
      ensureDiscovered(g.creatureId, g.completedAt || g.createdAt);
    }
  }

  const needsVersionBump =
    (data.profile.bestiaryMigrationVersion ?? 0) < CURRENT_BESTIARY_MIGRATION_VERSION;

  const migrated =
    needsVersionBump ||
    changedMissions.length > 0 ||
    changedHabits.length > 0 ||
    changedGoals.length > 0 ||
    discoveredChanged;

  if (!migrated) {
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

  const profile: CharacterProfile = {
    ...data.profile,
    bestiaryDiscovered: nextDiscovered,
    bestiaryMigrationVersion: CURRENT_BESTIARY_MIGRATION_VERSION,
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

