import { Link, useLocation, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { fetchCustomer } from '../api/customers.js';
import { fetchInvoice } from '../api/invoices.js';
import { customerKeys, invoiceKeys } from '../api/queryKeys.js';
import { useBusinessProfile } from '../hooks/useBusinessProfile.js';
import { formatDate } from '../lib/format.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import Alert from '../components/ui/Alert.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import InvoiceActions from '../features/invoices/InvoiceActions.jsx';
import InvoiceActivity from '../features/invoices/InvoiceActivity.jsx';
import InvoicePreview from '../features/invoices/InvoicePreview.jsx';

const PARENT = { to: '/invoices', label: 'Invoices' };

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

  if (invoice.isPending || invoice.isError) {
    return (
      <>
        <PageHeader title="Invoice" parent={PARENT} />
        {invoice.isPending ? (
          <LoadingState label="Loading invoice" />
        ) : (
          <ErrorState
            title="Could not load this invoice"
            error={invoice.error}
            onRetry={() => invoice.refetch()}
          />
        )}
      </>
    );
  }

  // A draft prints the current logo; an issued invoice keeps the one frozen in its snapshot.
  const supplier = isDraft
    ? business.data && { ...business.data.profile, logoId: business.data.logo?.id }
    : data.supplier;
  const customer = isDraft ? draftCustomer.data : data.customer;

  return (
    <>
      <PageHeader
        title={data.invoiceNumber ?? 'Draft invoice'}
        titleClassName={data.status === 'void' ? 'line-through' : ''}
        badge={<StatusBadge status={data.status} />}
        parent={PARENT}
        actions={
          <InvoiceActions invoice={data} profileComplete={Boolean(business.data?.isComplete)} />
        }
      />

      <div className="grid items-start gap-4 lg:gap-6 split:grid-cols-[minmax(0,1fr)_20rem] 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {state?.notice && (
            <Alert role="status" tone="info">
              {state.notice}
            </Alert>
          )}
          {data.status === 'void' && (
            <Alert tone="danger">
              Voided on {formatDate(data.voidedAt)}: {data.voidReason}
            </Alert>
          )}
          {isDraft && business.data && !business.data.isComplete && (
            <Alert tone="warning">
              Complete your business profile in{' '}
              <Link to="/settings" className="font-semibold underline underline-offset-2">
                Settings
              </Link>{' '}
              before issuing.
            </Alert>
          )}
          <InvoicePreview invoice={data} supplier={supplier} customer={customer} />
        </div>
        <InvoiceActivity invoice={data} />
      </div>
    </>
  );
}
