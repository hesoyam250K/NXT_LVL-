import {
  ArchetypeId,
  AttributeKey,
  CharacterProfile,
  Gender,
} from '../types/rpg';

export interface CharacterDefinition {
  id: ArchetypeId;
  name: string;
  gender: Gender;
  attribute: AttributeKey;
  image: string;
  color: string;
}

/**
 * Definitive 12-character NXT LVL roster.
 * Ordered strictly to match the two source portrait grids:
 *  - Female: Row 1 (Huntress, Sorceress, Assassin), Row 2 (Oracle, Valkyrie, Enchantress)
 *  - Male:   Row 1 (Warrior, Rogue, Scholar), Row 2 (Knight, Wanderer, Alchemist)
 */
export const CHARACTERS: CharacterDefinition[] = [
  // FEMALE ARCHETYPES
  {
    id: 'huntress',
    name: 'THE HUNTRESS',
    gender: 'female',
    attribute: 'character',
    image: '/avatars/huntress.png',
    color: '#d4a64a',
  },
  {
    id: 'sorceress',
    name: 'THE SORCERESS',
    gender: 'female',
    attribute: 'soul',
    image: '/avatars/sorceress.png',
    color: '#a78bfa',
  },
  {
    id: 'assassin',
    name: 'THE ASSASSIN',
    gender: 'female',
    attribute: 'heart',
    image: '/avatars/assassin.png',
    color: '#f472b6',
  },
  {
    id: 'oracle',
    name: 'THE ORACLE',
    gender: 'female',
    attribute: 'mind',
    image: '/avatars/oracle.png',
    color: '#60a5fa',
  },
  {
    id: 'valkyrie',
    name: 'THE VALKYRIE',
    gender: 'female',
    attribute: 'body',
    image: '/avatars/valkyrie.png',
    color: '#e05252',
  },
  {
    id: 'enchantress',
    name: 'THE ENCHANTRESS',
    gender: 'female',
    attribute: 'social',
    image: '/avatars/enchantress.png',
    color: '#34d399',
  },

  // MALE ARCHETYPES
  {
    id: 'warrior',
    name: 'THE WARRIOR',
    gender: 'male',
    attribute: 'body',
    image: '/avatars/warrior.png',
    color: '#e05252',
  },
  {
    id: 'rogue',
    name: 'THE ROGUE',
    gender: 'male',
    attribute: 'heart',
    image: '/avatars/rogue.png',
    color: '#f472b6',
  },
  {
    id: 'scholar',
    name: 'THE SCHOLAR',
    gender: 'male',
    attribute: 'mind',
    image: '/avatars/scholar.png',
    color: '#60a5fa',
  },
  {
    id: 'knight',
    name: 'THE KNIGHT',
    gender: 'male',
    attribute: 'character',
    image: '/avatars/knight.png',
    color: '#d4a64a',
  },
  {
    id: 'wanderer',
    name: 'THE WANDERER',
    gender: 'male',
    attribute: 'social',
    image: '/avatars/wanderer.png',
    color: '#34d399',
  },
  {
    id: 'alchemist',
    name: 'THE ALCHEMIST',
    gender: 'male',
    attribute: 'soul',
    image: '/avatars/alchemist.png',
    color: '#a78bfa',
  },
];

export const FEMALE_CHARACTERS: CharacterDefinition[] = CHARACTERS.filter(
  (c) => c.gender === 'female'
);

export const MALE_CHARACTERS: CharacterDefinition[] = CHARACTERS.filter(
  (c) => c.gender === 'male'
);

export function getCharactersByGender(gender: Gender): CharacterDefinition[] {
  return gender === 'female' ? FEMALE_CHARACTERS : MALE_CHARACTERS;
}

export const ARCHETYPE_IDS = new Set<string>(CHARACTERS.map((c) => c.id));

const LEGACY_ARCHETYPE_TO_ATTRIBUTE: Record<string, AttributeKey> = {
  sage: 'mind',
  vanguard: 'body',
  seeker: 'soul',
  warden: 'heart',
  sentinel: 'character',
  envoy: 'social',
};

