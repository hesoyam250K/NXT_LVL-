import React, { useMemo } from 'react';
import { ArchetypeId, Gender } from '../types/rpg';

interface AvatarProps {
  archetype: ArchetypeId;
  gender: Gender;
  size?: number;
  className?: string;
}

/**
 * 32x32 32-bit RPG Portrait Renderer.
 * Legend:
 *  . = transparent/bg
 *  o = dark ink outline (#090a0f)
 *  h = hair highlight, H = hair mid, d = hair shadow
 *  s = skin highlight, S = skin mid, k = skin shadow
 *  w = eye sclera (#f4f1ea), e = eye iris/pupil
 *  a = primary armor/robe mid, A = primary highlight, z = primary shadow
 *  c = cloak/secondary mid, C = cloak highlight, x = cloak shadow
 *  g = gold/trim highlight, G = gold/trim shadow
 *  p = prop/emblem accent
 */

const MALE_BASE: string[] = [
  '................................',
  '................................',
  '................................',
  '..........oooooooooooo..........',
  '........oohhhhhhhhhhhhoo........',
  '.......ohhhHHHHHHHHHHHHho.......',
  '......ohHSSSSSSSSSSSSSSdho......',
  '.....ohHssssssssssssssssddo.....',
  '.....ohHssSSSSSSssSSSSSSddo.....',
  '.....oHdsddddSSssSSddddssdo.....',
  '.....oHdsSSwessSSssewSSssdo.....',
  '.....okdsSSwessSSssewSSssko.....',
  '......okSSSSSSSkkSSSSSSSko......',
  '......okSSSSSSSkkSSSSSSSko......',
  '.......okSSSSSSSSSSSSSSko.......',
  '.......okkSSSkkkkkkSSSko........',
  '........okkSSddddddSSko.........',
  '.........ookkSSSSSSkko..........',
  '..........ooSSkkkkSSoo..........',
  '........ooAAooooooooAAoo........',
  '......oCCAAggAAAAAAggAACCoo.....',
  '.....oCCCAAaGGGGGGGGaAACCCCo....',
  '....oCCCccAaAAAAAAAAaAccCCCCo...',
  '....oCCxxcAaaAAAAAAaaAcxxCCCo...',
  '...oCCxxccAaaaAAAAaaaAccxxCCCo..',
  '...oCxxxccZaaaAAAAaaaZccxxxCCo..',
  '..oCCxxxccZZaaAAAAaaZZccxxxCCCo.',
  '..oCCxxxccZZZaaaaaaZZZccxxxCCCo.',
  '..oCxxxxccZZZZaaaaZZZZccxxxxCCo.',
  '..oCxxxxccZZZZZZZZZZZZccxxxxCCo.',
  '..ooooooooooooooooooooooooooooo.',
  '................................',
];

const FEMALE_BASE: string[] = [
  '................................',
  '................................',
  '................................',
  '..........oooooooooooo..........',
  '........oohhhhhhhhhhhhoo........',
  '.......ohhhHHHHHHHHHHHHho.......',
  '......ohHhhSSSSSSSSSShhHho......',
  '.....ohHhhsssssssssssshhHho.....',
  '.....ohHhsssssssssssssshhHo.....',
  '.....oHdhdddSSSssSSSdddhddo.....',
  '.....oHdhsSwessSSssewSshddo.....',
  '.....oHdhSSwessSSssewSShddo.....',
  '.....oHdkSSSSSSkkSSSSSSkddo.....',
  '.....oHdkSSSSSSkkSSSSSSkddo.....',
  '.....oHdokSSSSSSSSSSSSkoddo.....',
  '.....oHdookSSkkkkkkSSkooddo.....',
  '.....oHd.ookSddddddSkookddo.....',
  '.....oHo..ookkSSSSkkookddo......',
  '.....oo....ooSSkkSSoo..oo.......',
  '.........ooAAggAAggAAoo.........',
  '.......ooCCAAaAGGGGaAACCoo......',
  '......oCCCAAaaaAAaaaAACCCCo.....',
  '.....oCCCccAaaaAAaaaAccCCCCo....',
  '....oCCCxxcAaaAAAAaaAcxxCCCo....',
  '....oCCxxxccZaaAAaaZccxxxCCCo...',
  '...oCCxxxxccZZaaaaZZccxxxxCCCo..',
  '...oCxxxxxccZZZaaZZZccxxxxxCCo..',
  '..oCCxxxxxccZZZZZZZZccxxxxxCCCo.',
  '..oCxxxxxxccZZZZZZZZccxxxxxxCCo.',
  '..oCxxxxxxccZZZZZZZZccxxxxxxCCo.',
  '..ooooooooooooooooooooooooooooo.',
  '................................',
];

type PaletteMap = Record<string, string>;

const ARCHETYPE_PALETTES: Record<
  ArchetypeId,
  {
    bg: string;
    bgDot: string;
    h: string;
    H: string;
    d: string;
    a: string;
    A: string;
    z: string;
    Z: string;
    c: string;
    C: string;
    x: string;
    g: string;
    G: string;
    e: string;
    p: string;
  }
