import { useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileText, Plus } from 'lucide-react';
import { formatAmount, INVOICE_STATUSES } from '@uae-vat-invoice/shared';
import { fetchInvoices } from '../api/invoices.js';
import { invoiceKeys } from '../api/queryKeys.js';
import { formatDate } from '../lib/format.js';
import Button from '../components/ui/Button.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import InvoiceFilters from '../features/invoices/InvoiceFilters.jsx';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FILTER_KEYS = ['search', 'status', 'from', 'to'];

/** Reads filters from the URL, dropping anything malformed so a hand-edited link still works. */
function readFilters(params) {
  const status = params.get('status') ?? '';
  const date = (key) => (DATE_PATTERN.test(params.get(key) ?? '') ? params.get(key) : '');
  const page = Number.parseInt(params.get('page') ?? '1', 10);
  return {
    search: params.get('search') ?? '',
    status: INVOICE_STATUSES.includes(status) ? status : '',
    from: date('from'),
    to: date('to'),
    page: page > 0 ? page : 1,
  };
}

const columns = [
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

export default function InvoiceListPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const hasFilters = FILTER_KEYS.some((key) => filters[key]);
  const badRange = Boolean(filters.from && filters.to && filters.to < filters.from);

  // Any filter change goes back to page 1; `replace` keeps typing out of the browser history.
  const updateFilters = useCallback(
    (changes) =>
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, String(value));
            else next.delete(key);
          }
          if (!('page' in changes)) next.delete('page');
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const invoices = useQuery({
    queryKey: invoiceKeys.list(filters),
    queryFn: () => fetchInvoices(filters),
    placeholderData: keepPreviousData,
    enabled: !badRange,
  });
  const data = invoices.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
          <p className="mt-1 text-slate-400">Every draft, issued and void invoice.</p>
        </div>
        <Button onClick={() => navigate('/invoices/new')}>
          <Plus aria-hidden="true" className="size-4" />
          New invoice
        </Button>
      </div>

      <InvoiceFilters
        filters={filters}
        onChange={updateFilters}
        onClear={() => setParams({}, { replace: true })}
        hasFilters={hasFilters}
      />

      {badRange && (
        <p role="alert" className="text-sm text-red-400">
          The “Issued to” date must be on or after the “Issued from” date.
        </p>
      )}
      {!badRange && invoices.isPending && <LoadingState label="Loading invoices" />}
      {!badRange && invoices.isError && (
        <ErrorState
          title="Could not load invoices"
          error={invoices.error}
          onRetry={() => invoices.refetch()}
        />
      )}
      {!badRange && data && data.items.length === 0 && (
        <EmptyState
          icon={FileText}
          title={hasFilters ? 'No invoices match these filters' : 'No invoices yet'}
          description={
            hasFilters
              ? 'Try a different search or date range.'
              : 'Create your first invoice. It stays a draft until you issue it.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => navigate('/invoices/new')}>
                <Plus aria-hidden="true" className="size-4" />
                New invoice
              </Button>
            )
          }
        />
      )}
      {!badRange && data && data.items.length > 0 && (
        <div
          className={`space-y-4 transition-opacity ${invoices.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <DataTable
            caption="Invoices"
            columns={columns}
            rows={data.items}
            onRowClick={(invoice) => navigate(`/invoices/${invoice._id}`)}
          />
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            onPageChange={(page) => updateFilters({ page: page > 1 ? page : '' })}
            label="invoices"
          />
        </div>
      )}
    </div>
  );
}
