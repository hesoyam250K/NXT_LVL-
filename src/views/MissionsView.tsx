import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  Flag,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { Goal, Mission, MissionCategory } from '../types/rpg';
import { formatShortDate, getTodayKey } from '../utils/date';
import {
  ATTRIBUTE_META,
  CATEGORY_META,
  DIFFICULTY_META,
  MAIN_QUEST_BONUS_XP,
} from '../utils/progression';
import {
  BESTIARY_TIER_MAP,
  getCreatureById,
  pickDeterministicCreatureForXp,
} from '../utils/bestiaryData';
import { CreatureSprite } from '../components/CreatureSprite';
import { PixelIcon } from '../components/PixelSprites';
import { HandUnderline } from '../components/ComicAccents';
import { QuestsHubTabs } from '../components/QuestsHubTabs';

interface MissionsViewProps {
  missions: Mission[];
  goals: Goal[];
  recentlyDefeatedIds?: Record<string, boolean>;
  codexCount?: number;
  onOpenCodex?: () => void;
  onNewMission: (defaultCategory?: MissionCategory) => void;
  onEditMission: (mission: Mission) => void;
  onDeleteMission: (missionId: string) => void;
  onAbandonMission: (missionId: string) => void;
  onRequeueDailyMission: (mission: Mission) => void;
  onToggleMission: (missionId: string) => void;
  onUndoMission: (missionId: string) => void;
  onTogglePriority: (missionId: string) => void;
  onToggleSubMission: (mid: string, subId: string) => void;
}

