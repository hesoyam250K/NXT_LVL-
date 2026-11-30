import React, { useEffect, useState } from 'react';
import { BarChart3, BookOpen, Check, ChevronDown, ChevronUp, Download, Edit2 } from 'lucide-react';
import {
  ActivityLog,
  ArchetypeId,
  CharacterProfile,
  Gender,
} from '../types/rpg';
import {
  getCharacterById,
  getCounterpartForGender,
} from '../utils/characters';
import {
  ACHIEVEMENTS,
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  calculateLevelState,
  calculateStreaks,
  getAttributeLevelState,
  RANK_TIERS,
} from '../utils/progression';
import { PixelAvatar, PixelIcon } from '../components/PixelSprites';
import { ComicArrow, ComicStar, HandUnderline } from '../components/ComicAccents';
import { CustomSelect } from '../components/CustomSelect';
import { CharacterSelectorGrid } from '../components/CharacterSelectorGrid';

interface CharacterViewProps {
  profile: CharacterProfile;
  activityLogs: ActivityLog[];
  bestiaryDiscoveredCount: number;
  bestiaryTotalDefeats: number;
  onUpdateName: (name: string) => void;
  onUpdateCharacter: (gender: Gender, archetype: ArchetypeId) => void;
  onSelectTitle: (title: string) => void;
  onOpenStats: () => void;
  onOpenBestiary: () => void;
  onOpenCard: () => void;
}

