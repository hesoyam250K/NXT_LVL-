import React, { useState } from 'react';
import { Check, Edit2, Plus, Target, Trash2 } from 'lucide-react';
import { Goal, GoalTerm, Mission } from '../types/rpg';
import { ComicStar, HandUnderline } from '../components/ComicAccents';

interface GoalsViewProps {
  goals: Goal[];
  missions: Mission[];
  onNewGoal: () => void;
  onEditGoal: (goal: Goal) => void;
  onDeleteGoal: (goalId: string) => void;
  onUpdateGoalProgress: (goalId: string, progress: number) => void;
  onCompleteGoal: (goalId: string) => void;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  missions,
  onNewGoal,
  onEditGoal,
  onDeleteGoal,
  onUpdateGoalProgress,
  onCompleteGoal,
}) => {
  const [termFilter, setTermFilter] = useState<'all' | GoalTerm>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed'>('active');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const getEffectiveProgress = (goal: Goal) => {
    const linked = missions.filter((m) => m.goalId === goal.id);
    if (goal.useAutoProgress && linked.length > 0) {
      const done = linked.filter((m) => m.status === 'completed').length;
      return {
        pct: Math.round((done / linked.length) * 100),
        linkedCount: linked.length,
        linkedDone: done,
      };
    }
    return {
      pct: goal.progress,
      linkedCount: linked.length,
      linkedDone: linked.filter((m) => m.status === 'completed').length,
    };
  };

  const filtered = goals.filter((g) => {
    if (termFilter !== 'all' && g.term !== termFilter) return false;
    if (statusFilter === 'active' && g.status === 'completed') return false;
    if (statusFilter === 'completed' && g.status !== 'completed') return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
            Goals
          </h2>
          <HandUnderline color="var(--rpg-gold)" className="w-20" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5">
            Track milestones manually or link missions
          </p>
        </div>

        <button type="button" onClick={onNewGoal} className="rpg-btn rpg-btn-gold shrink-0">
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Filters */}
      <div className="rpg-panel p-2.5 space-y-2">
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
              className={`min-h-[42px] px-1.5 sm:px-2 text-xs font-display font-bold border-2 ${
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
            className={`min-h-[40px] text-xs font-semibold border-2 ${
              statusFilter === 'active'
                ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-text)]'
                : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
            }`}
          >
            Active ({goals.filter((g) => g.status !== 'completed').length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('completed')}
            className={`min-h-[40px] text-xs font-semibold border-2 ${
              statusFilter === 'completed'
                ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-text)]'
                : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
            }`}
          >
            Completed ({goals.filter((g) => g.status === 'completed').length})
          </button>
        </div>
      </div>

      {/* Goal Cards */}
      {filtered.length === 0 ? (
        <div className="notebook-entry p-6 text-center space-y-3">
          <Target className="w-8 h-8 text-[var(--rpg-gold)] mx-auto" />
          <p className="text-sm text-[var(--rpg-muted)]">
            {statusFilter === 'active'
              ? 'No active goals yet. Set a short, medium, or long-term goal.'
              : 'No completed goals yet.'}
          </p>
          {statusFilter === 'active' && (
            <button type="button" onClick={onNewGoal} className="rpg-btn rpg-btn-gold">
              <Plus className="w-4 h-4" />
              <span>Create Goal</span>
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((goal) => {
            const { pct, linkedCount, linkedDone } = getEffectiveProgress(goal);
            const isCompleted = goal.status === 'completed';

            return (
              <li key={goal.id} className="notebook-entry p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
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
                      <p className="mt-1 text-xs text-[var(--rpg-muted)]">{goal.description}</p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--rpg-muted)]">
                      <span className="capitalize">{goal.term}-term</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[var(--rpg-text)]">{goal.category}</span>
                      {goal.targetDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">Target {goal.targetDate}</span>
                        </>
                      )}
                      {linkedCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num text-[var(--rpg-secondary-hi)]">
                            {linkedDone}/{linkedCount} missions
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {goal.xpReward > 0 && (
                    <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num shrink-0">
                      {goal.xpAwarded ? 'CLAIMED' : `+${goal.xpReward}XP`}
                    </span>
                  )}
                </div>

                {/* Arcade Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono-num mb-1">
                    <span className="text-[var(--rpg-muted)]">
                      {goal.useAutoProgress && linkedCount > 0 ? 'Auto Progress' : 'Progress'}
                    </span>
                    <span className="text-[var(--rpg-accent-hi)] font-bold">{pct}%</span>
                  </div>
                  <div className="rpg-bar-track h-4 w-full">
                    <div
                      className="h-full bg-[var(--rpg-accent)] rpg-bar-segments transition-[width] duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    {!isCompleted && (!goal.useAutoProgress || linkedCount === 0) && (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateGoalProgress(goal.id, Math.max(0, pct - 10))}
                          className="min-h-[40px] px-3 text-xs font-mono-num font-bold border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                        >
                          -10%
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateGoalProgress(goal.id, Math.min(100, pct + 10))}
                          className="min-h-[40px] px-3 text-xs font-mono-num font-bold border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                        >
                          +10%
                        </button>
                      </>
                    )}

                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => onCompleteGoal(goal.id)}
                        className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-display font-bold bg-[var(--rpg-accent)] text-[#08120e] border-2 border-[var(--rpg-ink)] shadow-[2px_2px_0_var(--rpg-ink)]"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Complete</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditGoal(goal)}
                      className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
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
                        onClick={() => setConfirmDeleteId(goal.id)}
                        className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] border-2 border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)]"
                        aria-label="Delete goal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
