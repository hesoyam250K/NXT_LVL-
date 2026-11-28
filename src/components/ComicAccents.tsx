import React from 'react';

export const InkDivider: React.FC<{ className?: string; accent?: string }> = ({
  className = '',
  accent = 'var(--rpg-gold)',
}) => (
  <svg
    viewBox="0 0 320 14"
    fill="none"
    className={`w-full h-3.5 ${className}`}
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M2 7.5 C 48 5.8, 92 8.4, 146 7.1"
      stroke="var(--rpg-border-hi)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M174 7.2 C 226 8.3, 274 5.9, 318 7.4"
      stroke="var(--rpg-border-hi)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M160 2 L163.5 6.8 L160 12 L156.5 6.8 Z"
      fill={accent}
      stroke="var(--rpg-ink)"
      strokeWidth="1.5"
    />
  </svg>
);

export const HandUnderline: React.FC<{
  color?: string;
  className?: string;
}> = ({ color = 'var(--rpg-accent)', className = '' }) => (
  <svg
    viewBox="0 0 140 10"
    fill="none"
    className={`h-2.5 w-28 ${className}`}
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M2 6.5 Q 35 2.5, 70 5.8 T 138 4.8"
      stroke={color}
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const ComicStar: React.FC<{
  size?: number;
  color?: string;
  className?: string;
}> = ({ size = 14, color = 'var(--rpg-gold)', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M10 1.5 L12.3 7.6 L18.5 10 L12.3 12.4 L10 18.5 L7.7 12.4 L1.5 10 L7.7 7.6 Z"
      fill={color}
      stroke="var(--rpg-ink)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const ComicArrow: React.FC<{
  size?: number;
  color?: string;
  className?: string;
}> = ({ size = 16, color = 'var(--rpg-accent)', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M3 10.5 C7 9.5, 11 9.8, 15.5 10.2 M11.5 5.5 L16.5 10.2 L11.8 14.8"
      stroke={color}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
