import { useId } from 'react';

/** An on/off switch that is still a native checkbox, so `register` and labels work as usual. */
export default function Switch({ label, hint, className = '', ...props }) {
  const id = useId();
  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <div>
        <label htmlFor={id} className="text-label-lg">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-body-sm text-muted">
            {hint}
          </p>
        )}
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-muted transition-colors before:absolute before:left-0.5 before:top-0.5 before:size-5 before:rounded-full before:bg-white before:transition-transform checked:bg-primary checked:before:translate-x-5"
        {...props}
      />
    </div>
  );
}
