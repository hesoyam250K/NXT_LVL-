import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Goal, GoalStatus, GoalTerm } from '../types/rpg';
import { GOAL_CATEGORIES } from '../utils/progression';

interface GoalModalProps {
  isOpen: boolean;
  editingGoal: Goal | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    description: string;
    term: GoalTerm;
    category: string;
    targetDate?: string;
    progress: number;
    useAutoProgress: boolean;
    status: GoalStatus;
    xpReward: number;
  }) => void;
}

export const GoalModal: React.FC<GoalModalProps> = ({
  isOpen,
  editingGoal,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [term, setTerm] = useState<GoalTerm>('short');
  const [category, setCategory] = useState<string>('Personal');
  const [customCategory, setCustomCategory] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [progress, setProgress] = useState(0);
  const [useAutoProgress, setUseAutoProgress] = useState(true);
  const [status, setStatus] = useState<GoalStatus>('active');
  const [xpReward, setXpReward] = useState(100);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description);
      setTerm(editingGoal.term);
      const isPreset = (GOAL_CATEGORIES as readonly string[]).includes(editingGoal.category);
      setCategory(isPreset ? editingGoal.category : 'Custom');
      setCustomCategory(isPreset ? '' : editingGoal.category);
      setTargetDate(editingGoal.targetDate || '');
      setProgress(editingGoal.progress);
      setUseAutoProgress(editingGoal.useAutoProgress);
      setStatus(editingGoal.status);
      setXpReward(editingGoal.xpReward);
    } else {
      setTitle('');
      setDescription('');
      setTerm('short');
      setCategory('Personal');
      setCustomCategory('');
      setTargetDate('');
      setProgress(0);
      setUseAutoProgress(true);
      setStatus('active');
      setXpReward(100);
    }
    setError('');
  }, [isOpen, editingGoal]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Enter a goal title.');
      return;
    }
    const finalCat =
      category === 'Custom' ? customCategory.trim() || 'Personal' : category;

    onSave({
      id: editingGoal?.id,
      title: trimmed,
      description: description.trim(),
      term,
      category: finalCat,
      targetDate: targetDate || undefined,
      progress: Math.max(0, Math.min(100, progress)),
      useAutoProgress,
      status: progress >= 100 ? 'completed' : status,
      xpReward: Math.max(0, Math.min(1000, Math.round(xpReward || 0))),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4">
      <div className="rpg-panel w-full sm:max-w-lg max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[var(--rpg-ink)] bg-[var(--rpg-surface)] shrink-0">
          <h2 className="font-display text-lg font-extrabold text-[var(--rpg-gold-hi)]">
            {editingGoal ? 'Edit Goal' : 'New Goal'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-4 space-y-4"
        >
          {error && (
            <div className="rpg-panel-inner border-[var(--rpg-danger)] px-3 py-2 text-xs text-[var(--rpg-danger)]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
              Goal Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete JavaScript certification"
              maxLength={80}
              className="w-full min-h-[44px] rpg-panel-inner px-3 py-2 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-gold)]"
            />
          </div>

          <div>
            <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
              Description (Optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What reaching this goal looks like..."
              rows={2}
              maxLength={240}
              className="w-full rpg-panel-inner px-3 py-2 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-gold)]"
            />
          </div>

          <div>
            <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
              Timeframe
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'short', label: 'Short-Term' },
                  { id: 'medium', label: 'Medium-Term' },
                  { id: 'long', label: 'Long-Term' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTerm(t.id)}
                  className={`min-h-[42px] px-2 text-xs font-display font-bold border-2 ${
                    term === t.id
                      ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                      : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] rpg-panel-inner px-3 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-gold)]"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Custom">Custom...</option>
              </select>
              {category === 'Custom' && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter category"
                  maxLength={24}
                  className="mt-2 w-full min-h-[42px] rpg-panel-inner px-3 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-gold)]"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
                Target Date (Optional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full min-h-[44px] rpg-panel-inner px-3 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-gold)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
                Completion XP (0–500)
              </label>
              <input
                type="number"
                min={0}
                max={500}
                step={25}
                value={xpReward}
                onChange={(e) => setXpReward(Number(e.target.value))}
                className="w-full min-h-[44px] rpg-panel-inner px-3 font-mono-num text-base sm:text-sm text-[var(--rpg-gold-hi)] focus:outline-none focus:border-[var(--rpg-gold)]"
              />
            </div>

            <div>
              <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
                Progress Tracking
              </label>
              <button
                type="button"
                onClick={() => setUseAutoProgress((prev) => !prev)}
                className="w-full min-h-[44px] rpg-panel-inner px-3 text-xs text-left flex items-center justify-between hover:border-[var(--rpg-accent)]"
              >
                <span>{useAutoProgress ? 'Auto via Linked Missions' : 'Manual Slider'}</span>
                <span className="font-pixel text-[10px] text-[var(--rpg-accent-hi)]">
                  Switch
                </span>
              </button>
            </div>
          </div>

          {!useAutoProgress && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-display font-bold text-[var(--rpg-muted)]">
                  Progress
                </label>
                <span className="font-mono-num text-xs text-[var(--rpg-accent-hi)]">
                  {progress}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full accent-[var(--rpg-accent)]"
              />
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button type="button" onClick={onClose} className="rpg-btn flex-1">
              Cancel
            </button>
            <button type="submit" className="rpg-btn rpg-btn-gold flex-1">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
