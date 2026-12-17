import { useBusinessProfile } from '../hooks/useBusinessProfile.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import InvoiceForm from '../features/invoices/InvoiceForm.jsx';
import { newInvoiceValues } from '../features/invoices/invoiceValues.js';

export default function InvoiceCreatePage() {
  const business = useBusinessProfile();

  return (
    <>
      <PageHeader
        title="New invoice"
        parent={{ to: '/invoices', label: 'Invoices' }}
        subtitle="Totals and VAT update as you type. A number is assigned only when you issue."
      />

      {business.isPending && <LoadingState label="Preparing the form" />}
      {business.isError && (
        <ErrorState
          title="Could not load your business profile"
          error={business.error}
          onRetry={() => business.refetch()}
        />
      )}
      {business.isSuccess && (
        <InvoiceForm
          defaultValues={newInvoiceValues(business.data.profile)}
          profileComplete={business.data.isComplete}
        />
      )}
    </>
  );
}
