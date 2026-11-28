import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  Flag,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Goal, Mission, MissionCategory } from '../types/rpg';
import {
  ATTRIBUTE_META,
  CATEGORY_META,
  DIFFICULTY_META,
  MAIN_QUEST_BONUS_XP,
} from '../utils/progression';
import { PixelIcon } from '../components/PixelSprites';
import { ComicStar, HandUnderline } from '../components/ComicAccents';

interface MissionsViewProps {
  missions: Mission[];
  goals: Goal[];
  onNewMission: (defaultCategory?: MissionCategory) => void;
  onEditMission: (mission: Mission) => void;
  onDeleteMission: (missionId: string) => void;
  onAbandonMission: (missionId: string) => void;
  onRequeueDailyMission: (mission: Mission) => void;
  onToggleMission: (missionId: string) => void;
  onToggleSubMission: (missionId: string, subId: string) => void;
}

export const MissionsView: React.FC<MissionsViewProps> = ({
  missions,
  goals,
  onNewMission,
  onEditMission,
  onDeleteMission,
  onAbandonMission,
  onRequeueDailyMission,
  onToggleMission,
  onToggleSubMission,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | MissionCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'history'>('active');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmAbandonId, setConfirmAbandonId] = useState<string | null>(null);

  const goalMap = new Map(goals.map((g) => [g.id, g.title]));

  const filtered = missions.filter((m) => {
    if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
    if (statusFilter === 'active' && m.status !== 'active') return false;
    if (statusFilter === 'history' && m.status === 'active') return false;
    return true;
  });

  const activeCount = missions.filter((m) => m.status === 'active').length;
  const historyCount = missions.filter((m) => m.status !== 'active').length;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
            Quest Log
          </h2>
          <HandUnderline color="var(--rpg-accent)" className="w-24" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5">
            {activeCount} active · {historyCount} in history
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNewMission(categoryFilter === 'all' ? 'daily' : categoryFilter)}
          className="rpg-btn rpg-btn-primary shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Mission</span>
        </button>
      </div>

      {/* Category & Status Filters */}
      <div className="rpg-panel p-2.5 space-y-2">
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
              className={`min-h-[42px] px-1.5 sm:px-2 text-xs font-display font-bold border-2 transition-colors ${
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
            className={`min-h-[40px] text-xs font-semibold border-2 ${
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
            className={`min-h-[40px] text-xs font-semibold border-2 ${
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
            <PixelIcon name="scroll" size={32} />
          </div>
          <p className="text-sm text-[var(--rpg-muted)]">
            {statusFilter === 'active'
              ? 'No active missions here. Add a mission to earn XP.'
              : 'No completed, missed, expired, or abandoned missions yet.'}
          </p>
          {statusFilter === 'active' && (
            <button
              type="button"
              onClick={() => onNewMission(categoryFilter === 'all' ? 'daily' : categoryFilter)}
              className="rpg-btn rpg-btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Create Mission</span>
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
            const isExpanded = expandedIds[mission.id] ?? true;
            const linkedGoalTitle = mission.goalId ? goalMap.get(mission.goalId) : undefined;
            const isActive = mission.status === 'active';
            const isMain = mission.category === 'main';

            return (
              <li
                key={mission.id}
                className={`notebook-entry p-4 transition-opacity ${
                  !isActive ? 'opacity-80' : ''
                } ${isMain && isActive ? 'border-[var(--rpg-gold)]' : ''}`}
              >
                <div className="flex items-start gap-3">
                  {isActive ? (
                    <button
                      type="button"
                      onClick={() => onToggleMission(mission.id)}
                      aria-label="Complete mission"
                      className="min-h-[44px] min-w-[44px] -ml-1 -mt-1 flex items-center justify-center shrink-0"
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
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isMain && <ComicStar size={13} color="var(--rpg-gold)" className="shrink-0" />}
                        <h3
                          className={`font-display text-base font-bold ${
                            mission.status === 'completed'
                              ? 'line-through text-[var(--rpg-muted)]'
                              : 'text-[var(--rpg-text)]'
                          }`}
                        >
                          {mission.title}
                        </h3>
                      </div>
                      <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num shrink-0">
                        +{mission.xpReward}XP
                        {hasSubs ? ` (+${MAIN_QUEST_BONUS_XP})` : ''}
                      </span>
                    </div>

                    {mission.description && (
                      <p className="mt-1 text-xs text-[var(--rpg-muted)] leading-relaxed">
                        {mission.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--rpg-muted)]">
                      <span className="font-semibold text-[var(--rpg-text)]">
                        {CATEGORY_META[mission.category].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold" style={{ color: diff.color }}>
                        {diff.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: attr.color }}>
                        +{diff.attrPts} {attr.label}
                      </span>
                      {mission.deadline && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">Due {mission.deadline}</span>
                        </>
                      )}
                      {linkedGoalTitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--rpg-gold)]">
                            Goal: {linkedGoalTitle}
                          </span>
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
                            {mission.closedDate ? ` (${mission.closedDate})` : ''}
                          </span>
                        </>
                      )}
                    </div>

                    {hasSubs && (
                      <div className="mt-3 rpg-panel-inner p-2.5">
                        <button
                          type="button"
                          onClick={() => toggleExpand(mission.id)}
                          className="w-full flex items-center justify-between text-xs text-[var(--rpg-secondary-hi)] font-display font-bold py-1"
                        >
                          <span>
                            Quest Steps ({subsDone}/{mission.subMissions.length})
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {isExpanded && (
                          <ul className="mt-2 space-y-1.5">
                            {mission.subMissions.map((sub) => (
                              <li key={sub.id}>
                                <button
                                  type="button"
                                  disabled={!isActive}
                                  onClick={() => onToggleSubMission(mission.id, sub.id)}
                                  className="w-full min-h-[42px] px-2.5 py-1.5 flex items-center gap-2.5 text-left bg-[var(--rpg-surface)] border border-[var(--rpg-border)] text-xs disabled:opacity-70"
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

                    {/* Action Row */}
                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                      {isActive && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditMission(mission)}
                            className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {confirmAbandonId === mission.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onAbandonMission(mission.id);
                                  setConfirmAbandonId(null);
                                }}
                                className="min-h-[40px] px-3 text-xs bg-[var(--rpg-gold)] text-[#141008] font-bold border-2 border-[var(--rpg-ink)]"
                              >
                                Abandon
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAbandonId(null)}
                                className="min-h-[40px] px-3 text-xs bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] border-2 border-[var(--rpg-border)]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmAbandonId(mission.id)}
                              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--rpg-muted)] hover:text-[var(--rpg-gold)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                            >
                              <Flag className="w-3.5 h-3.5" />
                              <span>Abandon</span>
                            </button>
                          )}
                        </>
                      )}

                      {!isActive && mission.category === 'daily' && (
                        <button
                          type="button"
                          onClick={() => onRequeueDailyMission(mission)}
                          className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--rpg-accent-hi)] border-2 border-[var(--rpg-accent)] bg-[var(--rpg-panel-inner)]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Add for Today</span>
                        </button>
                      )}

                      {confirmDeleteId === mission.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMission(mission.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] px-3 text-xs bg-[var(--rpg-danger)] text-white font-bold border-2 border-[var(--rpg-ink)]"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] px-3 text-xs bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] border-2 border-[var(--rpg-border)]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(mission.id)}
                          className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                          aria-label="Delete mission"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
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
