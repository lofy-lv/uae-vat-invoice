import { Link, useLocation, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Info, Pencil } from 'lucide-react';
import { formatAED, RATE_LABELS } from '@uae-vat-invoice/shared';
import { fetchCustomer } from '../api/customers.js';
import { fetchInvoice } from '../api/invoices.js';
import { customerKeys, invoiceKeys } from '../api/queryKeys.js';
import { formatDate, formatTrn } from '../lib/format.js';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import TotalsPanel from '../features/invoices/TotalsPanel.jsx';

function Party({ title, party }) {
  if (!party) return null;
  const address = [
    party.address?.line1,
    party.address?.line2,
    party.address?.city,
    party.address?.emirate,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <div className="space-y-0.5 text-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
      <p className="font-medium text-slate-100">{party.legalName ?? party.name}</p>
      {address && <p className="text-slate-400">{address}</p>}
      {party.trn && <p className="text-slate-400">TRN {formatTrn(party.trn)}</p>}
    </div>
  );
}

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const invoice = useQuery({ queryKey: invoiceKeys.detail(id), queryFn: () => fetchInvoice(id) });
  const data = invoice.data;
  // Drafts have no customer snapshot yet, so their customer comes from the address book.
  const draftCustomer = useQuery({
    queryKey: customerKeys.detail(String(data?.customerId)),
    queryFn: () => fetchCustomer(String(data.customerId)),
    enabled: data?.status === 'draft',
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

  const isDraft = data.status === 'draft';
  const customer = isDraft ? draftCustomer.data : data.customer;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {state?.notice && (
        <p
          role="status"
          className="flex gap-2 rounded-md border border-sky-800 bg-sky-950/40 px-3 py-2 text-sm text-sky-200"
        >
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {state.notice}
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              {data.invoiceNumber ?? 'Draft invoice'}
            </h1>
            <StatusBadge status={data.status} />
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Issue date {formatDate(data.issueDate)} · Date of supply {formatDate(data.supplyDate)}
            {data.dueDate && ` · Due ${formatDate(data.dueDate)}`}
          </p>
        </div>
        {isDraft && (
          <Link
            to={`/invoices/${data._id}/edit`}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <Pencil aria-hidden="true" className="size-4" />
            Edit draft
          </Link>
        )}
      </div>

      <div className="grid gap-6 rounded-xl border border-slate-800 bg-slate-900/40 p-5 sm:grid-cols-2">
        <Party title="From" party={data.supplier} />
        <Party title="Bill to" party={customer} />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="min-w-full divide-y divide-slate-800 text-sm">
          <thead className="bg-slate-900/60 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-medium">
                Description
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Qty
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Unit price
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Discount
              </th>
              <th scope="col" className="px-4 py-3 text-left font-medium">
                VAT
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 tabular-nums">
            {data.lineItems.map((line, index) => (
              <tr key={index}>
                <td className="px-4 py-3 text-slate-100">{line.description}</td>
                <td className="px-4 py-3 text-right">{line.quantity}</td>
                <td className="px-4 py-3 text-right">{formatAED(line.unitPriceFils)}</td>
                <td className="px-4 py-3 text-right">
                  {line.discountFils ? formatAED(line.discountFils) : '—'}
                </td>
                <td className="whitespace-nowrap px-4 py-3">{RATE_LABELS[line.vatRateCode]}</td>
                <td className="px-4 py-3 text-right text-slate-100">{formatAED(line.totalFils)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="text-sm text-slate-400">
          {data.notes && <p className="whitespace-pre-line">{data.notes}</p>}
        </div>
        <TotalsPanel
          totals={data.totals}
          vatBreakdown={data.vatBreakdown}
          reverseCharge={data.reverseCharge}
        />
      </div>
    </div>
  );
}
