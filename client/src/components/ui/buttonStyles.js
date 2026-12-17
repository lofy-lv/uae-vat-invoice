const base =
  'inline-flex items-center justify-center gap-2 rounded-md text-label-lg transition-colors disabled:cursor-not-allowed disabled:opacity-60';

const sizes = {
  md: 'min-h-10 px-4 py-2',
  sm: 'min-h-8 px-2.5 py-1',
};

const variants = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  secondary: 'border bg-field text-on-surface hover:bg-surface-raised dark:hover:bg-border',
  danger: 'bg-danger-solid text-white hover:bg-danger-solid/90',
  dangerOutline: 'border border-danger bg-field text-on-danger-soft hover:bg-danger-soft',
  dangerGhost: 'text-on-danger-soft hover:bg-danger-soft',
  ghost: 'text-muted hover:bg-surface-raised hover:text-on-surface',
  link: 'text-link hover:underline',
};

/** Shared by Button and LinkButton so links and buttons can never drift apart. */
export const buttonClass = ({ variant = 'primary', size = 'md', className = '' }) =>
  `${base} ${variant === 'link' ? '' : sizes[size]} ${variants[variant]} ${className}`;