export function getArchetypeForAttribute(
  attribute: AttributeKey,
  gender: Gender
): CharacterDefinition {
  return (
    CHARACTERS.find((c) => c.gender === gender && c.attribute === attribute) ||
    getCharactersByGender(gender)[0]
  );
}

export function getCounterpartForGender(
  currentArchetypeId: ArchetypeId,
  targetGender: Gender
): CharacterDefinition {
  const current = CHARACTERS.find((c) => c.id === currentArchetypeId);
  if (current) {
    return getArchetypeForAttribute(current.attribute, targetGender);
  }
  return getCharactersByGender(targetGender)[0];
}

export function getCharacterById(
  archetypeId: string | undefined,
  gender?: Gender
): CharacterDefinition {
  if (archetypeId) {
    const exact = CHARACTERS.find((c) => c.id === archetypeId);
    if (exact) {
      if (!gender || exact.gender === gender) {
        return exact;
      }
      return getArchetypeForAttribute(exact.attribute, gender);
    }
    const legacyAttr = LEGACY_ARCHETYPE_TO_ATTRIBUTE[archetypeId];
    if (legacyAttr) {
      return getArchetypeForAttribute(legacyAttr, gender || 'male');
    }
  }
  return getCharactersByGender(gender || 'male')[0];
}

export function isValidGender(value: unknown): value is Gender {
  return value === 'male' || value === 'female';
}

/**
 * Safely migrates legacy archetype IDs (sage, vanguard, seeker, warden, sentinel, envoy)
 * to the new 12-character roster while never guessing missing gender for onboarded users.
 */
export function resolveMigratedIdentity(raw: Partial<CharacterProfile>): {
  gender: Gender;
  archetype: ArchetypeId;
  needsCharacterSelection: boolean;
} {
  const hasValidGender = isValidGender(raw.gender);
  const rawArch = typeof raw.archetype === 'string' ? raw.archetype : '';
  const isAlreadyNeedsSelection = Boolean(raw.needsCharacterSelection);

  if (!hasValidGender) {
    // Gender is missing on an existing onboarded account — preserve all user data
    // and prompt for explicit character selection instead of guessing.
    const legacyAttr = LEGACY_ARCHETYPE_TO_ATTRIBUTE[rawArch];
    const matchedNew = CHARACTERS.find((c) => c.id === rawArch);
    const fallbackGender: Gender = matchedNew ? matchedNew.gender : 'male';
    const fallbackArch: ArchetypeId = matchedNew
      ? matchedNew.id
      : legacyAttr
      ? getArchetypeForAttribute(legacyAttr, fallbackGender).id
      : 'warrior';

    return {
      gender: fallbackGender,
      archetype: fallbackArch,
      needsCharacterSelection: Boolean(raw.onboarded),
    };
  }

  const gender: Gender = raw.gender as Gender;

  // Already one of the 12 new archetypes
  const direct = CHARACTERS.find((c) => c.id === rawArch);
  if (direct) {
    const resolved =
      direct.gender === gender
        ? direct.id
        : getArchetypeForAttribute(direct.attribute, gender).id;
    return {
      gender,
      archetype: resolved,
      needsCharacterSelection: isAlreadyNeedsSelection,
    };
  }

  // Legacy 6 archetypes -> attribute -> new male/female counterpart
  const legacyAttr = LEGACY_ARCHETYPE_TO_ATTRIBUTE[rawArch];
  if (legacyAttr) {
    return {
      gender,
      archetype: getArchetypeForAttribute(legacyAttr, gender).id,
      needsCharacterSelection: isAlreadyNeedsSelection,
    };
  }

  // Unknown archetype string on onboarded user -> prompt cleanly
  return {
    gender,
    archetype: getCharactersByGender(gender)[0].id,
    needsCharacterSelection: Boolean(raw.onboarded),
  };
}