> = {
  sage: {
    bg: '#121828',
    bgDot: '#1c2640',
    h: '#e2e8f0',
    H: '#94a3b8',
    d: '#475569',
    a: '#2563eb',
    A: '#60a5fa',
    z: '#1d4ed8',
    Z: '#1e3a8a',
    c: '#5b21b6',
    C: '#7c3aed',
    x: '#3b0764',
    g: '#f3c969',
    G: '#b48222',
    e: '#38bdf8',
    p: '#93c5fd',
  },
  vanguard: {
    bg: '#211418',
    bgDot: '#331d24',
    h: '#92400e',
    H: '#5c2808',
    d: '#2f1404',
    a: '#64748b',
    A: '#cbd5e1',
    z: '#475569',
    Z: '#334155',
    c: '#b91c1c',
    C: '#ef4444',
    x: '#7f1d1d',
    g: '#f3c969',
    G: '#a16207',
    e: '#b45309',
    p: '#e5e7eb',
  },
  seeker: {
    bg: '#171426',
    bgDot: '#26203f',
    h: '#818cf8',
    H: '#4f46e5',
    d: '#312e81',
    a: '#6d28d9',
    A: '#a78bfa',
    z: '#5b21b6',
    Z: '#3b0764',
    c: '#1f2937',
    C: '#374151',
    x: '#111827',
    g: '#34d399',
    G: '#059669',
    e: '#10b981',
    p: '#34d399',
  },
  warden: {
    bg: '#1b131e',
    bgDot: '#2d1e33',
    h: '#d97706',
    H: '#9a3412',
    d: '#581c0c',
    a: '#059669',
    A: '#34d399',
    z: '#047857',
    Z: '#065f46',
    c: '#9d174d',
    C: '#db2777',
    x: '#500724',
    g: '#f472b6',
    G: '#be185d',
    e: '#10b981',
    p: '#f472b6',
  },
  sentinel: {
    bg: '#17181d',
    bgDot: '#262933',
    h: '#475569',
    H: '#1e293b',
    d: '#0f172a',
    a: '#64748b',
    A: '#e2e8f0',
    z: '#475569',
    Z: '#1e293b',
    c: '#78350f',
    C: '#b45309',
    x: '#451a03',
    g: '#f3c969',
    G: '#b48222',
    e: '#34d399',
    p: '#d4a64a',
  },
  envoy: {
    bg: '#101d19',
    bgDot: '#193029',
    h: '#f59e0b',
    H: '#b45309',
    d: '#78350f',
    a: '#059669',
    A: '#34d399',
    z: '#047857',
    Z: '#064e3b',
    c: '#1e3a8a',
    C: '#3b82f6',
    x: '#172554',
    g: '#f3c969',
    G: '#b48222',
    e: '#2563eb',
    p: '#f3c969',
  },
};

