import { Link } from 'react-router';
import { formatAmount } from '@uae-vat-invoice/shared';
import Avatar from '../../components/ui/Avatar.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { formatDate } from '../../lib/format.js';

const struck = (invoice) => (invoice.status === 'void' ? 'text-muted line-through' : '');

/** Table columns shared by the invoice list and the dashboard. */
export const invoiceColumns = [
  {
    key: 'number',
    header: 'Invoice no.',
    className: 'whitespace-nowrap',
    render: (invoice) => (
      <Link
        to={`/invoices/${invoice._id}`}
        onClick={(event) => event.stopPropagation()}
        className={`text-label-lg hover:text-link ${struck(invoice)}`}
      >
        {invoice.invoiceNumber ?? <span className="text-muted">Draft</span>}
      </Link>
    ),
  },
  {
    key: 'customer',
    header: 'Customer',
    render: (invoice) => (
      <span className="flex items-center gap-2">
        <Avatar name={invoice.customerName} />
        {invoice.customerName ?? '—'}
      </span>
    ),
  },
  {
    key: 'issueDate',
    header: 'Issue date',
    className: 'whitespace-nowrap text-body-sm text-muted',
    render: (invoice) => formatDate(invoice.issueDate),
  },
  {
    key: 'vat',
    header: 'VAT (AED)',
    align: 'right',
    className: 'tabular-nums text-muted',
    render: (invoice) => <span className={struck(invoice)}>{formatAmount(invoice.vatFils)}</span>,
  },
  {
    key: 'total',
    header: 'Total (AED)',
    align: 'right',
    className: 'text-label-lg tabular-nums',
    render: (invoice) => (
      <span className={struck(invoice)}>{formatAmount(invoice.grandTotalFils)}</span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    align: 'right',
    render: (invoice) => <StatusBadge status={invoice.status} />,
  },
];
