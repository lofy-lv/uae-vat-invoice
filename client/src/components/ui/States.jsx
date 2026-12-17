import { TriangleAlert } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Spinner from './Spinner.jsx';

export function LoadingState({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-muted">
      <Spinner label={label} />
      <span aria-hidden="true">{label}…</span>
    </div>
  );
}

function StateCard({ icon: Icon, tone, title, description, action, ...props }) {
  return (
    <Card as="div" className="flex flex-col items-center px-6 py-10 text-center" {...props}>
      {Icon && (
        <span
          aria-hidden="true"
          className={`mb-4 flex size-16 items-center justify-center rounded-full ${tone}`}
        >
          <Icon className="size-7" />
        </span>
      )}
      <p className="text-title-md">{title}</p>
      {description && <p className="mt-1 max-w-sm text-body-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

export function ErrorState({ error, onRetry, title = 'Could not load this page' }) {
  return (
    <StateCard
      role="alert"
      icon={TriangleAlert}
      tone="bg-danger-soft text-on-danger-soft"
      title={title}
      description={getErrorMessage(error)}
      action={
        onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    />
  );
}

export function EmptyState(props) {
  return <StateCard tone="bg-primary-soft text-link" {...props} />;
}