function applyArchetypeOverlay(
  base: string[],
  archetype: ArchetypeId,
  gender: Gender
): string[] {
  const rows = base.map((r) => r.split(''));
  const setPx = (x: number, y: number, ch: string) => {
    if (y >= 0 && y < 32 && x >= 0 && x < 32) {
      rows[y][x] = ch;
    }
  };

  if (archetype === 'sage') {
    // Pointed scholarly wizard hat brim + glowing staff crystal on right
    for (let x = 13; x <= 18; x++) setPx(x, 1, 'o');
    for (let x = 14; x <= 17; x++) setPx(x, 2, 'A');
    for (let x = 11; x <= 20; x++) setPx(x, 3, 'a');
    for (let x = 8; x <= 23; x++) setPx(x, 4, 'g');
    for (let x = 7; x <= 24; x++) setPx(x, 5, 'z');
    // Arcane staff on right
    for (let y = 13; y <= 30; y++) {
      setPx(28, y, 'o');
      setPx(29, y, 'G');
      setPx(30, y, 'o');
    }
    setPx(29, 9, 'o');
    setPx(28, 10, 'o');
    setPx(29, 10, 'p');
    setPx(30, 10, 'o');
    setPx(27, 11, 'o');
    setPx(28, 11, 'p');
    setPx(29, 11, 'w');
    setPx(30, 11, 'p');
    setPx(31, 11, 'o');
    setPx(28, 12, 'o');
    setPx(29, 12, 'p');
    setPx(30, 12, 'o');
  } else if (archetype === 'vanguard') {
    // Crimson headband / plumed brow crest + greatsword hilt over shoulder
    for (let x = 6; x <= 25; x++) {
      setPx(x, 7, 'c');
    }
    setPx(15, 6, 'g');
    setPx(16, 6, 'g');
    // Greatsword blade & hilt behind left shoulder
    for (let i = 0; i < 9; i++) {
      setPx(3 + i, 10 + i, 'o');
      setPx(4 + i, 10 + i, 'A');
      setPx(4 + i, 11 + i, 'p');
    }
    setPx(2, 9, 'o');
    setPx(3, 9, 'g');
    setPx(4, 9, 'o');
    // Heavy shoulder spikes
    setPx(3, 21, 'A');
    setPx(4, 20, 'A');
    setPx(28, 21, 'A');
    setPx(27, 20, 'A');
  } else if (archetype === 'seeker') {
    // Mystic traveler hood + emerald lantern amulet
    for (let x = 8; x <= 23; x++) setPx(x, 2, 'o');
    for (let x = 7; x <= 24; x++) {
      setPx(x, 3, 'a');
      setPx(x, 4, 'A');
    }
    for (let y = 5; y <= 15; y++) {
      setPx(4, y, 'o');
      setPx(5, y, 'z');
      setPx(26, y, 'z');
      setPx(27, y, 'o');
    }
    // Glowing soul gem at collar
    setPx(15, 21, 'o');
    setPx(16, 21, 'o');
    setPx(15, 22, 'p');
    setPx(16, 22, 'w');
    setPx(15, 23, 'p');
    setPx(16, 23, 'p');
  } else if (archetype === 'warden') {
    // Circlet + rose/emerald heart crest brooch
    for (let x = 8; x <= 23; x++) setPx(x, 5, 'g');
    setPx(15, 4, 'p');
    setPx(16, 4, 'p');
    setPx(15, 5, 'w');
    setPx(16, 5, 'p');
    setPx(15, 22, 'p');
    setPx(16, 22, 'p');
    setPx(15, 23, 'g');
    setPx(16, 23, 'g');
  } else if (archetype === 'sentinel') {
    // High collar paladin crest + shield rim on left
    for (let x = 14; x <= 17; x++) setPx(x, 3, 'g');
    for (let y = 18; y <= 30; y++) {
      setPx(1, y, 'o');
      setPx(2, y, 'A');
      setPx(3, y, 'g');
      setPx(4, y, 'a');
      setPx(5, y, 'o');
    }
    setPx(3, 23, 'p');
    setPx(3, 24, 'p');
  } else if (archetype === 'envoy') {
    // Feathered noble beret/cap + golden sash clasp
    for (let x = 19; x <= 24; x++) setPx(x, 2, 'o');
    for (let x = 20; x <= 25; x++) setPx(x, 3, 'p');
    setPx(24, 1, 'w');
    setPx(25, 2, 'p');
    // Diagonal golden sash
    for (let i = 0; i < 8; i++) {
      setPx(11 + i, 21 + i, 'g');
      setPx(12 + i, 21 + i, 'G');
    }
    if (gender === 'female') {
      setPx(15, 20, 'p');
      setPx(16, 20, 'p');
    }
  }

  return rows.map((r) => r.join(''));
}

export const PixelAvatar: React.FC<AvatarProps> = ({
  archetype,
  gender,
  size = 64,
  className = '',
}) => {
  const pal = ARCHETYPE_PALETTES[archetype];

  const rects = useMemo(() => {
    const base = gender === 'male' ? MALE_BASE : FEMALE_BASE;
    const grid = applyArchetypeOverlay(base, archetype, gender);

    const colorMap: PaletteMap = {
      o: '#090a0f',
      h: pal.h,
      H: pal.H,
      d: pal.d,
      s: '#f7d8b8',
      S: '#e5b88f',
      k: '#c38f67',
      w: '#f4f1ea',
      e: pal.e,
      a: pal.a,
      A: pal.A,
      z: pal.z,
      Z: pal.Z,
      c: pal.c,
      C: pal.C,
      x: pal.x,
      g: pal.g,
      G: pal.G,
      p: pal.p,
    };

    const output: { x: number; y: number; w: number; fill: string }[] = [];
    for (let y = 0; y < 32; y++) {
      const row = grid[y];
      let x = 0;
      while (x < 32) {
        const ch = row[x];
        const fill = colorMap[ch];
        if (!fill) {
          x++;
          continue;
        }
        let w = 1;
        while (x + w < 32 && row[x + w] === ch) {
          w++;
        }
        output.push({ x, y, w, fill });
        x += w;
      }
    }
    return output;
  }, [archetype, gender, pal]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className={className}
      aria-label={`${gender} ${archetype} character portrait`}
    >
      <rect width="32" height="32" fill={pal.bg} />
      {/* Subtle retro backdrop grid dots */}
      <rect x="4" y="4" width="1" height="1" fill={pal.bgDot} />
      <rect x="27" y="4" width="1" height="1" fill={pal.bgDot} />
      <rect x="4" y="27" width="1" height="1" fill={pal.bgDot} />
      <rect x="27" y="27" width="1" height="1" fill={pal.bgDot} />
      <rect x="0" y="0" width="32" height="1" fill="#090a0f" />
      <rect x="0" y="31" width="32" height="1" fill="#090a0f" />
      <rect x="0" y="0" width="1" height="32" fill="#090a0f" />
      <rect x="31" y="0" width="1" height="32" fill="#090a0f" />
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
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
