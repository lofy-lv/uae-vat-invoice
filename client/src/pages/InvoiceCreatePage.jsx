import { useBusinessProfile } from '../hooks/useBusinessProfile.js';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import InvoiceForm from '../features/invoices/InvoiceForm.jsx';
import { newInvoiceValues } from '../features/invoices/invoiceValues.js';

export default function InvoiceCreatePage() {
  const business = useBusinessProfile();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New invoice</h1>
        <p className="mt-1 text-slate-400">
          Totals and VAT update as you type. A number is assigned only when you issue.
        </p>
      </div>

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
    </div>
  );
}
