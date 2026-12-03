import {
  ActivityLog,
  AppBackupPayload,
  CharacterProfile,
  CodexBlock,
  CodexBlockKind,
  CodexEntry,
  Goal,
  Habit,
  HabitLog,
  Mission,
} from '../types/rpg';
import { getTodayKey } from '../utils/date';
import { resolveMigratedIdentity } from '../utils/characters';
import {
  CURRENT_XP_MIGRATION_VERSION,
  migrateCustomXpRecords,
} from '../utils/progression';
import {
  CURRENT_BESTIARY_MIGRATION_VERSION,
  migrateBestiaryRecords,
} from '../utils/bestiaryData';

const DB_NAME = 'nxtlvl_rpg_db';
const DB_VERSION = 2;

const STORES = {
  PROFILE: 'profile',
  MISSIONS: 'missions',
  HABITS: 'habits',
  HABIT_LOGS: 'habitLogs',
  GOALS: 'goals',
  ACTIVITY_LOGS: 'activityLogs',
  CODEX_ENTRIES: 'codexEntries',
} as const;

export function createDefaultProfile(): CharacterProfile {
  return {
    id: 'hero',
    onboarded: false,
    name: 'Adventurer',
    gender: 'male',
    archetype: 'warrior',
    activeTitle: 'The Novice',
    unlockedTitles: ['The Novice'],
    totalXp: 0,
    attributes: {
      mind: 0,
      body: 0,
      soul: 0,
      heart: 0,
      character: 0,
      social: 0,
    },
    unlockedMilestones: [],
    unlockedAchievements: {},
    totalMissionsCompleted: 0,
    totalHabitsCompleted: 0,
    totalGoalsCompleted: 0,
    mainQuestsWithSubsCompleted: 0,
    lastProcessedDate: getTodayKey(),
    xpMigrationVersion: CURRENT_XP_MIGRATION_VERSION,
    bestiaryDiscovered: {},
    bestiaryMigrationVersion: CURRENT_BESTIARY_MIGRATION_VERSION,
    archivedCreatureDefeats: {},
    settings: {
      theme: 'charcoal-emerald',
      soundEnabled: true,
      soundVolume: 70,
      dailyXpTarget: 100,
      suggestAttributes: true,
      confirmDestructive: true,
    },
    createdAt: new Date().toISOString(),
  };
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.PROFILE)) {
        db.createObjectStore(STORES.PROFILE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.MISSIONS)) {
        db.createObjectStore(STORES.MISSIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.HABITS)) {
        db.createObjectStore(STORES.HABITS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.HABIT_LOGS)) {
        db.createObjectStore(STORES.HABIT_LOGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.GOALS)) {
        db.createObjectStore(STORES.GOALS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ACTIVITY_LOGS)) {
        db.createObjectStore(STORES.ACTIVITY_LOGS, { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains(STORES.CODEX_ENTRIES)) {
        db.createObjectStore(STORES.CODEX_ENTRIES, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

const pendingWritePromises = new Set<Promise<void>>();

function trackWrite(promise: Promise<void>): Promise<void> {
  const tracked = promise.catch(() => undefined).finally(() => {
    pendingWritePromises.delete(tracked);
  });
  pendingWritePromises.add(tracked);
  return promise;
}

function writeTxDone(tx: IDBTransaction): Promise<void> {
  return trackWrite(txDone(tx));
}

export async function waitForPendingDbWrites(timeoutMs = 5000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (pendingWritePromises.size > 0) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    await Promise.race([
      Promise.allSettled(Array.from(pendingWritePromises)),
      new Promise<void>((resolve) => setTimeout(resolve, remaining)),
    ]);
    await Promise.resolve();
  }
}

export interface LoadedRpgState {
  profile: CharacterProfile;
  missions: Mission[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  activityLogs: ActivityLog[];
  codexEntries: CodexEntry[];
}

function normalizeProfile(raw: CharacterProfile): CharacterProfile {
  const def = createDefaultProfile();
  const migrated = resolveMigratedIdentity(raw);
  return {
    ...def,
    ...raw,
    xpMigrationVersion: raw.xpMigrationVersion,
    bestiaryDiscovered: { ...(raw.bestiaryDiscovered || {}) },
    bestiaryMigrationVersion: raw.bestiaryMigrationVersion,
    archivedCreatureDefeats: { ...(raw.archivedCreatureDefeats || {}) },
    gender: migrated.gender,
    archetype: migrated.archetype,
    needsCharacterSelection: migrated.needsCharacterSelection,
    attributes: { ...def.attributes, ...(raw.attributes || {}) },
    settings: { ...def.settings, ...(raw.settings || {}) },
    unlockedTitles:
      Array.isArray(raw.unlockedTitles) && raw.unlockedTitles.length > 0
        ? raw.unlockedTitles
        : ['The Novice'],
  };
}

const VALID_BLOCK_KINDS = new Set<CodexBlockKind>([
  'paragraph',
  'bullet',
  'number',
  'check',
]);

function makeFallbackBlockId(seed: string, idx: number): string {
  return `blk_${seed}_${idx}`;
}

function normalizeCodexEntry(raw: unknown): CodexEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id) return null;
  const now = new Date().toISOString();
  const createdAt = typeof obj.createdAt === 'string' ? obj.createdAt : now;
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : createdAt;
  const title = typeof obj.title === 'string' ? obj.title : '';

  if (Array.isArray(obj.blocks)) {
    const blocks: CodexBlock[] = obj.blocks
      .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
      .map((b, idx) => {
        const kind: CodexBlockKind =
          typeof b.kind === 'string' && VALID_BLOCK_KINDS.has(b.kind as CodexBlockKind)
            ? (b.kind as CodexBlockKind)
            : 'paragraph';
        return {
          id:
            typeof b.id === 'string' && b.id
              ? b.id
              : makeFallbackBlockId(obj.id as string, idx),
          kind,
          text: typeof b.text === 'string' ? b.text : '',
          ...(kind === 'check' ? { completed: Boolean(b.completed) } : {}),
        };
      });

    return {
      id: obj.id,
      title,
      blocks:
        blocks.length > 0
          ? blocks
          : [{ id: makeFallbackBlockId(obj.id, 0), kind: 'paragraph', text: '' }],
      createdAt,
      updatedAt,
    };
  }

  // Legacy separate note migration -> paragraph blocks
  if (obj.type === 'note' || typeof obj.content === 'string') {
    const content = typeof obj.content === 'string' ? obj.content : '';
    const lines = content.length > 0 ? content.split(/\r?\n/) : [''];
    const blocks: CodexBlock[] = lines.map((line, idx) => ({
      id: makeFallbackBlockId(obj.id as string, idx),
      kind: 'paragraph',
      text: line,
    }));
    return {
      id: obj.id,
      title,
      blocks,
      createdAt,
      updatedAt,
    };
  }

  // Legacy standalone list migration -> note containing checklist blocks
  if (obj.type === 'list' || Array.isArray(obj.items)) {
    const rawItems = Array.isArray(obj.items) ? obj.items : [];
    const blocks: CodexBlock[] = rawItems
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item, idx) => ({
        id:
          typeof item.id === 'string' && item.id
            ? item.id
            : makeFallbackBlockId(obj.id as string, idx),
        kind: 'check' as const,
        text: typeof item.text === 'string' ? item.text : '',
        completed: Boolean(item.completed),
      }));

    return {
      id: obj.id,
      title,
      blocks:
        blocks.length > 0
          ? blocks
          : [{ id: makeFallbackBlockId(obj.id, 0), kind: 'check', text: '', completed: false }],
      createdAt,
      updatedAt,
    };
  }

  return null;
}