export const CharacterView: React.FC<CharacterViewProps> = ({
  profile,
  activityLogs,
  bestiaryDiscoveredCount,
  bestiaryTotalDefeats,
  onUpdateName,
  onUpdateCharacter,
  onSelectTitle,
  onOpenStats,
  onOpenBestiary,
  onOpenCard,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);

  // Draft selection state for previewing before saving
  const [draftGender, setDraftGender] = useState<Gender>(profile.gender);
  const [draftArchetype, setDraftArchetype] = useState<ArchetypeId>(profile.archetype);
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Progressive disclosure toggles
  const [showCustomize, setShowCustomize] = useState(true);
  const [showBadges, setShowBadges] = useState(false);
  const [showRanks, setShowRanks] = useState(false);

  useEffect(() => {
    setDraftGender(profile.gender);
    setDraftArchetype(profile.archetype);
  }, [profile.gender, profile.archetype]);

  const currentChar = getCharacterById(profile.archetype, profile.gender);
  const currentAttr = ATTRIBUTE_META[currentChar.attribute];

  const previewChar = getCharacterById(draftArchetype, draftGender);
  const previewAttr = ATTRIBUTE_META[previewChar.attribute];
  const hasCharacterChanges =
    draftGender !== profile.gender || previewChar.id !== currentChar.id;

  const levelState = calculateLevelState(profile.totalXp);
  const { longestStreak } = calculateStreaks(activityLogs);
  const bestDayXp = activityLogs.reduce((max, a) => Math.max(max, a.xpEarned), 0);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed) {
      onUpdateName(trimmed);
    } else {
      setNameInput(profile.name);
    }
    setEditingName(false);
  };

  const handleSaveCharacterSelection = () => {
    const resolved = getCounterpartForGender(previewChar.id, draftGender);
    onUpdateCharacter(draftGender, resolved.id);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2200);
  };

  const unlockedAchCount = Object.keys(profile.unlockedAchievements).length;

  return (
    <div className="space-y-4">
      {/* Quick Access Actions: Statistics | Export Card */}
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onOpenStats} className="rpg-btn w-full">
          <BarChart3 className="w-4 h-4 text-[var(--rpg-accent-hi)]" />
          <span>Statistics</span>
        </button>
        <button type="button" onClick={onOpenCard} className="rpg-btn rpg-btn-gold w-full">
          <Download className="w-4 h-4" />
          <span>Export Card</span>
        </button>
      </div>

      {/* The Bestiary Entry Card */}
      <button
        type="button"
        onClick={onOpenBestiary}
        className="w-full rpg-panel-gold rpg-interactive px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rpg-panel-inner border-2 border-[var(--rpg-gold)] flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-[var(--rpg-gold-hi)]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-base font-extrabold text-[var(--rpg-text)] truncate">
                Monster Codex
              </h2>
              <span className="font-pixel text-[10px] px-1.5 py-0.5 bg-[var(--rpg-panel-inner)] border border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] font-mono-num">
                {bestiaryDiscoveredCount}/30
              </span>
            </div>
            <p className="text-xs text-[var(--rpg-muted)] truncate font-mono-num">
              {bestiaryDiscoveredCount} creatures discovered · {bestiaryTotalDefeats} total defeats
            </p>
          </div>
        </div>
        <ComicArrow size={15} color="var(--rpg-gold)" className="shrink-0" />
      </button>

      {/* Character Identity Plate */}
      <section className="notebook-entry p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="border-2 border-[var(--rpg-ink)] shadow-[3px_3px_0_var(--rpg-ink)] bg-[var(--rpg-panel-inner)] shrink-0">
            <PixelAvatar archetype={currentChar.id} gender={profile.gender} size={76} />
          </div>

          <div className="min-w-0 flex-1">
            {editingName ? (
              <form onSubmit={handleSaveName} className="flex items-center gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={24}
                  autoFocus
                  className="min-h-[42px] w-full max-w-[190px] rpg-panel-inner px-2.5 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-accent)]"
                />
                <button
                  type="submit"
                  className="min-h-[42px] min-w-[42px] rpg-btn rpg-btn-primary px-2 shrink-0"
                  aria-label="Save name"
                >
                  <Check className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 min-w-0">
                  <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[var(--rpg-text)] truncate">
                    {profile.name}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(profile.name);
                      setEditingName(true);
                    }}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-accent-hi)] shrink-0"
                    aria-label="Edit character name"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rpg-panel-inner px-2 py-1 border-[var(--rpg-gold)] shrink-0">
                  <span className="font-pixel text-[11px] sm:text-xs text-[var(--rpg-gold-hi)] font-mono-num">
                    LV.{levelState.level}
                  </span>
                </div>
              </div>
            )}

            <p className="text-xs font-bold mt-0.5 truncate" style={{ color: currentChar.color }}>
              {currentChar.name}
              <span className="text-[var(--rpg-muted)] font-normal capitalize">
                {' '}· {profile.gender} ·{' '}
              </span>
              <span style={{ color: currentAttr.color }}>{currentAttr.label}</span>
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-semibold" style={{ color: levelState.rank.color }}>
                {levelState.rank.name}
              </span>
              <span className="text-[var(--rpg-muted)]" aria-hidden="true">·</span>
              <span className="text-[var(--rpg-muted)]">{profile.activeTitle}</span>
              <span className="text-[var(--rpg-muted)]" aria-hidden="true">·</span>
              <span className="font-mono-num text-[var(--rpg-muted)]">
                {profile.totalXp.toLocaleString()} XP
              </span>
            </div>
          </div>
        </div>

        {/* Single EXP Bar */}
        <div>
          <div className="flex items-center justify-between text-xs font-mono-num text-[var(--rpg-muted)] mb-1">
            <span className="font-pixel text-[10px] text-[var(--rpg-accent-hi)]">LEVEL EXP</span>
            <span>
              {levelState.isMaxLevel
                ? 'MAX LEVEL (100)'
                : `${levelState.currentLevelXp} / ${levelState.nextLevelRequiredXp} XP (${levelState.progressPercent}%)`}
            </span>
          </div>
          <div className="rpg-bar-track h-3.5 w-full">
            <div
              className="h-full bg-[var(--rpg-accent)] rpg-bar-segments transition-[width] duration-300"
              style={{ width: `${levelState.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Active Title Selector */}
        <div className="pt-3 border-t-2 border-[var(--rpg-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="font-display text-sm font-bold text-[var(--rpg-muted)]">
            Active Title
          </span>
          <div className="w-full sm:w-64">
            <CustomSelect
              value={profile.activeTitle}
              onChange={(val) => onSelectTitle(val)}
              options={profile.unlockedTitles.map((t) => ({ value: t, label: t }))}
              accentColor="var(--rpg-gold)"
            />
          </div>
        </div>
      </section>

      {/* FIRST: Customize Look & Archetype (EXPLICITLY ABOVE Six Attributes) */}
      <section className="notebook-entry p-4 sm:p-5 space-y-3">
        <button
          type="button"
          onClick={() => setShowCustomize((v) => !v)}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
          aria-expanded={showCustomize}
        >
          <div>
            <h2 className="font-display text-lg font-extrabold text-[var(--rpg-text)]">
              Customize Look &amp; Archetype
            </h2>
            <p className="text-xs text-[var(--rpg-muted)] capitalize">
              {currentChar.name} · {profile.gender} · {currentAttr.label} (identity only)
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--rpg-muted)] shrink-0">
            <span>{showCustomize ? 'Hide' : 'Change'}</span>
            {showCustomize ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showCustomize && (
          <div className="space-y-4 pt-3 border-t-2 border-[var(--rpg-border)]">
            {/* Live Preview of Selected Character */}
            <div className="rpg-panel-inner p-3 flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--rpg-border-hi)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="border-2 border-[var(--rpg-ink)] shadow-[2px_2px_0_var(--rpg-ink)] shrink-0">
                  <PixelAvatar archetype={previewChar.id} gender={draftGender} size={64} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-[var(--rpg-muted)]">
                    {hasCharacterChanges ? 'Previewing new selection' : 'Current character'}
                  </p>
                  <p className="font-display text-sm sm:text-base font-extrabold text-[var(--rpg-text)] truncate">
                    {previewChar.name}
                  </p>
                  <p className="text-xs capitalize text-[var(--rpg-muted)]">
                    {draftGender} ·{' '}
                    <span className="font-semibold" style={{ color: previewAttr.color }}>
                      {previewAttr.label}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!hasCharacterChanges}
                onClick={handleSaveCharacterSelection}
                className={`rpg-btn shrink-0 ${
                  hasCharacterChanges ? 'rpg-btn-primary' : 'opacity-60 cursor-default'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{savedFeedback ? 'Saved' : hasCharacterChanges ? 'Save Character' : 'Selected'}</span>
              </button>
            </div>

            <CharacterSelectorGrid
              gender={draftGender}
              archetype={previewChar.id}
              onChange={(nextGender, nextArch) => {
                setSavedFeedback(false);
                setDraftGender(nextGender);
                setDraftArchetype(nextArch);
              }}
            />

            <p className="text-[11px] text-[var(--rpg-muted)]">
              Changing your character look or archetype updates your portrait everywhere without resetting any XP, attributes, achievements, or quests.
            </p>
          </div>
        )}
      </section>

      {/* SECOND: Six Core RPG Attributes (EXPLICITLY BELOW Customize Look & Archetype) */}
      <section className="notebook-entry p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="font-display text-lg font-extrabold text-[var(--rpg-text)]">
            6 Attributes
          </h2>
          <HandUnderline color="var(--rpg-secondary)" className="w-24" />
          <p className="text-xs text-[var(--rpg-muted)] mt-1">
            Earn points from quests &amp; habits. Every 10 points raises an attribute level.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ATTRIBUTE_KEYS.map((key) => {
            const meta = ATTRIBUTE_META[key];
            const points = profile.attributes[key] || 0;
            const attrState = getAttributeLevelState(points);

            return (
              <div
                key={key}
                className="rpg-panel-inner border-2 border-[var(--rpg-border-hi)] shadow-[2px_2px_0_var(--rpg-ink)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-sm" style={{ color: meta.color }}>
                      {meta.label}
                    </span>
                    <span className="font-pixel text-[10px] px-1.5 py-0.5 bg-[var(--rpg-surface)] border border-[var(--rpg-border)] text-[var(--rpg-text)]">
                      LV.{attrState.attrLevel}
                    </span>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-[var(--rpg-text)]">
                    {points} pts
                  </span>
                </div>

                <div className="rpg-bar-track h-3 w-full">
                  <div
                    className="h-full rpg-bar-segments transition-[width] duration-300"
                    style={{ width: `${attrState.percent}%`, backgroundColor: meta.color }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--rpg-muted)]">
                  <span>{meta.description}</span>
                  <span className="font-mono-num shrink-0 font-semibold">
                    {attrState.inLevelPoints}/10
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Collapsible Badges & Records */}
      <section className="notebook-entry p-4 space-y-3">
        <button
          type="button"
          onClick={() => setShowBadges((v) => !v)}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
          aria-expanded={showBadges}
        >
          <div>
            <div className="flex items-center gap-2">
              <ComicStar size={14} color="var(--rpg-gold)" />
              <h2 className="font-display text-base font-extrabold text-[var(--rpg-gold-hi)]">
                Badges &amp; Milestones
              </h2>
            </div>
            <p className="text-xs text-[var(--rpg-muted)] font-mono-num mt-0.5">
              {unlockedAchCount}/{ACHIEVEMENTS.length} earned · Best streak {longestStreak}d
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--rpg-muted)] shrink-0">
            <span>{showBadges ? 'Hide' : 'View'}</span>
            {showBadges ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showBadges && (
          <div className="space-y-3 pt-3 border-t-2 border-[var(--rpg-border)]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rpg-panel-inner p-3">
                <p className="text-[var(--rpg-muted)]">Longest Streak</p>
                <p className="mt-1 font-mono-num text-base font-bold text-[var(--rpg-danger)]">
                  {longestStreak} days
                </p>
              </div>
              <div className="rpg-panel-inner p-3">
                <p className="text-[var(--rpg-muted)]">Best Day XP</p>
                <p className="mt-1 font-mono-num text-base font-bold text-[var(--rpg-gold-hi)]">
                  +{bestDayXp} XP
                </p>
              </div>
              <div className="rpg-panel-inner p-3">
                <p className="text-[var(--rpg-muted)]">Quests Done</p>
                <p className="mt-1 font-mono-num text-base font-bold text-[var(--rpg-text)]">
                  {profile.totalMissionsCompleted}
                </p>
              </div>
              <div className="rpg-panel-inner p-3">
                <p className="text-[var(--rpg-muted)]">Goals Reached</p>
                <p className="mt-1 font-mono-num text-base font-bold text-[var(--rpg-accent-hi)]">
                  {profile.totalGoalsCompleted}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = Boolean(profile.unlockedAchievements[ach.id]);
                return (
                  <div
                    key={ach.id}
                    className={`p-2.5 border-2 flex items-center gap-2 ${
                      unlocked
                        ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] shadow-[2px_2px_0_var(--rpg-ink)]'
                        : 'bg-[var(--rpg-bg)] border-[var(--rpg-border)] opacity-55'
                    }`}
                  >
                    <PixelIcon
                      name={unlocked ? ach.icon : 'lock'}
                      size={18}
                      color={unlocked ? ach.accent : undefined}
                    />
                    <span className="text-[11px] font-semibold truncate text-[var(--rpg-text)]">
                      {ach.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Collapsible Rank Ladder */}
      <section className="notebook-entry p-4 space-y-3">
        <button
          type="button"
          onClick={() => setShowRanks((v) => !v)}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
          aria-expanded={showRanks}
        >
          <div>
            <h2 className="font-display text-base font-extrabold text-[var(--rpg-secondary-hi)]">
              Rank Ladder
            </h2>
            <p className="text-xs text-[var(--rpg-muted)]">
              Current rank:{' '}
              <strong style={{ color: levelState.rank.color }}>{levelState.rank.name}</strong> (Lv.{' '}
              {levelState.rank.minLevel}–{levelState.rank.maxLevel})
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--rpg-muted)] shrink-0">
            <span>{showRanks ? 'Hide' : 'View'}</span>
            {showRanks ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showRanks && (
          <ul className="space-y-2 pt-3 border-t-2 border-[var(--rpg-border)]">
            {RANK_TIERS.map((tier) => {
              const unlocked = levelState.level >= tier.minLevel;
              const isCurrent = levelState.rank.name === tier.name;
              return (
                <li
                  key={tier.name}
                  className={`px-3 py-2 border-2 flex items-center justify-between text-xs ${
                    isCurrent
                      ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] shadow-[2px_2px_0_var(--rpg-ink)]'
                      : unlocked
                      ? 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)]'
                      : 'bg-[var(--rpg-bg)] border-[var(--rpg-border)] opacity-55'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-pixel text-[10px] text-[var(--rpg-muted)] w-6">
                      {tier.badgeText}
                    </span>
                    <span className="font-display font-bold text-sm" style={{ color: tier.color }}>
                      {tier.name}
                    </span>
                    {isCurrent && <ComicStar size={12} color="var(--rpg-accent)" />}
                  </div>
                  <span className="font-mono-num text-[var(--rpg-muted)]">
                    Lv. {tier.minLevel}–{tier.maxLevel}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
