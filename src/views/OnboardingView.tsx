import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { ArchetypeId, Gender } from '../types/rpg';
import { getCharacterById, getCounterpartForGender } from '../utils/characters';
import { ATTRIBUTE_META } from '../utils/progression';
import { PixelAvatar, PixelIcon } from '../components/PixelSprites';
import { HandUnderline, InkDivider } from '../components/ComicAccents';
import { CharacterSelectorGrid } from '../components/CharacterSelectorGrid';

interface OnboardingViewProps {
  onComplete: (data: { name: string; gender: Gender; archetype: ArchetypeId }) => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [archetype, setArchetype] = useState<ArchetypeId>('warrior');
  const [error, setError] = useState('');

  const selectedChar = getCharacterById(archetype, gender);
  const selectedAttr = ATTRIBUTE_META[selectedChar.attribute];

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a name for your character.');
      return;
    }
    setError('');
    setStep(2);
  };

  const handleChooseGender = (nextGender: Gender) => {
    const matched = getCounterpartForGender(archetype, nextGender);
    setGender(nextGender);
    setArchetype(matched.id);
  };

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setStep(1);
      setError('Enter a name for your character.');
      return;
    }
    onComplete({ name: trimmed, gender, archetype: selectedChar.id });
  };

  return (
    <div className="min-h-dvh bg-[var(--rpg-bg)] text-[var(--rpg-text)] flex items-center justify-center p-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
      <div className="w-full max-w-xl notebook-entry p-5 sm:p-7 space-y-5 animate-level-pop">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="rpg-panel-inner p-1.5">
              <PixelIcon name="sword" size={20} />
            </div>
            <span className="font-display text-lg font-extrabold text-[var(--rpg-accent-hi)] tracking-tight">
              NXT LVL
            </span>
          </div>
          <span className="font-pixel text-xs text-[var(--rpg-gold)]">
            Step {step} of 3
          </span>
        </div>

        <InkDivider />

        {/* Step 1: Character Name */}
        {step === 1 && (
          <form onSubmit={handleStep1Next} className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--rpg-text)] leading-tight">
                Your life is your greatest game.
              </h1>
              <HandUnderline />
              <p className="pt-1 text-sm text-[var(--rpg-muted)] leading-relaxed">
                Turn daily tasks, habits, and goals into XP. Grow all six core attributes at your own pace—100% private and offline.
              </p>
            </div>

            {error && (
              <div className="rpg-panel-inner border-[var(--rpg-danger)] px-3 py-2 text-xs text-[var(--rpg-danger)]">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="onboarding-name"
                className="block text-xs font-pixel text-[var(--rpg-muted)] mb-1.5"
              >
                Character Name
              </label>
              <input
                id="onboarding-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="Enter your name..."
                maxLength={24}
                autoFocus
                className="w-full min-h-[46px] rpg-panel-inner px-3 text-base sm:text-sm text-[var(--rpg-text)] focus:outline-none focus:border-[var(--rpg-accent)]"
              />
            </div>

            <button type="submit" className="rpg-btn rpg-btn-primary w-full">
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Step 2: Select Gender */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
                Choose Your Gender
              </h2>
              <p className="text-xs text-[var(--rpg-muted)] mt-1">
                Each path offers six unique pixel portraits. Visual identity only—no stat differences.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'male' as Gender, label: 'Male', previewArch: 'warrior' as ArchetypeId },
                  { id: 'female' as Gender, label: 'Female', previewArch: 'huntress' as ArchetypeId },
                ]
              ).map((opt) => {
                const active = gender === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChooseGender(opt.id)}
                    className={`relative flex flex-col border-2 text-left transition-all cursor-pointer overflow-hidden ${
                      active
                        ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] shadow-[4px_4px_0_var(--rpg-ink)] -translate-y-0.5'
                        : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] hover:border-[var(--rpg-border-hi)]'
                    }`}
                  >
                    <div className="relative w-full border-b-2 border-[var(--rpg-ink)]">
                      <PixelAvatar archetype={opt.previewArch} gender={opt.id} fill />
                      {active && (
                        <span className="absolute top-2 right-2 w-6 h-6 bg-[var(--rpg-accent)] border-2 border-[var(--rpg-ink)] text-[#08120e] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="p-3 flex items-center justify-between">
                      <span className="font-display text-base font-extrabold text-[var(--rpg-text)]">
                        {opt.label}
                      </span>
                      <span className="text-[11px] text-[var(--rpg-muted)]">6 portraits</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(1)} className="rpg-btn">
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="rpg-btn rpg-btn-primary flex-1"
              >
                <span>Choose Archetype</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Select Archetype & Preview */}
        {step === 3 && (
          <form onSubmit={handleFinish} className="space-y-4">
            {/* Live Selected Character Preview */}
            <div className="rpg-panel-inner p-3.5 flex items-center gap-3.5 border-2 border-[var(--rpg-border-hi)]">
              <div className="border-2 border-[var(--rpg-ink)] shadow-[3px_3px_0_var(--rpg-ink)] shrink-0">
                <PixelAvatar archetype={selectedChar.id} gender={gender} size={76} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base sm:text-lg font-extrabold text-[var(--rpg-text)] truncate">
                  {name.trim()}
                </p>
                <p className="text-xs font-bold mt-0.5" style={{ color: selectedChar.color }}>
                  {selectedChar.name}
                </p>
                <p className="text-[11px] text-[var(--rpg-muted)] mt-0.5 capitalize">
                  {gender} ·{' '}
                  <span className="font-semibold" style={{ color: selectedAttr.color }}>
                    {selectedAttr.label}
                  </span>{' '}
                  · Identity only
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-pixel text-[var(--rpg-muted)] mb-2">
                Select Archetype
              </p>
              <CharacterSelectorGrid
                gender={gender}
                archetype={selectedChar.id}
                onChange={(nextGender, nextArch) => {
                  setGender(nextGender);
                  setArchetype(nextArch);
                }}
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setStep(2)} className="rpg-btn">
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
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