export async function loadAllData(): Promise<LoadedRpgState> {
  const db = await openDatabase();
  const tx = db.transaction(
    [
      STORES.PROFILE,
      STORES.MISSIONS,
      STORES.HABITS,
      STORES.HABIT_LOGS,
      STORES.GOALS,
      STORES.ACTIVITY_LOGS,
      STORES.CODEX_ENTRIES,
    ],
    'readonly'
  );

  const [profiles, missions, habits, habitLogs, goals, activityLogs, rawCodex] =
    await Promise.all([
      reqToPromise<CharacterProfile[]>(tx.objectStore(STORES.PROFILE).getAll()),
      reqToPromise<Mission[]>(tx.objectStore(STORES.MISSIONS).getAll()),
      reqToPromise<Habit[]>(tx.objectStore(STORES.HABITS).getAll()),
      reqToPromise<HabitLog[]>(tx.objectStore(STORES.HABIT_LOGS).getAll()),
      reqToPromise<Goal[]>(tx.objectStore(STORES.GOALS).getAll()),
      reqToPromise<ActivityLog[]>(tx.objectStore(STORES.ACTIVITY_LOGS).getAll()),
      reqToPromise<unknown[]>(tx.objectStore(STORES.CODEX_ENTRIES).getAll()),
    ]);

  await txDone(tx);

  let profile = profiles.find((p) => p.id === 'hero');
  let finalMissions = missions;
  let finalHabits = habits;
  let finalGoals = goals;

  if (!profile) {
    profile = createDefaultProfile();
    await saveProfile(profile);
  } else {
    profile = normalizeProfile(profile);
    const xpMigration = migrateCustomXpRecords({
      profile,
      missions,
      habits,
      goals,
    });
    if (xpMigration.migrated) {
      profile = xpMigration.profile;
      finalMissions = xpMigration.missions;
      finalHabits = xpMigration.habits;
      finalGoals = xpMigration.goals;
    }

    const bestiaryMigration = migrateBestiaryRecords({
      profile,
      missions: finalMissions,
      habits: finalHabits,
      habitLogs,
      goals: finalGoals,
    });
    if (bestiaryMigration.migrated) {
      profile = bestiaryMigration.profile;
      finalMissions = bestiaryMigration.missions;
      finalHabits = bestiaryMigration.habits;
      finalGoals = bestiaryMigration.goals;
    }

    if (xpMigration.migrated || bestiaryMigration.migrated) {
      const changedMissionsMap = new Map<string, Mission>();
      for (const m of xpMigration.changedMissions) changedMissionsMap.set(m.id, m);
      for (const m of bestiaryMigration.changedMissions) changedMissionsMap.set(m.id, m);

      const changedHabitsMap = new Map<string, Habit>();
      for (const h of xpMigration.changedHabits) changedHabitsMap.set(h.id, h);
      for (const h of bestiaryMigration.changedHabits) changedHabitsMap.set(h.id, h);

      const changedGoalsMap = new Map<string, Goal>();
      for (const g of xpMigration.changedGoals) changedGoalsMap.set(g.id, g);
      for (const g of bestiaryMigration.changedGoals) changedGoalsMap.set(g.id, g);

      const writeTx = db.transaction(
        [STORES.PROFILE, STORES.MISSIONS, STORES.HABITS, STORES.GOALS],
        'readwrite'
      );
      writeTx.objectStore(STORES.PROFILE).put(profile);
      const misStore = writeTx.objectStore(STORES.MISSIONS);
      for (const m of changedMissionsMap.values()) misStore.put(m);
      const habStore = writeTx.objectStore(STORES.HABITS);
      for (const h of changedHabitsMap.values()) habStore.put(h);
      const golStore = writeTx.objectStore(STORES.GOALS);
      for (const g of changedGoalsMap.values()) golStore.put(g);
      await writeTxDone(writeTx);
    }
  }

  const migratedCodexToWrite: CodexEntry[] = [];
  const codexEntries = (rawCodex || [])
    .map((raw) => {
      const normalized = normalizeCodexEntry(raw);
      if (
        normalized &&
        raw &&
        typeof raw === 'object' &&
        (!Array.isArray((raw as Record<string, unknown>).blocks) ||
          'type' in (raw as Record<string, unknown>))
      ) {
        migratedCodexToWrite.push(normalized);
      }
      return normalized;
    })
    .filter((entry): entry is CodexEntry => entry !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  if (migratedCodexToWrite.length > 0) {
    const codexTx = db.transaction(STORES.CODEX_ENTRIES, 'readwrite');
    const codexStore = codexTx.objectStore(STORES.CODEX_ENTRIES);
    for (const entry of migratedCodexToWrite) {
      codexStore.put(entry);
    }
    await writeTxDone(codexTx);
  }

  return {
    profile,
    missions: finalMissions.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    habits: finalHabits.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    habitLogs,
    goals: finalGoals.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    activityLogs,
    codexEntries,
  };
}

export async function saveProfile(profile: CharacterProfile): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.PROFILE, 'readwrite');
  tx.objectStore(STORES.PROFILE).put(profile);
  await writeTxDone(tx);
}

