import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AttributeKey, Habit, HabitScheduleType } from '../types/rpg';
import { WEEKDAY_SHORT } from '../utils/date';
import { ATTRIBUTE_KEYS, ATTRIBUTE_META, suggestAttributeForTitle } from '../utils/progression';

interface HabitModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  suggestEnabled: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    description: string;
    xpReward: number;
    attribute: AttributeKey;
    scheduleType: HabitScheduleType;
    weekdays: number[];
    weeklyTarget: number;
    intervalDays: number;
  }) => void;
}

export const HabitModal: React.FC<HabitModalProps> = ({
  isOpen,
  editingHabit,
  suggestEnabled,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [xpReward, setXpReward] = useState(15);
  const [attribute, setAttribute] = useState<AttributeKey>('character');
  const [attrManuallySet, setAttrManuallySet] = useState(false);
  const [scheduleType, setScheduleType] = useState<HabitScheduleType>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [weeklyTarget, setWeeklyTarget] = useState(3);
  const [intervalDays, setIntervalDays] = useState(2);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingHabit) {
      setTitle(editingHabit.title);
      setDescription(editingHabit.description);
      setXpReward(editingHabit.xpReward);
      setAttribute(editingHabit.attribute);
      setAttrManuallySet(true);
      setScheduleType(editingHabit.scheduleType);
      setWeekdays(editingHabit.weekdays);
      setWeeklyTarget(editingHabit.weeklyTarget || 3);
      setIntervalDays(editingHabit.intervalDays || 2);
    } else {
      setTitle('');
      setDescription('');
      setXpReward(15);
      setAttribute('character');
      setAttrManuallySet(false);
      setScheduleType('daily');
      setWeekdays([1, 2, 3, 4, 5]);
      setWeeklyTarget(3);
      setIntervalDays(2);
    }
    setError('');
  }, [isOpen, editingHabit]);

  if (!isOpen) return null;

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (suggestEnabled && !attrManuallySet) {
      const hint = suggestAttributeForTitle(val);
      if (hint) setAttribute(hint);
    }
  };

  const toggleWeekday = (dayIdx: number) => {
    setWeekdays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort()
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Enter a habit name.');
      return;
    }
    if (scheduleType === 'weekdays' && weekdays.length === 0) {
      setError('Select at least one weekday.');
      return;
    }
    onSave({
      id: editingHabit?.id,
      title: trimmed,
      description: description.trim(),
      xpReward: Math.max(5, Math.min(200, Math.round(xpReward || 15))),
      attribute,
      scheduleType,
      weekdays: scheduleType === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : weekdays,
      weeklyTarget: Math.max(1, Math.min(7, weeklyTarget)),
      intervalDays: Math.max(2, Math.min(30, intervalDays)),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4">
      <div className="rpg-panel w-full sm:max-w-lg max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[var(--rpg-ink)] bg-[var(--rpg-surface)] shrink-0">
          <h2 className="font-display text-lg font-extrabold text-[var(--rpg-accent-hi)]">
            {editingHabit ? 'Edit Habit' : 'New Habit'}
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
              Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g., 30 min workout"
              maxLength={80}
              className="w-full min-h-[44px] rpg-panel-inner px-3 py-2 text-base sm:text-sm text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)]/60 focus:outline-none focus:border-[var(--rpg-accent)]"
            />
          </div>

          <div>
            <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short reminder..."
              maxLength={140}
              className="w-full min-h-[44px] rpg-panel-inner px-3 py-2 text-base sm:text-sm text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)]/60 focus:outline-none focus:border-[var(--rpg-accent)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-display font-bold text-[var(--rpg-muted)]">
                XP Reward
              </label>
              <span className="font-pixel text-xs font-bold text-[var(--rpg-gold-hi)] font-mono-num">
                +{xpReward}XP
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {[10, 15, 25, 40].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setXpReward(val)}
                  className={`min-h-[40px] font-pixel text-[11px] font-mono-num border-2 ${
                    xpReward === val
                      ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                      : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                  }`}
                >
                  {val} XP
                </button>
              ))}
            </div>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={Math.min(100, xpReward)}
              onChange={(e) => setXpReward(Number(e.target.value))}
              className="w-full accent-[var(--rpg-accent)]"
            />
          </div>

          <div>
            <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
              Related Attribute
            </label>
            <select
              value={attribute}
              onChange={(e) => {
                setAttribute(e.target.value as AttributeKey);
                setAttrManuallySet(true);
              }}
              className="w-full min-h-[44px] rpg-panel-inner px-3 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-accent)]"
            >
              {ATTRIBUTE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {ATTRIBUTE_META[key].label} — {ATTRIBUTE_META[key].description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
              Schedule
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekdays', label: 'Weekdays' },
                  { id: 'weekly_target', label: 'Weekly Goal' },
                  { id: 'interval', label: 'Custom Days' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScheduleType(opt.id)}
                  className={`min-h-[42px] text-xs font-display font-bold border-2 ${
                    scheduleType === opt.id
                      ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                      : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {scheduleType === 'weekdays' && (
              <div className="grid grid-cols-7 gap-1.5 mt-3">
                {WEEKDAY_SHORT.map((label, idx) => {
                  const selected = weekdays.includes(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleWeekday(idx)}
                      className={`min-h-[44px] text-xs font-display font-bold border-2 ${
                        selected
                          ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e] shadow-[2px_2px_0_var(--rpg-ink)]'
                          : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                      }`}
                    >
                      {label.slice(0, 2)}
                    </button>
                  );
                })}
              </div>
            )}

            {scheduleType === 'weekly_target' && (
              <div className="mt-3 rpg-panel-inner p-3 flex items-center justify-between gap-3">
                <span className="text-xs text-[var(--rpg-text)]">Times per week:</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setWeeklyTarget(n)}
                      className={`w-9 h-9 font-mono-num text-xs border-2 ${
                        weeklyTarget === n
                          ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e] font-bold shadow-[2px_2px_0_var(--rpg-ink)]'
                          : 'bg-[var(--rpg-surface)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                      }`}
                    >
                      {n}x
                    </button>
                  ))}
                </div>
              </div>
            )}

            {scheduleType === 'interval' && (
              <div className="mt-3 rpg-panel-inner p-3 flex items-center justify-between gap-3">
                <span className="text-xs text-[var(--rpg-text)]">Repeat every:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={intervalDays}
                    onChange={(e) => setIntervalDays(Number(e.target.value))}
                    className="w-20 min-h-[42px] bg-[var(--rpg-bg)] border-2 border-[var(--rpg-border)] px-2.5 font-mono-num text-base sm:text-sm text-[var(--rpg-text)]"
                  />
                  <span className="text-xs text-[var(--rpg-muted)]">days</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="button" onClick={onClose} className="rpg-btn flex-1">
              Cancel
            </button>
            <button type="submit" className="rpg-btn rpg-btn-primary flex-1">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
