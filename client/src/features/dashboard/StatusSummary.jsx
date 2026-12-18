import { Link } from 'react-router';
import Card from '../../components/ui/Card.jsx';
import SegmentedBar from './SegmentedBar.jsx';

const STATUSES = [
  { key: 'issued', label: 'Issued', fill: 'bg-chart-issued', ink: 'text-slate-900' },
  { key: 'draft', label: 'Draft', fill: 'bg-chart-draft', ink: 'text-white dark:text-slate-900' },
  { key: 'void', label: 'Void', fill: 'bg-chart-void', ink: 'text-slate-900' },
];

const invoiceWord = (count) => (count === 1 ? 'invoice' : 'invoices');

/** Every invoice by status, all months together. Each row opens the filtered invoice list. */
export default function StatusSummary({ counts }) {
  const parts = STATUSES.map((status) => ({ ...status, value: counts[status.key] }));
  const total = parts.reduce((sum, part) => sum + part.value, 0);

  return (
    <Card aria-labelledby="status-summary" className="flex flex-col p-4 lg:p-6">
      <h2 id="status-summary" className="text-title-md">
        Invoice status
      </h2>
      <p className="text-body-sm text-muted">All invoices</p>
      <p className="mt-4 text-headline font-bold">
        {total} <span className="text-body-sm font-medium text-muted">{invoiceWord(total)}</span>
      </p>
      {total > 0 && (
        <div className="mt-4">
          <SegmentedBar
            parts={parts}
            label="Invoices by status"
            describe={(part) => `${part.value} ${invoiceWord(part.value)}`}
          />
        </div>
      )}
      <ul className="mt-4 space-y-1">
        {parts.map((part) => (
          <li key={part.key}>
            <Link
              to={`/invoices?status=${part.key}`}
              className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2 text-body-md hover:bg-surface-raised"
            >
              <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${part.fill}`} />
              <span className="flex-1">{part.label}</span>
              <span className="font-semibold tabular-nums">{part.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