export async function upsertMission(mission: Mission): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.MISSIONS, 'readwrite');
  tx.objectStore(STORES.MISSIONS).put(mission);
  await writeTxDone(tx);
}

export async function upsertMissionsBatch(missions: Mission[]): Promise<void> {
  if (missions.length === 0) return;
  const db = await openDatabase();
  const tx = db.transaction(STORES.MISSIONS, 'readwrite');
  const store = tx.objectStore(STORES.MISSIONS);
  for (const m of missions) store.put(m);
  await writeTxDone(tx);
}

export async function deleteMissionRecord(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.MISSIONS, 'readwrite');
  tx.objectStore(STORES.MISSIONS).delete(id);
  await writeTxDone(tx);
}

export async function upsertHabit(habit: Habit): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.HABITS, 'readwrite');
  tx.objectStore(STORES.HABITS).put(habit);
  await writeTxDone(tx);
}

export async function deleteHabitAndLogs(habitId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.HABITS, STORES.HABIT_LOGS], 'readwrite');
  tx.objectStore(STORES.HABITS).delete(habitId);
  const logsStore = tx.objectStore(STORES.HABIT_LOGS);
  const allLogs = await reqToPromise<HabitLog[]>(logsStore.getAll());
  for (const log of allLogs) {
    if (log.habitId === habitId) {
      logsStore.delete(log.id);
    }
  }
  await writeTxDone(tx);
}

