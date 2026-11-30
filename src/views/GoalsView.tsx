import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  MoreHorizontal,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { Goal, GoalTerm, Mission } from '../types/rpg';
import { formatShortDate } from '../utils/date';
import {
  GOAL_DIFFICULTY_META,
  GOAL_DIFFICULTY_XP,
  resolveNearestFixedReward,
} from '../utils/progression';
import {
  BESTIARY_TIER_MAP,
  getCreatureById,
  pickDeterministicCreatureForXp,
} from '../utils/bestiaryData';
import { CreatureSprite } from '../components/CreatureSprite';
import { ComicStar, HandUnderline } from '../components/ComicAccents';

interface GoalsViewProps {
  goals: Goal[];
  missions: Mission[];
  recentlyDefeatedIds?: Record<string, boolean>;
  onNewGoal: () => void;
  onEditGoal: (goal: Goal) => void;
  onDeleteGoal: (goalId: string) => void;
  onUpdateGoalProgress: (goalId: string, progress: number) => void;
  onCompleteGoal: (goalId: string) => void;
}

const TERM_SECTIONS: { id: GoalTerm; title: string; horizon: string }[] = [
  { id: 'short', title: 'Short-Term Goals', horizon: '< 3 months' },
  { id: 'medium', title: 'Medium-Term Goals', horizon: '3–12 months' },
  { id: 'long', title: 'Long-Term Goals', horizon: '1+ year' },
];

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  missions,
  recentlyDefeatedIds,
  onNewGoal,
  onEditGoal,
  onDeleteGoal,
  onUpdateGoalProgress,
  onCompleteGoal,
}) => {
  const [termFilter, setTermFilter] = useState<'all' | GoalTerm>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed'>('active');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedLinksId, setExpandedLinksId] = useState<Record<string, boolean>>({});

  const getEffectiveGoalInfo = (goal: Goal) => {
    const linked = missions.filter((m) => m.goalId === goal.id);
    const linkedDone = linked.filter((m) => m.status === 'completed').length;
    const pct =
      goal.useAutoProgress && linked.length > 0
        ? Math.round((linkedDone / linked.length) * 100)
        : goal.progress;
    return {
      pct,
      linked,
      linkedCount: linked.length,
      linkedDone,
    };
  };

  const activeGoals = useMemo(
    () => goals.filter((g) => g.status !== 'completed'),
    [goals]
  );
  const completedGoals = useMemo(
    () => goals.filter((g) => g.status === 'completed'),
    [goals]
  );

  const overallActiveProgress = useMemo(() => {
    if (activeGoals.length === 0) return 0;
    const sum = activeGoals.reduce((acc, g) => acc + getEffectiveGoalInfo(g).pct, 0);
    return Math.round(sum / activeGoals.length);
  }, [activeGoals, missions]);

  const filtered = goals.filter((g) => {
    if (termFilter !== 'all' && g.term !== termFilter) return false;
    if (statusFilter === 'active' && g.status === 'completed') return false;
    if (statusFilter === 'completed' && g.status !== 'completed') return false;
    return true;
  });

  const shouldGroupByTerm = termFilter === 'all' && statusFilter === 'active' && filtered.length > 0;

  const renderGoalCard = (goal: Goal) => {
    const { pct, linked, linkedCount, linkedDone } = getEffectiveGoalInfo(goal);
    const isCompleted = goal.status === 'completed';
    const isMenuOpen = openMenuId === goal.id;
    const showLinks = Boolean(expandedLinksId[goal.id]);
    const resolvedReward = resolveNearestFixedReward(
      goal.xpReward,
      GOAL_DIFFICULTY_XP,
      goal.difficulty
    );
    const diffMeta = GOAL_DIFFICULTY_META[resolvedReward.difficulty];
    const creature =
      getCreatureById(goal.creatureId) ||
      pickDeterministicCreatureForXp(resolvedReward.xpReward, goal.id);
    const tierMeta = BESTIARY_TIER_MAP[creature.tier];
    const bossHpRemaining = Math.max(0, 100 - pct);
    const justDefeated = Boolean(recentlyDefeatedIds?.[goal.id]);

    return (
      <li key={goal.id} className="notebook-entry p-4 space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <ComicStar
                size={13}
                color={isCompleted ? 'var(--rpg-accent)' : 'var(--rpg-gold)'}
                className="shrink-0"
              />
              <h3
                className={`font-display text-base font-bold ${
                  isCompleted ? 'line-through text-[var(--rpg-muted)]' : 'text-[var(--rpg-text)]'
                }`}
              >
                {goal.title}
              </h3>
            </div>

            {goal.description && (
              <p className="mt-1 text-xs text-[var(--rpg-muted)] leading-relaxed">
                {goal.description}
              </p>
            )}

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--rpg-muted)]">
              <span className="font-semibold text-[var(--rpg-text)]">{goal.category}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{goal.term}-term</span>
              <span aria-hidden="true">·</span>
              <span style={{ color: diffMeta.color }} className="font-semibold">
                {diffMeta.label}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-pixel text-[10px] text-[var(--rpg-gold-hi)] font-mono-num">
                {goal.xpAwarded ? 'CLAIMED' : `+${resolvedReward.xpReward} XP`}
              </span>
              {goal.targetDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">Due {formatShortDate(goal.targetDate)}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmDeleteId(null);
              setOpenMenuId(isMenuOpen ? null : goal.id);
            }}
            className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center border-2 transition-colors shrink-0 cursor-pointer ${
              isMenuOpen
                ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-text)]'
                : 'bg-transparent border-transparent text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
            }`}
            aria-label="More goal actions"
            aria-expanded={isMenuOpen}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Boss Encounter Spotlight + Boss HP / Goal Progress Bar */}
        <div className="rpg-panel-inner p-3 space-y-2.5 border-2 border-[var(--rpg-border-hi)]">
          <div className="flex items-center gap-3">
            <CreatureSprite
              creature={creature}
              size={84}
              defeated={isCompleted}
              justDefeated={justDefeated}
              showTierGlow={!isCompleted}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-pixel text-[9px] uppercase tracking-wider px-1.5 py-0.5 border border-[var(--rpg-ink)]"
                  style={{
                    backgroundColor: isCompleted ? 'var(--rpg-accent)' : 'var(--rpg-surface)',
                    color: isCompleted ? '#08120e' : tierMeta.color,
                  }}
                >
                  {isCompleted ? 'Boss Defeated' : 'Boss Encounter'}
                </span>
                <span
                  className="font-pixel text-[10px] font-bold"
                  style={{ color: tierMeta.color }}
                >
                  TIER {tierMeta.roman}
                </span>
              </div>
              <p className="font-display text-base font-extrabold text-[var(--rpg-text)] truncate">
                {creature.name}
              </p>
              <p className="text-[11px] text-[var(--rpg-muted)] truncate">
                {creature.tierName} · Reward: +{resolvedReward.xpReward} XP
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-mono-num mb-1">
              <span className="text-[var(--rpg-muted)]">
                {goal.useAutoProgress && linkedCount > 0
                  ? 'Boss HP (Linked Quests)'
                  : 'Boss HP Remaining'}
              </span>
              <span className="font-bold">
                <span className="text-[var(--rpg-danger)]">{bossHpRemaining}% HP</span>
                <span className="text-[var(--rpg-muted)]"> · </span>
                <span className="text-[var(--rpg-accent-hi)]">{pct}%</span>
              </span>
            </div>
            <div className="rpg-bar-track h-3.5 w-full">
              <div
                className={`h-full rpg-bar-segments transition-[width] duration-300 ${
                  isCompleted ? 'bg-[var(--rpg-accent)]' : 'bg-[var(--rpg-danger)]'
                }`}
                style={{ width: `${isCompleted ? 100 : bossHpRemaining}%` }}
              />
            </div>
          </div>
        </div>

        {/* Linked Missions Summary */}
        {linkedCount > 0 && (
          <div className="pt-1 border-t border-[var(--rpg-border)]">
            <button
              type="button"
              onClick={() =>
                setExpandedLinksId((prev) => ({ ...prev, [goal.id]: !prev[goal.id] }))
              }
              className="w-full flex items-center justify-between text-xs text-[var(--rpg-secondary-hi)] font-display font-bold py-1 cursor-pointer"
            >
              <span>
                Linked Quests ({linkedDone}/{linkedCount} completed)
              </span>
              {showLinks ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showLinks && (
              <ul className="mt-1.5 space-y-1">
                {linked.map((m) => (
                  <li
                    key={m.id}
                    className="rpg-panel-inner px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span
                      className={`truncate ${
                        m.status === 'completed'
                          ? 'line-through text-[var(--rpg-muted)]'
                          : 'text-[var(--rpg-text)]'
                      }`}
                    >
                      {m.title}
                    </span>
                    <span className="font-mono-num text-[11px] text-[var(--rpg-muted)] capitalize shrink-0">
                      {m.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Primary Progress Controls */}
        {!isCompleted && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              {(!goal.useAutoProgress || linkedCount === 0) && (
                <>
                  <button
                    type="button"
                    onClick={() => onUpdateGoalProgress(goal.id, Math.max(0, pct - 10))}
                    className="min-h-[40px] px-3 text-xs font-mono-num font-bold border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] cursor-pointer"
                  >
                    -10%
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateGoalProgress(goal.id, Math.min(99, pct + 10))}
                    className="min-h-[40px] px-3 text-xs font-mono-num font-bold border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] cursor-pointer"
                  >
                    +10%
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onCompleteGoal(goal.id)}
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-display font-bold bg-[var(--rpg-accent)] text-[#08120e] border-2 border-[var(--rpg-ink)] shadow-[2px_2px_0_var(--rpg-ink)] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>Complete</span>
            </button>
          </div>
        )}

        {/* Secondary Actions (behind More button) */}
        {isMenuOpen && (
          <div className="pt-2.5 border-t border-[var(--rpg-border)] flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                onEditGoal(goal);
              }}
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--rpg-text)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>

            {confirmDeleteId === goal.id ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteGoal(goal.id);
                    setConfirmDeleteId(null);
                    setOpenMenuId(null);
                  }}
                  className="min-h-[40px] px-3 text-xs bg-[var(--rpg-danger)] text-white font-bold border-2 border-[var(--rpg-ink)] cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="min-h-[40px] px-3 text-xs bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] border-2 border-[var(--rpg-border)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(goal.id)}
                className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--rpg-danger)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-4">
      {/* Page Heading */}
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rpg-text)]">
            Goals
          </h1>
          <HandUnderline color="var(--rpg-gold)" className="w-16" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5">
            Long-arc milestones synced with your quests
          </p>
        </div>

        <button type="button" onClick={onNewGoal} className="rpg-btn rpg-btn-gold shrink-0">
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Compact Goals Overview */}
      {goals.length > 0 && (
        <section className="rpg-panel p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
            <div className="flex items-center gap-3">
              <span>
                <strong className="text-[var(--rpg-gold-hi)]">{activeGoals.length}</strong>{' '}
                <span className="text-[var(--rpg-muted)]">active</span>
              </span>
              <span className="text-[var(--rpg-border-hi)]" aria-hidden="true">·</span>
              <span>
                <strong className="text-[var(--rpg-accent-hi)]">{completedGoals.length}</strong>{' '}
                <span className="text-[var(--rpg-muted)]">completed</span>
              </span>
            </div>
            <span className="text-[var(--rpg-muted)]">
              Avg active progress:{' '}
              <strong className="text-[var(--rpg-text)]">{overallActiveProgress}%</strong>
            </span>
          </div>
          <div className="rpg-bar-track h-2.5 w-full">
            <div
              className="h-full bg-[var(--rpg-gold)] rpg-bar-segments transition-[width] duration-300"
              style={{ width: `${overallActiveProgress}%` }}
            />
          </div>
        </section>
      )}

      {/* Term & Status Filters */}
      <div className="rpg-panel p-2 space-y-2">
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'short', label: 'Short' },
              { id: 'medium', label: 'Medium' },
              { id: 'long', label: 'Long' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTermFilter(t.id)}
              className={`min-h-[40px] px-1.5 sm:px-2 text-xs font-display font-bold border-2 cursor-pointer ${
                termFilter === t.id
                  ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                  : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
              }`}
            >
              {t.label}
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
            Active ({activeGoals.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('completed')}
            className={`min-h-[38px] text-xs font-semibold border-2 cursor-pointer ${
              statusFilter === 'completed'
                ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-text)]'
                : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
            }`}
          >
            Completed ({completedGoals.length})
          </button>
        </div>
      </div>

      {/* Empty State or Organised Goal Lists */}
      {filtered.length === 0 ? (
        <div className="notebook-entry p-6 text-center space-y-3">
          <Target className="w-8 h-8 text-[var(--rpg-gold)] mx-auto" />
          <p className="text-sm text-[var(--rpg-muted)]">
            {statusFilter === 'active'
              ? 'No active goals here. Set a short, medium, or long-term milestone.'
              : 'No completed goals yet.'}
          </p>
          {statusFilter === 'active' && (
            <button type="button" onClick={onNewGoal} className="rpg-btn rpg-btn-gold">
              <Plus className="w-4 h-4" />
              <span>Create Goal</span>
            </button>
          )}
        </div>
      ) : shouldGroupByTerm ? (
        <div className="space-y-5">
          {TERM_SECTIONS.map((group) => {
            const groupGoals = filtered.filter((g) => g.term === group.id);
            if (groupGoals.length === 0) return null;
            return (
              <section key={group.id} className="space-y-2.5">
                <div className="flex items-baseline justify-between px-0.5">
                  <h2 className="font-display text-sm font-extrabold text-[var(--rpg-gold-hi)]">
                    {group.title}
                  </h2>
                  <span className="text-[11px] font-mono-num text-[var(--rpg-muted)]">
                    {group.horizon} · {groupGoals.length}
                  </span>
                </div>
                <ul className="space-y-3">{groupGoals.map(renderGoalCard)}</ul>
              </section>
            );
          })}
        </div>
      ) : (
        <ul className="space-y-3">{filtered.map(renderGoalCard)}</ul>
      )}
    </div>
  );
};
