import { Link } from 'react-router';
import { formatAmount } from '@uae-vat-invoice/shared';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { formatDate } from '../../lib/format.js';

/** Table columns shared by the invoice list and the dashboard. */
export const invoiceColumns = [
  {
    key: 'number',
    header: 'Number',
    className: 'whitespace-nowrap',
    render: (invoice) => (
      <Link
        to={`/invoices/${invoice._id}`}
        onClick={(event) => event.stopPropagation()}
        className="font-medium text-slate-100 hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-emerald-400"
      >
        {invoice.invoiceNumber ?? <span className="italic text-slate-400">Draft</span>}
      </Link>
    ),
  },
  { key: 'customer', header: 'Customer', render: (invoice) => invoice.customerName ?? '—' },
  {
    key: 'issueDate',
    header: 'Issue date',
    className: 'whitespace-nowrap',
    render: (invoice) => formatDate(invoice.issueDate),
  },
  {
    key: 'total',
    header: 'Total (AED)',
    align: 'right',
    className: 'tabular-nums text-slate-100',
    render: (invoice) => formatAmount(invoice.grandTotalFils),
  },
  {
    key: 'vat',
    header: 'VAT (AED)',
    align: 'right',
    className: 'tabular-nums',
    render: (invoice) => formatAmount(invoice.vatFils),
  },
  { key: 'status', header: 'Status', render: (invoice) => <StatusBadge status={invoice.status} /> },
];
