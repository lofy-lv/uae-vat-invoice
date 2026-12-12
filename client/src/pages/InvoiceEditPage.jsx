import { Navigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { fetchInvoice } from '../api/invoices.js';
import { invoiceKeys } from '../api/queryKeys.js';
import { useBusinessProfile } from '../hooks/useBusinessProfile.js';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import InvoiceForm from '../features/invoices/InvoiceForm.jsx';
import { invoiceToValues } from '../features/invoices/invoiceValues.js';

export default function InvoiceEditPage() {
  const { id } = useParams();
  const invoice = useQuery({ queryKey: invoiceKeys.detail(id), queryFn: () => fetchInvoice(id) });
  const business = useBusinessProfile();

  if (invoice.data && invoice.data.status !== 'draft') {
    return (
      <Navigate
        to={`/invoices/${id}`}
        replace
        state={{
          notice: 'Issued and void invoices cannot be edited. Duplicate it to make a new draft.',
        }}
      />
    );
  }

  const failed = invoice.isError ? invoice : business.isError ? business : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Edit draft</h1>
        <p className="mt-1 text-slate-400">
          Drafts have no invoice number. Issuing assigns the next one and locks the invoice.
        </p>
      </div>

      {(invoice.isPending || business.isPending) && !failed && (
        <LoadingState label="Loading the draft" />
      )}
      {failed && (
        <ErrorState
          title="Could not load this draft"
          error={failed.error}
          onRetry={() => failed.refetch()}
        />
      )}
      {invoice.isSuccess && business.isSuccess && (
        <InvoiceForm
          key={invoice.data._id}
          invoice={invoice.data}
          defaultValues={invoiceToValues(invoice.data)}
          profileComplete={business.data.isComplete}
        />
      )}
    </div>
  );
}
