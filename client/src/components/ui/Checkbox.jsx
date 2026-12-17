import { useId } from 'react';

export default function Checkbox({ label, hint, className = '', ...props }) {
  const id = useId();
  return (
    <div className={`flex items-start gap-2 ${className}`}>
      <input
        id={id}
        type="checkbox"
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 size-4 shrink-0 accent-primary"
        {...props}
      />
      <div>
        <label htmlFor={id} className="text-label-lg">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="mt-0.5 text-body-sm text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
