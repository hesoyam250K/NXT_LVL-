import React, { useState } from 'react';
import { ArchetypeId, CharacterProfile, Gender } from '../types/rpg';
import { getCharacterById } from '../utils/characters';
import { ATTRIBUTE_META } from '../utils/progression';
import { BottomSheetModal } from './BottomSheetModal';
import { CharacterSelectorGrid } from './CharacterSelectorGrid';
import { PixelAvatar } from './PixelSprites';

interface CharacterMigrationModalProps {
  isOpen: boolean;
  profile: CharacterProfile;
  onConfirm: (gender: Gender, archetype: ArchetypeId) => void;
}

/**
 * Shown only for existing onboarded profiles whose saved gender was missing
 * during migration, preserving all XP, levels, quests, habits, and goals.
 */
export const CharacterMigrationModal: React.FC<CharacterMigrationModalProps> = ({
  isOpen,
  profile,
  onConfirm,
}) => {
  const [gender, setGender] = useState<Gender>(profile.gender || 'male');
  const [archetype, setArchetype] = useState<ArchetypeId>(profile.archetype);

  if (!isOpen) return null;

  const selected = getCharacterById(archetype, gender);
  const attr = ATTRIBUTE_META[selected.attribute];

  return (
    <BottomSheetModal
      isOpen={isOpen}
      onClose={() => onConfirm(gender, selected.id)}
      title="Select Your Character"
      titleAccentColor="var(--rpg-gold-hi)"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <p className="text-xs text-[var(--rpg-muted)] leading-relaxed">
          Choose your character portrait to finish updating <strong className="text-[var(--rpg-text)]">{profile.name}</strong>. All your XP, levels, attributes, quests, habits, and goals are safely preserved.
        </p>

        {/* Live Preview */}
        <div className="rpg-panel-inner p-3 flex items-center gap-3.5 border-2 border-[var(--rpg-border-hi)]">
          <div className="border-2 border-[var(--rpg-ink)] shadow-[2px_2px_0_var(--rpg-ink)] shrink-0">
            <PixelAvatar archetype={selected.id} gender={gender} size={64} />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-extrabold text-[var(--rpg-text)] truncate">
              {selected.name}
            </p>
            <p className="text-xs text-[var(--rpg-muted)] capitalize">
              {gender} · <span style={{ color: attr.color }} className="font-semibold">{attr.label}</span>
            </p>
          </div>
        </div>

        <CharacterSelectorGrid
          gender={gender}
          archetype={selected.id}
          onChange={(nextGender, nextArch) => {
            setGender(nextGender);
            setArchetype(nextArch);
          }}
        />

        <button
          type="button"
          onClick={() => onConfirm(gender, selected.id)}
          className="rpg-btn rpg-btn-primary w-full"
        >
          Confirm Character
        </button>
      </div>
    </BottomSheetModal>
  );
};
