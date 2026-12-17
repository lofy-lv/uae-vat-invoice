import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import IconButton from './IconButton.jsx';

/** Right-hand drawer. The content fills the height and scrolls itself, so it can pin a footer. */
export default function SidePanel({ open, onClose, title, children }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  // A portal keeps the panel out of any surrounding <form> (e.g. adding a customer from the
  // invoice form); forms must not be nested in the DOM.
  return createPortal(
    <div className="fixed inset-0 z-40">
      <button
        type="button"
        aria-label="Close panel"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 transition-opacity starting:opacity-0 dark:bg-black/60"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute inset-y-0 right-0 flex w-full max-w-[30rem] flex-col border-l bg-surface shadow-drawer transition starting:translate-x-8 starting:opacity-0"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b px-6">
          <h2 id={titleId} className="text-title-lg">
            {title}
          </h2>
          <IconButton icon={X} label="Close panel" onClick={onClose} className="-mr-2" />
        </div>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
