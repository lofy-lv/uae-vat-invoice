export const APP_NAME = 'TrueFils';

const VARIANTS = {
  color: { tile: 'fill-logo', glyph: 'fill-white' },
  light: { tile: 'fill-white', glyph: 'fill-primary' },
};

/** The TrueFils mark: a "T" with an amber dot on a rounded tile. Use `light` on coloured backgrounds. */
export default function Logo({ variant = 'color', className = 'size-9' }) {
  const { tile, glyph } = VARIANTS[variant];
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect width="48" height="48" rx="11" className={tile} />
      <rect x="9.7" y="10.8" width="28.6" height="7.2" rx="1.4" className={glyph} />
      <rect x="16.9" y="15" width="7.2" height="22.5" rx="1.4" className={glyph} />
      <circle cx="32.6" cy="27.7" r="4.9" fill="#fbbf24" />
    </svg>
  );
}
