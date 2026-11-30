import React, { useEffect, useState } from 'react';
import { ArchetypeId, Gender } from '../types/rpg';
import { getCharacterById } from '../utils/characters';

interface AvatarProps {
  archetype: ArchetypeId;
  gender: Gender;
  size?: number;
  fill?: boolean;
  className?: string;
}

/**
 * Displays the official extracted character portrait for the selected
 * archetype & gender while preserving crisp pixel art and square proportions.
 */
export const PixelAvatar: React.FC<AvatarProps> = ({
  archetype,
  gender,
  size = 64,
  fill = false,
  className = '',
}) => {
  const character = getCharacterById(archetype, gender);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [character.image]);

  const wrapperClass = fill
    ? `relative w-full aspect-square overflow-hidden bg-[var(--rpg-panel-inner)] ${className}`
    : `relative shrink-0 overflow-hidden bg-[var(--rpg-panel-inner)] ${className}`;

  const inlineDimensions = fill ? undefined : { width: size, height: size };

  if (failed) {
    return (
      <div
        className={`${wrapperClass} flex items-center justify-center font-display font-extrabold text-sm text-[var(--rpg-text)]`}
        style={inlineDimensions}
        role="img"
        aria-label={`${character.name} (${character.gender}) portrait`}
      >
        {character.name.replace('THE ', '').slice(0, 2)}
      </div>
    );
  }

  return (
    <div className={wrapperClass} style={inlineDimensions}>
      <img
        src={character.image}
        alt={`${character.name} (${character.gender}) portrait`}
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center pixel-art block select-none"
      />
    </div>
  );
};

export const PixelIcon: React.FC<{
  name: 'sword' | 'scroll' | 'flame' | 'trophy' | 'crown' | 'shield' | 'star' | 'gem' | 'lock' | 'check';
  size?: number;
  color?: string;
  className?: string;
}> = ({ name, size = 20, color, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {name === 'sword' && (
        <>
          <rect x="11" y="1" width="4" height="4" fill="#090a0f" />
          <rect x="11" y="2" width="3" height="3" fill={color || '#efeae0'} />
          <rect x="9" y="4" width="3" height="3" fill={color || '#efeae0'} />
          <rect x="7" y="6" width="3" height="3" fill="#989fb2" />
          <rect x="4" y="8" width="4" height="2" fill="#d4a64a" />
          <rect x="6" y="10" width="2" height="2" fill="#d4a64a" />
          <rect x="2" y="11" width="3" height="3" fill="#10b981" />
        </>
      )}
      {name === 'scroll' && (
        <>
          <rect x="2" y="1" width="12" height="14" fill="#090a0f" />
          <rect x="3" y="2" width="10" height="2" fill="#d4a64a" />
          <rect x="4" y="4" width="8" height="8" fill={color || '#efeae0'} />
          <rect x="5" y="6" width="6" height="1" fill="#2f3545" />
          <rect x="5" y="8" width="5" height="1" fill="#2f3545" />
          <rect x="5" y="10" width="4" height="1" fill="#2f3545" />
          <rect x="3" y="12" width="10" height="2" fill="#926b22" />
        </>
      )}
      {name === 'flame' && (
        <>
          <rect x="7" y="1" width="2" height="2" fill="#f3c969" />
          <rect x="6" y="3" width="4" height="2" fill={color || '#d4a64a'} />
          <rect x="4" y="5" width="8" height="4" fill="#e05252" />
          <rect x="6" y="6" width="4" height="4" fill="#d4a64a" />
          <rect x="7" y="8" width="2" height="3" fill="#f3c969" />
          <rect x="5" y="9" width="6" height="4" fill="#e05252" />
          <rect x="6" y="13" width="4" height="1" fill="#991b1b" />
        </>
      )}
      {name === 'trophy' && (
        <>
          <rect x="4" y="2" width="8" height="5" fill={color || '#d4a64a'} />
          <rect x="2" y="3" width="2" height="3" fill="#926b22" />
          <rect x="12" y="3" width="2" height="3" fill="#926b22" />
          <rect x="5" y="7" width="6" height="2" fill={color || '#d4a64a'} />
          <rect x="7" y="9" width="2" height="3" fill="#926b22" />
          <rect x="5" y="12" width="6" height="2" fill="#f3c969" />
        </>
      )}
      {name === 'crown' && (
        <>
          <rect x="2" y="4" width="2" height="6" fill={color || '#d4a64a'} />
          <rect x="7" y="3" width="2" height="7" fill="#f3c969" />
          <rect x="12" y="4" width="2" height="6" fill={color || '#d4a64a'} />
          <rect x="4" y="7" width="8" height="4" fill={color || '#d4a64a'} />
          <rect x="2" y="11" width="12" height="2" fill="#926b22" />
          <rect x="7" y="8" width="2" height="2" fill="#10b981" />
        </>
      )}
      {name === 'shield' && (
        <>
          <rect x="3" y="2" width="10" height="6" fill={color || '#10b981'} />
          <rect x="4" y="8" width="8" height="3" fill={color || '#10b981'} />
          <rect x="6" y="11" width="4" height="2" fill={color || '#10b981'} />
          <rect x="7" y="13" width="2" height="1" fill={color || '#10b981'} />
          <rect x="7" y="4" width="2" height="6" fill="#efeae0" />
          <rect x="5" y="6" width="6" height="2" fill="#efeae0" />
        </>
      )}
      {name === 'star' && (
        <>
          <rect x="7" y="1" width="2" height="13" fill={color || '#d4a64a'} />
          <rect x="2" y="5" width="12" height="3" fill={color || '#d4a64a'} />
          <rect x="5" y="4" width="6" height="7" fill="#f3c969" />
          <rect x="4" y="10" width="3" height="3" fill={color || '#d4a64a'} />
          <rect x="9" y="10" width="3" height="3" fill={color || '#d4a64a'} />
        </>
      )}
      {name === 'gem' && (
        <>
          <rect x="5" y="2" width="6" height="2" fill="#c4b5fd" />
          <rect x="3" y="4" width="10" height="3" fill={color || '#8b5cf6'} />
          <rect x="4" y="7" width="8" height="3" fill={color || '#8b5cf6'} />
          <rect x="6" y="10" width="4" height="2" fill="#5b21b6" />
          <rect x="7" y="12" width="2" height="2" fill="#4c1d95" />
        </>
      )}
      {name === 'lock' && (
        <>
          <rect x="5" y="2" width="6" height="2" fill="#64748b" />
          <rect x="4" y="4" width="2" height="3" fill="#64748b" />
          <rect x="10" y="4" width="2" height="3" fill="#64748b" />
          <rect x="3" y="7" width="10" height="7" fill="#475569" />
          <rect x="7" y="9" width="2" height="3" fill="#090a0f" />
        </>
      )}
      {name === 'check' && (
        <>
          <rect x="11" y="4" width="2" height="2" fill={color || '#34d399'} />
          <rect x="9" y="6" width="2" height="2" fill={color || '#34d399'} />
          <rect x="7" y="8" width="2" height="2" fill={color || '#34d399'} />
          <rect x="5" y="10" width="2" height="2" fill={color || '#34d399'} />
          <rect x="3" y="8" width="2" height="2" fill={color || '#34d399'} />
        </>
      )}
    </svg>
  );
};
