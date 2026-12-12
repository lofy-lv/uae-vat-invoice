import { AlertTriangle } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import Button from './Button.jsx';
import Spinner from './Spinner.jsx';

export function LoadingState({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-400">
      <Spinner label={label} />
      <span aria-hidden="true">{label}…</span>
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Could not load this page' }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-xl border border-red-900/60 bg-red-950/30 px-6 py-10 text-center"
    >
      <AlertTriangle aria-hidden="true" className="size-6 text-red-400" />
      <div>
        <p className="font-medium text-slate-100">{title}</p>
        <p className="mt-1 text-sm text-slate-400">{getErrorMessage(error)}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-800 px-6 py-14 text-center">
      {Icon && <Icon aria-hidden="true" className="size-8 text-slate-500" />}
      <div>
        <p className="font-medium text-slate-100">{title}</p>
        {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}