export async function putHabitLog(log: HabitLog): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.HABIT_LOGS, 'readwrite');
  tx.objectStore(STORES.HABIT_LOGS).put(log);
  await writeTxDone(tx);
}

export async function deleteHabitLogRecord(logId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.HABIT_LOGS, 'readwrite');
  tx.objectStore(STORES.HABIT_LOGS).delete(logId);
  await writeTxDone(tx);
}

export async function upsertGoal(goal: Goal): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.GOALS, 'readwrite');
  tx.objectStore(STORES.GOALS).put(goal);
  await writeTxDone(tx);
}

export async function deleteGoalRecord(goalId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.GOALS, 'readwrite');
  tx.objectStore(STORES.GOALS).delete(goalId);
  await writeTxDone(tx);
}

export async function upsertActivityLog(log: ActivityLog): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.ACTIVITY_LOGS, 'readwrite');
  tx.objectStore(STORES.ACTIVITY_LOGS).put(log);
  await writeTxDone(tx);
}

export async function upsertCodexEntry(entry: CodexEntry): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.CODEX_ENTRIES, 'readwrite');
  tx.objectStore(STORES.CODEX_ENTRIES).put(entry);
  await writeTxDone(tx);
}

export async function deleteCodexEntryRecord(entryId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.CODEX_ENTRIES, 'readwrite');
  tx.objectStore(STORES.CODEX_ENTRIES).delete(entryId);
  await writeTxDone(tx);
}

export async function exportBackupPayload(): Promise<AppBackupPayload> {
  const state = await loadAllData();
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    ...state,
  };
}

export function validateBackupPayload(raw: unknown): raw is AppBackupPayload {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.version !== 'number') return false;
  if (!obj.profile || typeof obj.profile !== 'object') return false;
  const prof = obj.profile as Record<string, unknown>;
  if (prof.id !== 'hero' || typeof prof.totalXp !== 'number') return false;
  if (!Array.isArray(obj.missions)) return false;
  if (!Array.isArray(obj.habits)) return false;
  if (!Array.isArray(obj.habitLogs)) return false;
  if (!Array.isArray(obj.activityLogs)) return false;
  if (obj.codexEntries !== undefined && !Array.isArray(obj.codexEntries)) return false;
  return true;
}

