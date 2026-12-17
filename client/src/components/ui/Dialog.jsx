import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import IconButton from './IconButton.jsx';

const TONES = {
  primary: 'bg-primary-soft text-on-primary-soft',
  danger: 'bg-danger-soft text-on-danger-soft',
};

/**
 * Centred modal frame: backdrop, icon, title, close button and Escape. Pass `as="form"` with
 * `onSubmit` when the dialog collects input. `onEscape` defaults to `onClose`.
 */
export default function Dialog({
  as: Tag = 'div',
  role = 'dialog',
  open,
  icon: Icon,
  tone = 'primary',
  title,
  isLoading = false,
  onClose,
  onEscape = onClose,
  children,
  ...props
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) onEscape();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isLoading, onEscape]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-slate-900/40 transition-opacity starting:opacity-0 dark:bg-black/60"
      />
      <Tag
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-full w-full max-w-lg overflow-y-auto rounded-lg border bg-surface p-6 shadow-modal transition starting:translate-y-2 starting:opacity-0"
        {...props}
      >
        <div className="mb-4 flex items-center gap-3">
          <span
            aria-hidden="true"
            className={`flex size-10 shrink-0 items-center justify-center rounded-full ${TONES[tone]}`}
          >
            <Icon className="size-5" />
          </span>
          <h2 id={titleId} className="min-w-0 flex-1 text-title-lg">
            {title}
          </h2>
          <IconButton icon={X} label="Close" onClick={onClose} disabled={isLoading} />
        </div>
        {children}
      </Tag>
    </div>,
    document.body,
  );
}
