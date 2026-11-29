import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Goal, GoalStatus, GoalTerm } from '../types/rpg';
import { GOAL_CATEGORIES } from '../utils/progression';
import { BottomSheetModal } from './BottomSheetModal';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';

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

  const categoryOptions = [
    ...GOAL_CATEGORIES.map((c) => ({ value: c, label: c })),
    { value: 'Custom', label: 'Custom Category...' },
  ];

  return (
    <BottomSheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={editingGoal ? 'Edit Goal' : 'New Goal'}
      titleAccentColor="var(--rpg-gold-hi)"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
            placeholder="e.g., Run a Half Marathon or Ship MVP"
            maxLength={80}
            className="w-full min-h-[44px] rpg-panel-inner px-3 py-2 text-base sm:text-sm text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)]/60 focus:outline-none focus:border-[var(--rpg-gold)]"
          />
        </div>

        <div>
          <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
            Description / Strategy
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why this matters, key milestones..."
            rows={2}
            maxLength={240}
            className="w-full rpg-panel-inner px-3 py-2 text-base sm:text-sm text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)]/60 focus:outline-none focus:border-[var(--rpg-gold)]"
          />
        </div>

        <div>
          <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
            Time Horizon
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'short', label: 'Short (<3mo)' },
                { id: 'medium', label: 'Medium (3-12mo)' },
                { id: 'long', label: 'Long (1y+)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTerm(t.id)}
                className={`min-h-[44px] px-2 text-xs font-display font-bold border-2 transition-colors cursor-pointer ${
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
            <CustomSelect
              label="Category"
              value={category}
              onChange={(val) => setCategory(val)}
              options={categoryOptions}
              accentColor="var(--rpg-gold)"
            />
            {category === 'Custom' && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Enter custom category"
                maxLength={24}
                className="mt-2 w-full min-h-[42px] rpg-panel-inner px-3 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-gold)]"
              />
            )}
          </div>

          <div>
            <CustomDatePicker
              label="Target Date (Optional)"
              value={targetDate}
              onChange={(val) => setTargetDate(val)}
              placeholder="Pick target date..."
              accentColor="var(--rpg-gold)"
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
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-display font-bold text-[var(--rpg-muted)]">
                Initial Progress
              </label>
              <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num">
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
              className="w-full accent-[var(--rpg-gold)] cursor-pointer mt-2.5"
            />
          </div>
        </div>

        <div className="pt-1">
          <button
            type="button"
            id="useAutoProgress"
            role="checkbox"
            aria-checked={useAutoProgress}
            onClick={() => setUseAutoProgress((prev) => !prev)}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <span
              className={`w-5 h-5 shrink-0 flex items-center justify-center border-2 transition-colors ${
                useAutoProgress
                  ? 'bg-[var(--rpg-gold)] border-[var(--rpg-border)] text-[var(--rpg-bg)] shadow-[2px_2px_0_var(--rpg-border)]'
                  : 'bg-[var(--rpg-panel-alt)] border-[var(--rpg-border-soft)] text-transparent group-hover:border-[var(--rpg-gold)]'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
            <span className="text-xs text-[var(--rpg-muted)] group-hover:text-[var(--rpg-text)] transition-colors">
              Auto-calculate progress from linked missions
            </span>
          </button>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button type="button" onClick={onClose} className="rpg-btn flex-1">
            Cancel
          </button>
          <button type="submit" className="rpg-btn rpg-btn-gold flex-1">
            Save Goal
          </button>
        </div>
      </form>
    </BottomSheetModal>
  );
};
