import { Link } from 'react-router';
import { formatAED } from '@uae-vat-invoice/shared';
import Avatar from '../../components/ui/Avatar.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { formatDate } from '../../lib/format.js';

/** One invoice as a tappable card, used instead of a table row on small screens. */
export default function InvoiceCard({ invoice }) {
  const struck = invoice.status === 'void' ? 'text-muted line-through' : '';
  return (
    <Link
      to={`/invoices/${invoice._id}`}
      className="flex items-center gap-2 rounded-lg border bg-surface p-4 shadow-card"
    >
      <Avatar name={invoice.customerName} size="md" />
      <span className="min-w-0 flex-1">
        <span className={`block text-label-lg ${struck}`}>{invoice.invoiceNumber ?? 'Draft'}</span>
        <span className="block truncate text-body-sm text-muted">
          {invoice.customerName ?? '—'}
        </span>
        <span className="block text-xs text-muted">{formatDate(invoice.issueDate)}</span>
      </span>
      <span className="shrink-0 space-y-1 text-right">
        <span className={`block text-label-lg tabular-nums ${struck}`}>
          {formatAED(invoice.grandTotalFils)}
        </span>
        <StatusBadge status={invoice.status} />
      </span>
    </Link>
  );
}
