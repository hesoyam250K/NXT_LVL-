import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Download, Edit2, Settings } from 'lucide-react';
import {
  ActivityLog,
  ArchetypeId,
  CharacterProfile,
  Gender,
} from '../types/rpg';
import {
  ACHIEVEMENTS,
  ARCHETYPES,
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  calculateLevelState,
  calculateStreaks,
  getAttributeLevelState,
  RANK_TIERS,
} from '../utils/progression';
import { PixelAvatar, PixelIcon } from '../components/PixelSprites';
import { ComicStar, HandUnderline } from '../components/ComicAccents';
import { CustomSelect } from '../components/CustomSelect';

interface CharacterViewProps {
  profile: CharacterProfile;
  activityLogs: ActivityLog[];
  onUpdateName: (name: string) => void;
  onSelectGender: (gender: Gender) => void;
  onSelectArchetype: (archetype: ArchetypeId) => void;
  onSelectTitle: (title: string) => void;
  onOpenSettings: () => void;
  onOpenCard: () => void;
}

export const CharacterView: React.FC<CharacterViewProps> = ({
  profile,
  activityLogs,
  onUpdateName,
  onSelectGender,
  onSelectArchetype,
  onSelectTitle,
  onOpenSettings,
  onOpenCard,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);

  // Progressive disclosure toggles
  const [showCustomize, setShowCustomize] = useState(false);
  const [showBadges, setShowBadges] = useState(false);
  const [showRanks, setShowRanks] = useState(false);

  const levelState = calculateLevelState(profile.totalXp);
  const { longestStreak } = calculateStreaks(activityLogs);
  const bestDayXp = activityLogs.reduce((max, a) => Math.max(max, a.xpEarned), 0);
  const currentArch = ARCHETYPES.find((a) => a.id === profile.archetype) || ARCHETYPES[0];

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

  const unlockedAchCount = Object.keys(profile.unlockedAchievements).length;

  return (
    <div className="space-y-4">
      {/* Quick Access Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onOpenSettings} className="rpg-btn w-full">
          <Settings className="w-4 h-4 text-[var(--rpg-accent-hi)]" />
          <span>Settings &amp; Theme</span>
        </button>
        <button type="button" onClick={onOpenCard} className="rpg-btn rpg-btn-gold w-full">
          <Download className="w-4 h-4" />
          <span>Export Card</span>
        </button>
      </div>

      {/* Character Identity Plate */}
      <section className="notebook-entry p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="border-2 border-[var(--rpg-ink)] shadow-[3px_3px_0_var(--rpg-ink)] bg-[var(--rpg-panel-inner)] p-1 shrink-0">
            <PixelAvatar archetype={profile.archetype} gender={profile.gender} size={72} />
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

            <p className="text-xs font-semibold mt-0.5" style={{ color: currentArch.color }}>
              {currentArch.name}
              <span className="text-[var(--rpg-muted)] font-normal"> · {profile.activeTitle}</span>
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold" style={{ color: levelState.rank.color }}>
                {levelState.rank.name}
              </span>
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

      {/* Six Core RPG Attributes */}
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

      {/* Collapsible Customize Look & Archetype */}
      <section className="notebook-entry p-4 space-y-3">
        <button
          type="button"
          onClick={() => setShowCustomize((v) => !v)}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left"
          aria-expanded={showCustomize}
        >
          <div>
            <h2 className="font-display text-base font-extrabold text-[var(--rpg-text)]">
              Customize Look &amp; Archetype
            </h2>
            <p className="text-xs text-[var(--rpg-muted)] capitalize">
              {profile.gender} · {currentArch.name} (visual only)
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--rpg-muted)] shrink-0">
            <span>{showCustomize ? 'Hide' : 'Change'}</span>
            {showCustomize ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showCustomize && (
          <div className="space-y-3 pt-3 border-t-2 border-[var(--rpg-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[var(--rpg-muted)]">
                Visual style only — no stat or XP bonuses.
              </p>
              <div className="flex gap-1.5">
                {(['male', 'female'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onSelectGender(g)}
                    className={`min-h-[40px] px-3 text-xs font-display font-bold border-2 capitalize transition-colors ${
                      profile.gender === g
                        ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                        : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ARCHETYPES.map((arch) => {
                const selected = profile.archetype === arch.id;
                return (
                  <button
                    key={arch.id}
                    type="button"
                    onClick={() => onSelectArchetype(arch.id)}
                    className={`min-h-[58px] p-2.5 border-2 text-left transition-colors ${
                      selected
                        ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] shadow-[2px_2px_0_var(--rpg-ink)]'
                        : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] hover:border-[var(--rpg-border-hi)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-display font-bold text-sm" style={{ color: arch.color }}>
                        {arch.name}
                      </p>
                      {selected && <ComicStar size={12} color="var(--rpg-accent)" />}
                    </div>
                    <p className="text-[11px] text-[var(--rpg-muted)] truncate mt-0.5">
                      {arch.identity}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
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
              Current rank: <strong style={{ color: levelState.rank.color }}>{levelState.rank.name}</strong> (Lv. {levelState.rank.minLevel}–{levelState.rank.maxLevel})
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
