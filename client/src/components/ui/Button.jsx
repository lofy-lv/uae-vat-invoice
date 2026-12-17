import { LoaderCircle } from 'lucide-react';
import { buttonClass } from './buttonStyles.js';

export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  disabled,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonClass({ variant, size, className })}
      {...props}
    >
      {isLoading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
