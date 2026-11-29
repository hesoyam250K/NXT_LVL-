import React, { useEffect, useState } from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import {
  AttributeKey,
  Goal,
  Mission,
  MissionCategory,
  MissionDifficulty,
  SubMission,
} from '../types/rpg';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  CATEGORY_META,
  DIFFICULTY_META,
  DIFFICULTY_XP,
  MAIN_QUEST_BONUS_XP,
  suggestAttributeForTitle,
} from '../utils/progression';
import { BottomSheetModal } from './BottomSheetModal';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';

interface MissionModalProps {
  isOpen: boolean;
  editingMission: Mission | null;
  defaultCategory?: MissionCategory;
  goals: Goal[];
  suggestEnabled: boolean;
  onClose: () => void;
  onSave: (data: {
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
  }) => void;
}

export const MissionModal: React.FC<MissionModalProps> = ({
  isOpen,
  editingMission,
  defaultCategory = 'daily',
  goals,
  suggestEnabled,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MissionCategory>(defaultCategory);
  const [difficulty, setDifficulty] = useState<MissionDifficulty>('normal');
  const [xpReward, setXpReward] = useState<number>(25);
  const [customXpEdited, setCustomXpEdited] = useState(false);
  const [attribute, setAttribute] = useState<AttributeKey>('character');
  const [attrManuallySet, setAttrManuallySet] = useState(false);
  const [deadline, setDeadline] = useState('');
  const [goalId, setGoalId] = useState('');
  const [isPriority, setIsPriority] = useState(false);
  const [subMissions, setSubMissions] = useState<SubMission[]>([]);
  const [newSubTitle, setNewSubTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingMission) {
      setTitle(editingMission.title);
      setDescription(editingMission.description);
      setCategory(editingMission.category);
      setDifficulty(editingMission.difficulty);
      setXpReward(editingMission.xpReward);
      setCustomXpEdited(editingMission.xpReward !== DIFFICULTY_XP[editingMission.difficulty]);
      setAttribute(editingMission.attribute);
      setAttrManuallySet(true);
      setDeadline(editingMission.deadline || '');
      setGoalId(editingMission.goalId || '');
      setIsPriority(Boolean(editingMission.isPriority));
      setSubMissions(editingMission.subMissions || []);
    } else {
      setTitle('');
      setDescription('');
      setCategory(defaultCategory);
      setDifficulty('normal');
      setXpReward(DIFFICULTY_XP.normal);
      setCustomXpEdited(false);
      setAttribute('character');
      setAttrManuallySet(false);
      setDeadline('');
      setGoalId('');
      setIsPriority(false);
      setSubMissions([]);
    }
    setNewSubTitle('');
    setError('');
  }, [isOpen, editingMission, defaultCategory]);

  if (!isOpen) return null;

  const suggestedAttr = suggestEnabled ? suggestAttributeForTitle(title) : null;

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (suggestEnabled && !attrManuallySet) {
      const hint = suggestAttributeForTitle(val);
      if (hint) setAttribute(hint);
    }
  };

  const handleDifficultyChange = (diff: MissionDifficulty) => {
    setDifficulty(diff);
    if (!customXpEdited) {
      setXpReward(DIFFICULTY_XP[diff]);
    }
  };

  const handleAddSub = () => {
    const trimmed = newSubTitle.trim();
    if (!trimmed) return;
    setSubMissions((prev) => [
      ...prev,
      {
        id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: trimmed,
        completed: false,
      },
    ]);
    setNewSubTitle('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Enter a mission title.');
      return;
    }
    const safeXp = Math.max(5, Math.min(500, Math.round(xpReward || DIFFICULTY_XP[difficulty])));
    onSave({
      id: editingMission?.id,
      title: trimmed,
      description: description.trim(),
      category,
      difficulty,
      xpReward: safeXp,
      attribute,
      deadline: deadline || undefined,
      goalId: goalId || undefined,
      isPriority,
      subMissions: category === 'main' ? subMissions : [],
    });
    onClose();
  };

  const activeGoals = goals.filter((g) => g.status === 'active' || g.id === goalId);

  const attributeOptions = ATTRIBUTE_KEYS.map((key) => ({
    value: key,
    label: ATTRIBUTE_META[key].label,
    description: ATTRIBUTE_META[key].description,
    color: ATTRIBUTE_META[key].color,
  }));

  const goalOptions = [
    { value: '', label: 'No linked goal' },
    ...activeGoals.map((g) => ({
      value: g.id,
      label: g.title,
      description: g.category,
    })),
  ];

  return (
    <BottomSheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={editingMission ? 'Edit Mission' : 'New Mission'}
      titleAccentColor="var(--rpg-accent-hi)"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rpg-panel-inner border-[var(--rpg-danger)] px-3 py-2 text-xs text-[var(--rpg-danger)]">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="e.g., Read 20 pages or Run 5km"
            maxLength={80}
            className="w-full min-h-[44px] rpg-panel-inner px-3 py-2 text-base sm:text-sm text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)]/60 focus:outline-none focus:border-[var(--rpg-accent)]"
          />
        </div>

        <div>
          <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
            Description (Optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short notes..."
            rows={2}
            maxLength={240}
            className="w-full rpg-panel-inner px-3 py-2 text-base sm:text-sm text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)]/60 focus:outline-none focus:border-[var(--rpg-accent)]"
          />
        </div>

        <div>
          <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
            Quest Category
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['main', 'side', 'daily'] as MissionCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[44px] px-2 text-xs font-display font-bold border-2 transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                    : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                }`}
              >
                {CATEGORY_META[cat].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-display font-bold text-[var(--rpg-muted)]">
              Difficulty &amp; XP
            </label>
            <span className="text-[11px] text-[var(--rpg-muted)]">
              Editable reward
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 mb-2.5">
            {(['easy', 'normal', 'hard', 'epic'] as MissionDifficulty[]).map((diff) => {
              const meta = DIFFICULTY_META[diff];
              const active = difficulty === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => handleDifficultyChange(diff)}
                  className={`min-h-[44px] px-1.5 py-1 text-xs border-2 flex flex-col items-center justify-center cursor-pointer ${
                    active
                      ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] shadow-[2px_2px_0_var(--rpg-ink)]'
                      : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)]'
                  }`}
                >
                  <span className="font-display font-bold text-xs" style={{ color: meta.color }}>
                    {meta.label}
                  </span>
                  <span className="font-pixel text-[10px] font-mono-num text-[var(--rpg-muted)]">
                    {DIFFICULTY_XP[diff]}XP
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-[var(--rpg-muted)] shrink-0">Custom XP:</label>
            <input
              type="number"
              min={5}
              max={500}
              step={5}
              value={xpReward}
              onChange={(e) => {
                setCustomXpEdited(true);
                setXpReward(Number(e.target.value));
              }}
              className="w-24 min-h-[42px] rpg-panel-inner px-2.5 font-mono-num text-base sm:text-sm text-[var(--rpg-gold-hi)] focus:outline-none focus:border-[var(--rpg-gold)]"
            />
            {customXpEdited && (
              <button
                type="button"
                onClick={() => {
                  setCustomXpEdited(false);
                  setXpReward(DIFFICULTY_XP[difficulty]);
                }}
                className="text-xs text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] underline cursor-pointer"
              >
                Reset default
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-display font-bold text-[var(--rpg-muted)]">
                Attribute
              </label>
              {suggestedAttr && suggestedAttr !== attribute && (
                <button
                  type="button"
                  onClick={() => {
                    setAttribute(suggestedAttr);
                    setAttrManuallySet(true);
                  }}
                  className="text-[11px] text-[var(--rpg-accent-hi)] underline cursor-pointer"
                >
                  Use {ATTRIBUTE_META[suggestedAttr].label}?
                </button>
              )}
            </div>
            <CustomSelect
              value={attribute}
              onChange={(val) => {
                setAttribute(val as AttributeKey);
                setAttrManuallySet(true);
              }}
              options={attributeOptions}
            />
          </div>

          <div>
            <CustomDatePicker
              label="Deadline (Optional)"
              value={deadline}
              onChange={(val) => setDeadline(val)}
              placeholder="Pick deadline..."
            />
          </div>
        </div>

        {activeGoals.length > 0 && (
          <div>
            <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
              Link to Goal (Optional)
            </label>
            <CustomSelect
              value={goalId}
              onChange={(val) => setGoalId(val)}
              options={goalOptions}
              placeholder="No linked goal"
              accentColor="var(--rpg-secondary)"
            />
          </div>
        )}

        <div>
          <button
            type="button"
            role="switch"
            aria-checked={isPriority}
            onClick={() => setIsPriority((prev) => !prev)}
            className={`w-full min-h-[44px] px-3 py-2 border-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
              isPriority
                ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] shadow-[2px_2px_0_var(--rpg-ink)]'
                : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Star
                className={`w-4 h-4 shrink-0 ${
                  isPriority ? 'text-[var(--rpg-gold-hi)] fill-[var(--rpg-gold)]' : 'text-[var(--rpg-muted)]'
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs font-display font-bold text-[var(--rpg-text)]">
                  Pin as Priority Quest
                </p>
                <p className="text-[11px] text-[var(--rpg-muted)] truncate">
                  Spotlight this mission in your Top 3 on Home
                </p>
              </div>
            </div>
            <span
              className={`font-pixel text-[10px] shrink-0 ${
                isPriority ? 'text-[var(--rpg-gold-hi)]' : 'text-[var(--rpg-muted)]'
              }`}
            >
              {isPriority ? 'PINNED' : 'OFF'}
            </span>
          </button>
        </div>

        {category === 'main' && (
          <div className="rpg-panel-inner p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--rpg-secondary-hi)]">
                Sub-Missions (+{MAIN_QUEST_BONUS_XP} Bonus XP)
              </span>
              <span className="text-xs font-mono-num text-[var(--rpg-muted)]">
                {subMissions.length} steps
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSubTitle}
                onChange={(e) => setNewSubTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSub();
                  }
                }}
                placeholder="Add step..."
                className="flex-1 min-w-0 min-h-[44px] bg-[var(--rpg-bg)] border-2 border-[var(--rpg-border)] px-3 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-secondary)]"
              />
              <button
                type="button"
                onClick={handleAddSub}
                className="rpg-btn px-3"
                aria-label="Add sub-mission"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {subMissions.length > 0 && (
              <ul className="space-y-1.5 max-h-32 overflow-y-auto">
                {subMissions.map((sub, idx) => (
                  <li
                    key={sub.id}
                    className="flex items-center justify-between gap-2 bg-[var(--rpg-surface)] border border-[var(--rpg-border)] px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate text-[var(--rpg-text)]">
                      {idx + 1}. {sub.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSubMissions((prev) => prev.filter((s) => s.id !== sub.id))
                      }
                      className="p-1 text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] cursor-pointer"
                      aria-label="Remove sub-mission"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button type="button" onClick={onClose} className="rpg-btn flex-1">
            Cancel
          </button>
          <button type="submit" className="rpg-btn rpg-btn-primary flex-1">
            Save
          </button>
        </div>
      </form>
    </BottomSheetModal>
  );
};