export async function importBackupPayload(payload: AppBackupPayload): Promise<LoadedRpgState> {
  const db = await openDatabase();
  const tx = db.transaction(
    [
      STORES.PROFILE,
      STORES.MISSIONS,
      STORES.HABITS,
      STORES.HABIT_LOGS,
      STORES.GOALS,
      STORES.ACTIVITY_LOGS,
      STORES.CODEX_ENTRIES,
    ],
    'readwrite'
  );

  tx.objectStore(STORES.PROFILE).clear();
  tx.objectStore(STORES.MISSIONS).clear();
  tx.objectStore(STORES.HABITS).clear();
  tx.objectStore(STORES.HABIT_LOGS).clear();
  tx.objectStore(STORES.GOALS).clear();
  tx.objectStore(STORES.ACTIVITY_LOGS).clear();
  tx.objectStore(STORES.CODEX_ENTRIES).clear();

  tx.objectStore(STORES.PROFILE).put(normalizeProfile(payload.profile));
  for (const m of payload.missions) tx.objectStore(STORES.MISSIONS).put(m);
  for (const h of payload.habits) tx.objectStore(STORES.HABITS).put(h);
  for (const l of payload.habitLogs) tx.objectStore(STORES.HABIT_LOGS).put(l);
  for (const g of payload.goals || []) tx.objectStore(STORES.GOALS).put(g);
  for (const a of payload.activityLogs) tx.objectStore(STORES.ACTIVITY_LOGS).put(a);
  for (const rawEntry of payload.codexEntries || []) {
    const normalized = normalizeCodexEntry(rawEntry);
    if (normalized) tx.objectStore(STORES.CODEX_ENTRIES).put(normalized);
  }

  await writeTxDone(tx);
  return loadAllData();
}

export async function resetSectionStore(
  section: 'missions' | 'habits' | 'goals' | 'stats' | 'codex'
): Promise<LoadedRpgState> {
  const db = await openDatabase();

  if (section === 'missions') {
    const tx = db.transaction(STORES.MISSIONS, 'readwrite');
    tx.objectStore(STORES.MISSIONS).clear();
    await writeTxDone(tx);
  } else if (section === 'habits') {
    const tx = db.transaction([STORES.HABITS, STORES.HABIT_LOGS], 'readwrite');
    tx.objectStore(STORES.HABITS).clear();
    tx.objectStore(STORES.HABIT_LOGS).clear();
    await writeTxDone(tx);
  } else if (section === 'goals') {
    const tx = db.transaction(STORES.GOALS, 'readwrite');
    tx.objectStore(STORES.GOALS).clear();
    await writeTxDone(tx);
  } else if (section === 'stats') {
    const tx = db.transaction(STORES.ACTIVITY_LOGS, 'readwrite');
    tx.objectStore(STORES.ACTIVITY_LOGS).clear();
    await writeTxDone(tx);
  } else if (section === 'codex') {
    const tx = db.transaction(STORES.CODEX_ENTRIES, 'readwrite');
    tx.objectStore(STORES.CODEX_ENTRIES).clear();
    await writeTxDone(tx);
  }

  return loadAllData();
}

export async function resetAllDatabaseData(): Promise<LoadedRpgState> {
  const db = await openDatabase();
  const tx = db.transaction(
    [
      STORES.PROFILE,
      STORES.MISSIONS,
      STORES.HABITS,
      STORES.HABIT_LOGS,
      STORES.GOALS,
      STORES.ACTIVITY_LOGS,
      STORES.CODEX_ENTRIES,
    ],
    'readwrite'
  );

  tx.objectStore(STORES.PROFILE).clear();
  tx.objectStore(STORES.MISSIONS).clear();
  tx.objectStore(STORES.HABITS).clear();
  tx.objectStore(STORES.HABIT_LOGS).clear();
  tx.objectStore(STORES.GOALS).clear();
  tx.objectStore(STORES.ACTIVITY_LOGS).clear();
  tx.objectStore(STORES.CODEX_ENTRIES).clear();

  const freshProfile = createDefaultProfile();
  tx.objectStore(STORES.PROFILE).put(freshProfile);

  await writeTxDone(tx);
  return loadAllData();
}
