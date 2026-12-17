import { ChevronDown } from 'lucide-react';
import { fieldClass } from './fieldStyles.js';

export default function Select({ className = 'pl-4 pr-9', children, ...props }) {
  return (
    <div className="relative">
      <select className={`${fieldClass} h-10 appearance-none ${className}`} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
      />
    </div>
  );
}
