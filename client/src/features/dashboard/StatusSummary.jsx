import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import { formatPercent as percent } from '../../lib/format.js';
import SegmentedBar from './SegmentedBar.jsx';

const STATUSES = [
  { key: 'issued', label: 'Issued', fill: 'bg-chart-issued' },
  { key: 'draft', label: 'Draft', fill: 'bg-chart-draft' },
  { key: 'void', label: 'Void', fill: 'bg-chart-void' },
];

const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

/** Every invoice by status, all months together, with a way into the open drafts. */
export default function StatusSummary({ counts }) {
  const parts = STATUSES.map((status) => ({ ...status, value: counts[status.key] }));
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const drafts = counts.draft;

  return (
    <Card aria-labelledby="status-summary" className="flex h-full flex-col gap-6 p-4 lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="status-summary" className="text-title-md">
            Invoice status
          </h2>
          <p className="mt-1 text-body-sm text-muted">
            {total === 1 ? 'All invoices' : `All ${total} invoices`}
          </p>
        </div>
        <p aria-hidden="true" className="text-headline font-bold tabular-nums">
          {total}
        </p>
      </div>
      <SegmentedBar
        parts={parts}
        label="Invoices by status"
        describe={(part) => plural(part.value, 'invoice')}
      />
      <ul className="space-y-4">
        {parts.map((part) => (
          <li key={part.key} className="flex items-center gap-2 text-body-md">
            <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${part.fill}`} />
            <span className="flex-1">{part.label}</span>
            <span className="text-body-sm text-muted tabular-nums">
              {total ? percent(part.value / total) : '0%'}
            </span>
            <span className="w-8 text-right text-label-lg tabular-nums">{part.value}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center justify-between gap-4 border-t pt-4">
        <span className="text-body-sm text-muted">
          {drafts ? `${plural(drafts, 'draft')} ready to issue` : 'No drafts waiting'}
        </span>
        {drafts > 0 && (
          <Link
            to="/invoices?status=draft"
            className="flex items-center gap-1 text-label-lg text-link hover:underline"
          >
            Review drafts
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        )}
      </div>
    </Card>
  );
}