export const MissionsView: React.FC<MissionsViewProps> = ({
  missions,
  goals,
  recentlyDefeatedIds,
  codexCount = 0,
  onOpenCodex,
  onNewMission,
  onEditMission,
  onDeleteMission,
  onAbandonMission,
  onRequeueDailyMission,
  onToggleMission,
  onUndoMission,
  onTogglePriority,
  onToggleSubMission,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | MissionCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'history'>('active');
  const [expandedSubIds, setExpandedSubIds] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmAbandonId, setConfirmAbandonId] = useState<string | null>(null);

  const today = getTodayKey();
  const goalMap = new Map(goals.map((g) => [g.id, g.title]));

  const filtered = missions.filter((m) => {
    if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
    if (statusFilter === 'active' && m.status !== 'active') return false;
    if (statusFilter === 'history' && m.status === 'active') return false;
    return true;
  });

  const activeCount = missions.filter((m) => m.status === 'active').length;
  const historyCount = missions.filter((m) => m.status !== 'active').length;

  const toggleSubExpand = (id: string) => {
    setExpandedSubIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {onOpenCodex && (
        <QuestsHubTabs
          activeTab="quests"
          questsCount={activeCount}
          codexCount={codexCount}
          onSelectQuests={() => {}}
          onSelectCodex={onOpenCodex}
        />
      )}
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
            Quests
          </h2>
          <HandUnderline color="var(--rpg-accent)" className="w-20" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5">
            {activeCount} active · {historyCount} past
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNewMission(categoryFilter === 'all' ? 'daily' : categoryFilter)}
          className="rpg-btn rpg-btn-primary shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Quest</span>
        </button>
      </div>

      {/* Category & Status Filters */}
      <div className="rpg-panel p-2 space-y-2">
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'main', label: 'Main' },
              { id: 'side', label: 'Side' },
              { id: 'daily', label: 'Daily' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`min-h-[40px] px-1.5 sm:px-2 text-xs font-display font-bold border-2 transition-colors cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                  : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={`min-h-[38px] text-xs font-semibold border-2 cursor-pointer ${
              statusFilter === 'active'
                ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-text)]'
                : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
            }`}
          >
            Active (
            {
              missions.filter(
                (m) =>
                  m.status === 'active' &&
                  (categoryFilter === 'all' || m.category === categoryFilter)
              ).length
            }
            )
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('history')}
            className={`min-h-[38px] text-xs font-semibold border-2 cursor-pointer ${
              statusFilter === 'history'
                ? 'bg-[var(--rpg-surface)] border-[var(--rpg-secondary)] text-[var(--rpg-text)]'
                : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
            }`}
          >
            History (
            {
              missions.filter(
                (m) =>
                  m.status !== 'active' &&
                  (categoryFilter === 'all' || m.category === categoryFilter)
              ).length
            }
            )
          </button>
        </div>
      </div>

      {/* Mission Cards */}
      {filtered.length === 0 ? (
        <div className="notebook-entry p-6 text-center space-y-3">
          <div className="flex justify-center">
            <PixelIcon name="scroll" size={30} />
          </div>
          <p className="text-sm text-[var(--rpg-muted)]">
            {statusFilter === 'active'
              ? 'No active quests here. Create one to start earning XP.'
              : 'No completed or past quests yet.'}
          </p>
          {statusFilter === 'active' && (
            <button
              type="button"
              onClick={() => onNewMission(categoryFilter === 'all' ? 'daily' : categoryFilter)}
              className="rpg-btn rpg-btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Create Quest</span>
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((mission) => {
            const diff = DIFFICULTY_META[mission.difficulty];
            const attr = ATTRIBUTE_META[mission.attribute];
            const hasSubs = mission.category === 'main' && mission.subMissions.length > 0;
            const subsDone = mission.subMissions.filter((s) => s.completed).length;
            const isSubExpanded = expandedSubIds[mission.id] ?? false;
            const linkedGoalTitle = mission.goalId ? goalMap.get(mission.goalId) : undefined;
            const isActive = mission.status === 'active';
            const isMenuOpen = openMenuId === mission.id;
            const canUndoToday = mission.status === 'completed' && mission.closedDate === today;
            const creature =
              getCreatureById(mission.creatureId) ||
              pickDeterministicCreatureForXp(mission.xpReward, mission.id);
            const tierMeta = BESTIARY_TIER_MAP[creature.tier];
            const isCompleted = mission.status === 'completed';
            const justDefeated = Boolean(recentlyDefeatedIds?.[mission.id]);

            return (
              <li
                key={mission.id}
                className={`notebook-entry p-4 transition-opacity ${
                  !isActive ? 'opacity-85' : ''
                } ${mission.isPriority && isActive ? 'border-[var(--rpg-gold)]' : ''}`}
              >
                <div className="flex items-start gap-3">
                  {isActive ? (
                    <button
                      type="button"
                      onClick={() => onToggleMission(mission.id)}
                      aria-label="Complete quest"
                      className="min-h-[44px] min-w-[44px] -ml-1 -mt-1 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <span className="w-7 h-7 border-2 border-[var(--rpg-border-hi)] bg-[var(--rpg-bg)] hover:border-[var(--rpg-accent)] shadow-[2px_2px_0_var(--rpg-ink)] flex items-center justify-center transition-colors" />
                    </button>
                  ) : (
                    <div className="min-h-[44px] min-w-[44px] -ml-1 -mt-1 flex items-center justify-center shrink-0">
                      <span
                        className={`w-7 h-7 border-2 border-[var(--rpg-ink)] flex items-center justify-center text-xs font-pixel ${
                          mission.status === 'completed'
                            ? 'bg-[var(--rpg-accent)] text-[#08120e]'
                            : 'bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)]'
                        }`}
                      >
                        {mission.status === 'completed' ? (
                          <Check className="w-4 h-4 stroke-[3]" />
                        ) : (
                          '×'
                        )}
                      </span>
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3
                          className={`font-display text-base font-bold leading-snug ${
                            mission.status === 'completed'
                              ? 'line-through text-[var(--rpg-muted)]'
                              : 'text-[var(--rpg-text)]'
                          }`}
                        >
                          {mission.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num">
                          +{mission.xpReward}XP
                          {hasSubs ? ` (+${MAIN_QUEST_BONUS_XP})` : ''}
                        </span>

                        {isActive && (
                          <button
                            type="button"
                            onClick={() => onTogglePriority(mission.id)}
                            aria-label={
                              mission.isPriority ? 'Unpin priority quest' : 'Pin as priority quest'
                            }
                            title={
                              mission.isPriority ? 'Pinned to Home Priorities' : 'Pin to Home Priorities'
                            }
                            className="min-h-[36px] min-w-[36px] -mr-1 flex items-center justify-center cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 transition-colors ${
                                mission.isPriority
                                  ? 'text-[var(--rpg-gold-hi)] fill-[var(--rpg-gold)]'
                                  : 'text-[var(--rpg-muted)] hover:text-[var(--rpg-gold)]'
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    </div>

                    {mission.description && (
                      <p className="mt-1 text-xs text-[var(--rpg-muted)] leading-relaxed">
                        {mission.description}
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--rpg-muted)]">
                      <span className="font-semibold text-[var(--rpg-text)]">
                        {CATEGORY_META[mission.category].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: diff.color }}>{diff.label}</span>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: attr.color }}>{attr.label}</span>
                      {mission.deadline && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">Due {formatShortDate(mission.deadline)}</span>
                        </>
                      )}
                      {linkedGoalTitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--rpg-gold)]">Goal: {linkedGoalTitle}</span>
                        </>
                      )}
                      {!isActive && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`capitalize font-semibold ${
                              mission.status === 'completed'
                                ? 'text-[var(--rpg-accent-hi)]'
                                : 'text-[var(--rpg-gold)]'
                            }`}
                          >
                            {mission.status}
                            {mission.closedDate ? ` (${formatShortDate(mission.closedDate)})` : ''}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Monster Encounter Block */}
                    <div className="mt-2.5 rpg-panel-inner px-2.5 py-2 flex items-center gap-3">
                      <CreatureSprite
                        creature={creature}
                        size={60}
                        defeated={isCompleted}
                        justDefeated={justDefeated}
                        showTierGlow={isActive}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-[9px] uppercase tracking-wider text-[var(--rpg-muted)]">
                            {isCompleted ? 'Creature Slain' : 'Encounter'}
                          </span>
                          <span
                            className="font-pixel text-[9px] font-bold"
                            style={{ color: tierMeta.color }}
                          >
                            TIER {tierMeta.roman}
                          </span>
                        </div>
                        <p className="font-display text-sm font-bold text-[var(--rpg-text)] truncate mt-0.5">
                          {creature.name}
                        </p>
                        <p className="text-[11px] text-[var(--rpg-muted)] truncate">
                          {creature.tierName} · +{mission.xpReward} XP
                        </p>
                      </div>
                    </div>

                    {/* Collapsible Sub-Quests */}
                    {hasSubs && (
                      <div className="mt-2.5 pt-2 border-t border-[var(--rpg-border)]">
                        <button
                          type="button"
                          onClick={() => toggleSubExpand(mission.id)}
                          className="w-full flex items-center justify-between text-xs text-[var(--rpg-secondary-hi)] font-display font-bold py-1 cursor-pointer"
                        >
                          <span>
                            Steps ({subsDone}/{mission.subMissions.length})
                          </span>
                          {isSubExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {isSubExpanded && (
                          <ul className="mt-2 space-y-1.5">
                            {mission.subMissions.map((sub) => (
                              <li key={sub.id}>
                                <button
                                  type="button"
                                  disabled={!isActive}
                                  onClick={() => onToggleSubMission(mission.id, sub.id)}
                                  className="w-full min-h-[40px] px-2.5 py-1.5 flex items-center gap-2.5 text-left bg-[var(--rpg-panel-inner)] border border-[var(--rpg-border)] text-xs disabled:opacity-70 cursor-pointer"
                                >
                                  <span
                                    className={`w-4 h-4 shrink-0 border flex items-center justify-center ${
                                      sub.completed
                                        ? 'bg-[var(--rpg-secondary)] border-[var(--rpg-ink)] text-white'
                                        : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)]'
                                    }`}
                                  >
                                    {sub.completed && <Check className="w-3 h-3 stroke-[3]" />}
                                  </span>
                                  <span
                                    className={
                                      sub.completed
                                        ? 'line-through text-[var(--rpg-muted)]'
                                        : 'text-[var(--rpg-text)]'
                                    }
                                  >
                                    {sub.title}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {/* Compact Actions Row with Progressive Disclosure */}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {canUndoToday && (
                          <button
                            type="button"
                            onClick={() => onUndoMission(mission.id)}
                            className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--rpg-gold-hi)] border border-[var(--rpg-gold)] bg-[var(--rpg-panel-inner)] cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Undo</span>
                          </button>
                        )}
                        {!isActive && mission.category === 'daily' && (
                          <button
                            type="button"
                            onClick={() => onRequeueDailyMission(mission)}
                            className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--rpg-accent-hi)] border border-[var(--rpg-accent)] bg-[var(--rpg-panel-inner)] cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Do Again Today</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        {isActive && (
                          <button
                            type="button"
                            onClick={() => onEditMission(mission)}
                            className="min-h-[36px] px-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(isMenuOpen ? null : mission.id);
                            setConfirmAbandonId(null);
                            setConfirmDeleteId(null);
                          }}
                          aria-label="More quest actions"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] cursor-pointer"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Secondary Actions */}
                    {isMenuOpen && (
                      <div className="mt-2 pt-2 border-t border-[var(--rpg-border)] flex flex-wrap items-center justify-end gap-2">
                        {isActive &&
                          (confirmAbandonId === mission.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onAbandonMission(mission.id);
                                  setConfirmAbandonId(null);
                                  setOpenMenuId(null);
                                }}
                                className="min-h-[36px] px-3 text-xs bg-[var(--rpg-gold)] text-[#141008] font-bold border-2 border-[var(--rpg-ink)] cursor-pointer"
                              >
                                Confirm Abandon
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAbandonId(null)}
                                className="min-h-[36px] px-2.5 text-xs bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] border border-[var(--rpg-border)] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmAbandonId(mission.id)}
                              className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-xs text-[var(--rpg-muted)] hover:text-[var(--rpg-gold)] border border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] cursor-pointer"
                            >
                              <Flag className="w-3.5 h-3.5" />
                              <span>Abandon</span>
                            </button>
                          ))}

                        {confirmDeleteId === mission.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteMission(mission.id);
                                setConfirmDeleteId(null);
                                setOpenMenuId(null);
                              }}
                              className="min-h-[36px] px-3 text-xs bg-[var(--rpg-danger)] text-white font-bold border-2 border-[var(--rpg-ink)] cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-2.5 text-xs bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] border border-[var(--rpg-border)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(mission.id)}
                            className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-xs text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] border border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
