import { Link, useLocation, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Info } from 'lucide-react';
import { fetchCustomer } from '../api/customers.js';
import { fetchInvoice } from '../api/invoices.js';
import { customerKeys, invoiceKeys } from '../api/queryKeys.js';
import { useBusinessProfile } from '../hooks/useBusinessProfile.js';
import { formatDateTime } from '../lib/format.js';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import InvoiceActions from '../features/invoices/InvoiceActions.jsx';
import InvoicePreview from '../features/invoices/InvoicePreview.jsx';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const invoice = useQuery({ queryKey: invoiceKeys.detail(id), queryFn: () => fetchInvoice(id) });
  const business = useBusinessProfile();
  const data = invoice.data;
  const isDraft = data?.status === 'draft';

  // A draft has no snapshots yet: preview it with the current customer record and profile.
  const draftCustomer = useQuery({
    queryKey: customerKeys.detail(String(data?.customerId)),
    queryFn: () => fetchCustomer(String(data.customerId)),
    enabled: isDraft,
  });

  if (invoice.isPending) return <LoadingState label="Loading invoice" />;
  if (invoice.isError) {
    return (
      <ErrorState
        title="Could not load this invoice"
        error={invoice.error}
        onRetry={() => invoice.refetch()}
      />
    );
  }

  const supplier = isDraft ? business.data?.profile : data.supplier;
  const customer = isDraft ? draftCustomer.data : data.customer;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to="/invoices"
        className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        All invoices
      </Link>

      {state?.notice && (
        <p
          role="status"
          className="flex gap-2 rounded-md border border-sky-800 bg-sky-950/40 px-3 py-2 text-sm text-sky-200"
        >
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {state.notice}
        </p>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              {data.invoiceNumber ?? 'Draft invoice'}
            </h1>
            <StatusBadge status={data.status} />
          </div>
          <dl className="mt-2 space-y-0.5 text-sm text-slate-400">
            {data.issuedAt && (
              <div>
                <dt className="inline">Issued </dt>
                <dd className="inline">{formatDateTime(data.issuedAt)}</dd>
              </div>
            )}
            {data.voidedAt && (
              <div>
                <dt className="inline">Voided </dt>
                <dd className="inline">
                  {formatDateTime(data.voidedAt)}: {data.voidReason}
                </dd>
              </div>
            )}
            {isDraft && <dd>Not issued yet. No invoice number until you issue it.</dd>}
          </dl>
        </div>
        <InvoiceActions invoice={data} profileComplete={Boolean(business.data?.isComplete)} />
      </div>

      {isDraft && business.data && !business.data.isComplete && (
        <p className="text-sm text-amber-300">
          Complete your business profile in{' '}
          <Link to="/settings" className="underline">
            Settings
          </Link>{' '}
          before issuing.
        </p>
      )}

      <InvoicePreview invoice={data} supplier={supplier} customer={customer} />
    </div>
  );
}
