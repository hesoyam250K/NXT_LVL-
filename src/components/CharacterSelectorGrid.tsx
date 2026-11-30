import React from 'react';
import { Check } from 'lucide-react';
import { ArchetypeId, Gender } from '../types/rpg';
import { getCharactersByGender, getCounterpartForGender } from '../utils/characters';
import { ATTRIBUTE_META } from '../utils/progression';
import { PixelAvatar } from './PixelSprites';

interface CharacterSelectorGridProps {
  gender: Gender;
  archetype: ArchetypeId;
  onChange: (gender: Gender, archetype: ArchetypeId) => void;
  showGenderToggle?: boolean;
}

export const CharacterSelectorGrid: React.FC<CharacterSelectorGridProps> = ({
  gender,
  archetype,
  onChange,
  showGenderToggle = true,
}) => {
  const characters = getCharactersByGender(gender);

  const handleGenderChange = (nextGender: Gender) => {
    if (nextGender === gender) return;
    const matched = getCounterpartForGender(archetype, nextGender);
    onChange(nextGender, matched.id);
  };

  return (
    <div className="space-y-3">
      {showGenderToggle && (
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Character gender">
          {(['male', 'female'] as Gender[]).map((g) => {
            const active = gender === g;
            return (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleGenderChange(g)}
                className={`min-h-[44px] px-3 text-sm font-display font-bold border-2 capitalize transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                    : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)] hover:border-[var(--rpg-border-hi)]'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {characters.map((char) => {
          const selected = archetype === char.id;
          const attr = ATTRIBUTE_META[char.attribute];

          return (
            <button
              key={char.id}
              type="button"
              onClick={() => onChange(gender, char.id)}
              aria-pressed={selected}
              className={`group relative flex flex-col text-left border-2 transition-all cursor-pointer overflow-hidden ${
                selected
                  ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] shadow-[3px_3px_0_var(--rpg-ink)] -translate-y-0.5'
                  : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] hover:border-[var(--rpg-border-hi)]'
              }`}
            >
              {/* Artwork Frame — crisp square, main focus */}
              <div className="relative w-full border-b-2 border-[var(--rpg-ink)]">
                <PixelAvatar archetype={char.id} gender={char.gender} fill />
                {selected && (
                  <span
                    className="absolute top-1.5 right-1.5 w-6 h-6 bg-[var(--rpg-accent)] border-2 border-[var(--rpg-ink)] text-[#08120e] flex items-center justify-center shadow-[1px_1px_0_var(--rpg-ink)]"
                    aria-label="Selected"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
              </div>

              {/* Archetype Name & Associated Attribute */}
              <div className="p-2.5 space-y-0.5">
                <p
                  className="font-display text-xs sm:text-[13px] font-extrabold leading-tight truncate"
                  style={{ color: selected ? 'var(--rpg-text)' : char.color }}
                >
                  {char.name}
                </p>
                <p className="text-[11px] font-semibold" style={{ color: attr.color }}>
                  {attr.label}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
