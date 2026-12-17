import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileText, Plus } from 'lucide-react';
import { INVOICE_STATUSES } from '@uae-vat-invoice/shared';
import { fetchInvoices } from '../api/invoices.js';
import { invoiceKeys } from '../api/queryKeys.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import LinkButton from '../components/ui/LinkButton.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorState } from '../components/ui/States.jsx';
import TableSkeleton from '../components/ui/TableSkeleton.jsx';
import InvoiceCard from '../features/invoices/InvoiceCard.jsx';
import InvoiceFilters from '../features/invoices/InvoiceFilters.jsx';
import { invoiceColumns } from '../features/invoices/invoiceColumns.jsx';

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

  const newInvoiceButton = (label, className) => (
    <LinkButton to="/invoices/new" className={className}>
      <Plus aria-hidden="true" className="size-4" />
      {label}
    </LinkButton>
  );

  return (
    <>
      <PageHeader
        title="Invoices"
        count={data && `${data.total} ${data.total === 1 ? 'invoice' : 'invoices'}`}
        actions={newInvoiceButton('New invoice', 'max-sm:hidden')}
      />

      <div className="space-y-4 lg:space-y-6">
        <InvoiceFilters
          filters={filters}
          onChange={updateFilters}
          onClear={() => setParams({}, { replace: true })}
          hasFilters={hasFilters}
        />

        {badRange && (
          <Alert tone="danger" role="alert">
            The “Issued to” date must be on or after the “Issued from” date.
          </Alert>
        )}
        {!badRange && invoices.isPending && <TableSkeleton label="Loading invoices" />}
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
                newInvoiceButton('Create your first invoice')
              )
            }
          />
        )}
        {!badRange && data && data.items.length > 0 && (
          <Card
            plainOnMobile
            className={`transition-opacity ${invoices.isPlaceholderData ? 'opacity-60' : ''}`}
          >
            <DataTable
              caption="Invoices"
              columns={invoiceColumns}
              rows={data.items}
              onRowClick={(invoice) => navigate(`/invoices/${invoice._id}`)}
              renderCard={(invoice) => <InvoiceCard invoice={invoice} />}
            />
            <Pagination
              page={data.page}
              limit={data.limit}
              total={data.total}
              onPageChange={(page) => updateFilters({ page: page > 1 ? page : '' })}
              label="invoices"
            />
          </Card>
        )}
      </div>
    </>
  );
}
