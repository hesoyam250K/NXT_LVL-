import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ArchetypeId, Gender } from '../types/rpg';
import { ARCHETYPES, ATTRIBUTE_META } from '../utils/progression';
import { PixelAvatar, PixelIcon } from '../components/PixelSprites';
import { ComicStar, HandUnderline, InkDivider } from '../components/ComicAccents';

interface OnboardingViewProps {
  onComplete: (data: { name: string; gender: Gender; archetype: ArchetypeId }) => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ onComplete }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [archetype, setArchetype] = useState<ArchetypeId>('sentinel');
  const [error, setError] = useState('');

  const selectedArch = ARCHETYPES.find((a) => a.id === archetype)!;

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a name for your character.');
      return;
    }
    onComplete({ name: trimmed, gender, archetype });
  };

  return (
    <div className="min-h-dvh bg-[var(--rpg-bg)] text-[var(--rpg-text)] flex items-center justify-center p-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
      <div className="w-full max-w-lg notebook-entry p-5 sm:p-7 space-y-5 animate-level-pop">
        {/* Journal Title Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="rpg-panel-inner p-1.5">
              <PixelIcon name="sword" size={20} />
            </div>
            <div>
              <span className="font-display text-lg font-extrabold text-[var(--rpg-accent-hi)] tracking-tight">
                NXT LVL
              </span>
              <span className="ml-2 font-pixel text-[10px] text-[var(--rpg-muted)]">
                JOURNAL
              </span>
            </div>
          </div>
          <span className="font-pixel text-xs text-[var(--rpg-gold)]">
            STEP {step}/2
          </span>
        </div>

        <InkDivider />

        {step === 1 ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--rpg-text)] leading-tight">
                Your life is your greatest game.
              </h1>
              <HandUnderline />
              <p className="pt-1 text-sm text-[var(--rpg-muted)] leading-relaxed">
                Turn real-life tasks, habits, and goals into XP. Grow six personal attributes, build streaks, and level up inside your own illustrated RPG notebook.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rpg-panel-inner p-3.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  <ComicStar size={12} color="var(--rpg-accent)" />
                  <p className="font-display font-bold text-sm text-[var(--rpg-accent-hi)]">
                    Quests
                  </p>
                </div>
                <p className="text-xs text-[var(--rpg-muted)]">
                  Complete daily, side, and main missions for XP.
                </p>
              </div>
              <div className="rpg-panel-inner p-3.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  <ComicStar size={12} color="var(--rpg-secondary)" />
                  <p className="font-display font-bold text-sm text-[var(--rpg-secondary-hi)]">
                    Habits
                  </p>
                </div>
                <p className="text-xs text-[var(--rpg-muted)]">
                  Keep recurring routines alive and build streaks.
                </p>
              </div>
              <div className="rpg-panel-inner p-3.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  <ComicStar size={12} color="var(--rpg-gold)" />
                  <p className="font-display font-bold text-sm text-[var(--rpg-gold-hi)]">
                    Growth
                  </p>
                </div>
                <p className="text-xs text-[var(--rpg-muted)]">
                  Level Mind, Body, Soul, Heart, Character, and Social.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="rpg-btn rpg-btn-primary w-full"
            >
              <span>Create Character</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleFinish} className="space-y-4">
            <div className="flex items-center gap-4 rpg-panel-inner p-3.5">
              <div className="border-2 border-[var(--rpg-ink)] shadow-[3px_3px_0_var(--rpg-ink)] shrink-0">
                <PixelAvatar archetype={archetype} gender={gender} size={76} />
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold text-[var(--rpg-text)] truncate">
                  {name.trim() || 'Your Character'}
                </p>
                <p className="text-xs font-semibold mt-0.5" style={{ color: selectedArch.color }}>
                  {selectedArch.name} · {selectedArch.identity}
                </p>
                <p className="text-[11px] text-[var(--rpg-muted)] mt-1">
                  Identity choice only — no stat bonuses.
                </p>
              </div>
            </div>

            {error && (
              <div className="rpg-panel-inner border-[var(--rpg-danger)] px-3 py-2 text-xs text-[var(--rpg-danger)]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-pixel text-[var(--rpg-muted)] mb-1.5">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter name..."
                  maxLength={24}
                  autoFocus
                  className="w-full min-h-[44px] rpg-panel-inner px-3 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-accent)]"
                />
              </div>

              <div>
                <label className="block text-xs font-pixel text-[var(--rpg-muted)] mb-1.5">
                  Style
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as Gender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`min-h-[44px] text-sm font-display font-bold border-2 capitalize ${
                        gender === g
                          ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                          : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-pixel text-[var(--rpg-muted)] mb-1.5">
                Archetype
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ARCHETYPES.map((arch) => {
                  const active = archetype === arch.id;
                  const attrLabel = ATTRIBUTE_META[arch.attribute].label;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => setArchetype(arch.id)}
                      className={`min-h-[58px] p-2.5 border-2 text-left transition-colors ${
                        active
                          ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] shadow-[2px_2px_0_var(--rpg-ink)]'
                          : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)]'
                      }`}
                    >
                      <p className="font-display font-bold text-sm" style={{ color: arch.color }}>
                        {arch.name}
                      </p>
                      <p className="text-[11px] text-[var(--rpg-muted)] truncate mt-0.5">
                        {attrLabel} · {arch.identity}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rpg-btn"
              >
                Back
              </button>
              <button type="submit" className="rpg-btn rpg-btn-primary flex-1">
                Start Adventure
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
