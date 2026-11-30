import React from 'react';
import { BestiaryCreature, BESTIARY_TIER_MAP } from '../utils/bestiaryData';

interface CreatureSpriteProps {
  creature: BestiaryCreature;
  size?: number;
  defeated?: boolean;
  locked?: boolean;
  justDefeated?: boolean;
  showFrame?: boolean;
  showTierGlow?: boolean;
  className?: string;
}

export const CreatureSprite: React.FC<CreatureSpriteProps> = ({
  creature,
  size = 64,
  defeated = false,
  locked = false,
  justDefeated = false,
  showFrame = true,
  showTierGlow = false,
  className = '',
}) => {
  const tierMeta = BESTIARY_TIER_MAP[creature.tier];

  return (
    <div
      style={{
        width: size,
        height: size,
        borderColor: showTierGlow && !locked && !defeated ? tierMeta.color : undefined,
      }}
      className={`relative shrink-0 flex items-center justify-center overflow-hidden select-none ${
        showFrame
          ? 'bg-[var(--rpg-panel-inner)] border-2 border-[var(--rpg-ink)] shadow-[2px_2px_0_var(--rpg-ink)] p-1'
          : ''
      } ${justDefeated ? 'animate-creature-defeat' : ''} ${className}`}
    >
      <img
        src={creature.image}
        alt={locked ? 'Undiscovered creature' : creature.name}
        width={size}
        height={size}
        draggable={false}
        loading="lazy"
        className={`w-full h-full object-contain pixel-art select-none transition-all duration-200 ${
          locked
            ? 'brightness-0 opacity-35'
            : defeated
            ? 'grayscale-[35%] opacity-55'
            : ''
        }`}
      />

      {defeated && !locked && (
        <span
          aria-hidden="true"
          className="absolute bottom-0.5 right-0.5 px-1 py-px bg-[var(--rpg-ink)]/90 border border-[var(--rpg-accent)] font-pixel text-[8px] leading-none text-[var(--rpg-accent-hi)] tracking-tight"
        >
          SLAIN
        </span>
      )}
    </div>
  );
};
