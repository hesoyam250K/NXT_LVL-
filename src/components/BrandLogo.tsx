import React from 'react';

export const BRAND_LOGO_SRC = '/nxt-lvl-logo.jpg';

interface BrandLogoProps {
  size?: number;
  alt?: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 24,
  alt = 'NXT LVL',
  className = '',
}) => {
  return (
    <img
      src={BRAND_LOGO_SRC}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      className={`shrink-0 object-contain aspect-square select-none block ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
